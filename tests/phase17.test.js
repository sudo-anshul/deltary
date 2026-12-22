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
test('hosted artifacts match only exact audited reports and expire on revision change',async()=>{
 const {put,edit,save}=await setup()
 const broken=require('../ci/broken.json'),fixed=require('../ci/fixed.json')
 const b=await put(broken)
 a.equal(b.evidence.receipt.artifact,'17044530391')
 a.equal(b.evidence.runs[1].firstExpected,true)
 a.ok((await put(fixed)).evidence.receipt)
 a.ok((await put(broken)).duplicate)
 edit(14,2)
 const current=await save('confirm')
 a.ok(!current.evidence)
 a.ok(current.history.some(h=>h.evidence?.receipt))
 const other=await setup()
 a.ok(!(await other.put({...fixed,github:{...fixed.github,attempt:'2'}})).evidence.receipt)
})
test('two authorized viewers and denied identity on a shared simulated store',async()=>{
 const db=new Map(),issue={id:'17',key:'STORE-17'}
 const run=service({read:async()=>viewer?{viewer,issue}:{},store:{get:k=>db.get(k),set:(k,v)=>db.set(k,v)}})
 let viewer='A'
 for(const [i,n] of [30,7].entries()){
 issue.fields={updated:String(i),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Returns: through day '+n}]}]}}
 await run(i?'confirm':'capture',issue.key,(await run('read',issue.key)).revision)
 }
 await run('importReport',issue.key,good.revision,good)
 viewer='B'
 a.deepEqual(await run('tool',issue.key),{status:'capture'})
 a.equal((await run('importReport',issue.key,good.revision,bad)).status,'stale')
 await run('capture',issue.key,good.revision)
 viewer=null
 for(const op of ['tool','read','history','importReport'])a.deepEqual(await run(op,issue.key,good.revision,bad),{status:'unavailable'})
 viewer='A'
 a.ok((await run('tool',issue.key)).evidence.reproduced)
})
