const test=require('node:test'),a=require('node:assert/strict')
const good=require('../Example-report.json'),bad=require('../Example-mismatch.json')
const {service}=require('../src/service')
async function setup(){
 const db=new Map(),issue={key:'STORE-17',id:'17'}
 const edit=(day,v)=>issue.fields={updated:String(v),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Returns: through day '+day}]}]}}
 const run=service({read:async()=>({issue,viewer:'A'}),store:{get:k=>db.get(k),set:(k,v)=>db.set(k,v)}})
 const read=()=>run('read',issue.key)
 const save=async op=>run(op,issue.key,(await read()).revision)
 edit(30,0);await save('capture');edit(7,1);const current=await save('confirm')
 return {read,edit,save,put:r=>run('importReport',issue.key,current.revision,r)}
}
test('v3 binds issue, both revisions and adapter metadata and rejects malformed or oversized reports',async()=>{
 const {put,read}=await setup()
 const first=await put(good)
 a.equal(first.evidence.adapter,'policy.mjs')
 a.deepEqual(first.evidence.runs.map(r=>r.adapterSHA256),good.runs.map(r=>r.adapterSHA256))
 for(const patch of [{issueKey:'STORE-18'},{baseline:'a'.repeat(64)},{revision:good.baseline},{adapter:'../policy.mjs'},{version:2},{attested:true},{adapter:'a'.repeat(20000)}, {runs:good.runs.map(r=>({...r,adapterSHA256:'bad'}))}]){
  a.equal((await put({...good,...patch})).status,'invalidReport')
  a.deepEqual(await read(),first)
 }
})
test('same outcomes with another path or digest stay distinct, replays remain inert',async()=>{
 const {put,read}=await setup()
 const saved=await put(good)
 const path=await put({...good,adapter:'sub/policy.mjs'})
 a.equal(path.sequence,saved.sequence+1)
 const other=structuredClone(good);other.runs[0].adapterSHA256='a'.repeat(64)
 const hash=await put(other)
 a.equal(hash.sequence,path.sequence+1)
 a.equal((await put(good)).duplicate,true)
 a.deepEqual(await read(),hash)
})
test('workflow fixtures close the revision loop without a CI trust claim',async()=>{
 const {put,edit,save}=await setup()
 const mismatch=await put(bad)
 a.equal(mismatch.evidence.runs[1].firstRevisedError,2)
 a.equal(mismatch.evidence.runs[1].revisedErrors,6)
 const pass=await put({...good,github:{repository:'sudo-anshul/deltary-policy-demo',runId:'123',attempt:'1'}})
 a.equal(pass.evidence.source,'user-imported')
 a.equal(pass.evidence.runs[1].revisedErrors,0)
 a.equal((await put(bad)).sequence,pass.sequence)
 edit(14,2);const fresh=await save('confirm')
 a.equal(fresh.evidence,undefined)
 a.equal(fresh.history[1].evidence.reproduced,true)
 a.equal(fresh.comparisons.previous.count,7)
})
test('panel fallback text, badges and focus rings meet contrast targets',()=>{
 const lum=h=>h.match(/../g).reduce((sum,x,i)=>{
  const n=parseInt(x,16)/255
  return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
 },0)
 const check=(x,y,min=4.5)=>{const l=[lum(x),lum(y)].sort((a,b)=>b-a);a.ok((l[0]+.05)/(l[1]+.05)>=min,x+'/'+y)}
 for(const [ink,muted,accent,paper,wash] of [['172b4d','44546f','0c66e4','ffffff','f1f2f4'],['dee4ea','b6c2cf','85b8ff','1d2125','282e33']]){
  for(const bg of [paper,wash]){check(ink,bg);check(muted,bg);check(accent,bg,3)}
  check(accent,paper)
 }
 check('783b00','fff3d0');check('145b39','dcfff1');check('ffffff','0c66e4')
})
test('summary separates failure, execution error and an untested revision',async()=>{
 const w=(await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})).window
 try{
 const doc=w.document,tick=()=>new Promise(r=>setImmediate(r))
 const click=async q=>{doc.querySelector(q).click();await tick()}
 const edit=async n=>{doc.querySelector('form input').value='Returns: through day '+n;await click('form button');await click('footer button')}
 const paste=async r=>{let f=doc.querySelector('[aria-label="Verifier JSON"]');f.value=JSON.stringify(r);f.oninput();f.closest('details').querySelector('button').click();await tick()}
 const summary=()=>doc.querySelector('.reviewStatus').textContent
 await tick();await click('footer button');await edit(7)
 a.match(summary(),/Untested/)
 const err=structuredClone(bad)
 const {commit,adapterSHA256}=err.runs[1]
 err.runs[1]={commit,adapterSHA256,status:'error',error:'timeout',exitCode:null}
 await paste(err);a.match(summary(),/Execution error/)
 await paste(bad);a.match(summary(),/Mismatch.*361\/367.*day 2.*User-imported · not CI-verified/)
 await paste(good);a.match(summary(),/Matched.*367\/367/)
 await edit(14);a.match(summary(),/Untested.*Stale/);a.doesNotMatch(summary(),/Matched/)
 }finally{w.close()}
})
