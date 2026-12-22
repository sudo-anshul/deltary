const test=require('node:test'),a=require('node:assert/strict')
const good=require('../Example-report.json'),bad=require('../Example-mismatch.json')
const {service}=require('../src/service')
async function setup(){
 const db=new Map(),issue={key:'STORE-17',id:'17'}
 const edit=(day,v)=>issue.fields={updated:String(v),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Returns: through day '+day}]}]}}
 const run=service({authenticate:require('../src/attestor').validate,read:async()=>({issue,viewer:'A'}),store:{get:k=>db.get(k),set:(k,v)=>db.set(k,v)}})
 const read=()=>run('read',issue.key)
 const save=async op=>run(op,issue.key,(await read()).revision)
 edit(30,0);await save('capture');edit(7,1);const current=await save('confirm')
 return {read,edit,save,put:r=>run('importReport',issue.key,current.revision,r)}
}
test('authenticated live artifact imports, rejects tampering, protects replay and expires',async()=>{
 const {put,read,edit,save}=await setup(),broken=require('../ci/audited/broken.json'),fixed=require('../ci/audited/fixed.json')
 a.equal((await put(broken)).evidence.source,'reviewer-attested')
 const saved=(await put(fixed)).evidence
 a.equal(saved.receipt.artifact,'17044530391')
 for(const bad of [{...fixed,attestation:broken.attestation},{...fixed,github:{...fixed.github,attempt:'2'}},{...fixed,adapter:'other.mjs'},{...fixed,attestation:{...fixed.attestation,artifact:'42'}}]){
 a.equal((await put(bad)).status,'invalidReport')
 }
 a.ok((await put(broken)).duplicate)
 a.deepEqual((await read()).evidence,saved)
 edit(14,2)
 const d=await save('confirm')
 a.ok(!d.evidence&&d.history.some(e=>e.evidence?.source==='reviewer-attested'))
})
test('reject wrong workflow revision, fork, failed job, wrong event or branch',()=>{
 const {checkRun}=require('../ci/collect.cjs'),{policy}=require('../src/attestor')
 const r={id:123,repository:{full_name:policy.repository},head_repository:{full_name:policy.repository},head_sha:policy.workflowCommit,path:policy.path,event:'workflow_dispatch',conclusion:'success',head_branch:'main',status:'completed',run_attempt:2}
 checkRun(r,'123')
 for(const p of [{head_sha:'other'},{head_repository:{full_name:'fork'}},{event:'push'},{head_branch:'feature'},{conclusion:'failure'},{path:'other'}])a.throws(()=>checkRun({...r,...p},'123'))
})
test('pilot excludes setup time and late answers and keeps assistance separate',()=>{
 const {analyze}=require('../pilot/analyze.cjs')
 const rows=['returns','uploads'].map((repo,i)=>({repo,who:'A',assisted:!!i,seconds:310,setup:100,help:!!i,attempts:[[5,'7','Accept','Reject'],[i?301:20,i?'5':'2','Accept','Reject']]}))
 const [r,u]=analyze(rows,'A')
 a.equal(r.firstCorrectSeconds,20);a.equal(r.incorrectSubmissions,1);a.equal(u.firstCorrectSeconds,null);a.equal(u.helpReceived,true)
 a.throws(()=>analyze(rows,'B'))
})
test('panel accepts a single drop, preserves evidence after wrong issue and multiple files',async()=>{
 const w=(await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})).window
 try{
 const doc=w.document,tick=()=>new Promise(r=>setImmediate(r))
 const click=async q=>{doc.querySelector(q).click();await tick()}
 await tick();await click('footer button');doc.querySelector('form input').value='Returns: through day 7';await click('form button');await click('footer button')
 const drop=async(...items)=>{doc.querySelector('main').ondrop({preventDefault(){},dataTransfer:{files:items.map(x=>({size:2000,text:async()=>JSON.stringify(x)}))}});await tick()}
 await drop(good);a.match(doc.querySelector('.reviewStatus').textContent,/367\/367/)
 await drop({...bad,issueKey:'STORE-89'});a.match(doc.body.textContent,/Wrong issue/)
 await drop(bad,good);a.match(doc.body.textContent,/one report at a time/);a.match(doc.querySelector('.reviewStatus').textContent,/367\/367/)
 }finally{w.close()}
})
