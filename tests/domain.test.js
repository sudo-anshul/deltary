const test=require('node:test'),assert=require('node:assert/strict')
const {execFileSync,spawnSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {compareRules}=require('../src/policy')
const {witnessTest}=require('../src/witness')
const {checkReport}=require('../src/evidence')
const {service}=require('../src/service')
const {sha256}=require('js-sha256')
function comparison(oldEnd,newEnd,kind='returns',op='through'){
 const rule=end=>({kind,days:end+Number(op==='before'),op})
 const old=rule(oldEnd),current=rule(newEnd)
 return {status:'compared',issueKey:'LAB-1',revision:'1'.repeat(64),base:{revision:'2'.repeat(64),rule:old},rule:current,result:compareRules(old,current)}
}
const data=comparison(30,7),source=witnessTest(data)
let dir,verify
const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'}).trim()
const refs=new Map()
function commit(expression){
 if(refs.has(expression))return refs.get(expression)
 fs.writeFileSync(path.join(dir,'policy.mjs'),'export function eligible(i){return '+expression+'}\n')
 git('add','policy.mjs')
 git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--no-gpg-sign','-qm','Test policy')
 const id=git('rev-parse','HEAD')
 refs.set(expression,id)
 return id
}
function run(a,b,c=data){
 const report=verify(dir,commit(a),commit(b),'policy.mjs',witnessTest(c))
 assert.ok(checkReport(c,report))
 return report
}
test.before(async()=>{
 ;({verify}=await import('../verify.mjs'))
 dir=fs.mkdtempSync(path.join(os.tmpdir(),'deltary-domain-'))
 git('init','-q')
})
test.after(()=>{if(dir)fs.rmSync(dir,{recursive:true,force:true})})
test('day 1 mutant rejects six valid days even though day 8 is correct',()=>{
 const report=run('i<=30','i<=1')
 assert.equal(report.runs[1].outcome.actual,false)
 assert.equal(report.runs[1].revisedErrors,6)
 assert.equal(report.runs[1].firstRevisedError,2)
 assert.equal(report.reproduced,false)
})
test('reject-all, accept-all, interior holes and a single wrong input at 366',()=>{
 for(const [expr,count,first] of [['false',8,0],['true',359,8],['i<=7 && i!==4',1,4],['i<=7 || i===366',1,366]]){
  const r=run('i<=30',expr)
  assert.equal(r.reproduced,false)
  assert.equal(r.runs[1].revisedErrors,count)
  assert.equal(r.runs[1].firstRevisedError,first)
 }
})
test('a fail to pass transition with a wrong original is insufficient',()=>{
 const report=run('i<=29','i<=7')
 assert.deepEqual(report.runs.map(r=>r.status),['fail','pass'])
 assert.equal(report.runs[0].firstBaselineError,30)
 assert.equal(report.reproduced,false)
})
test('expansions, uploads and exclusive trials use the same verification path',()=>{
 for(const [from,to,kind,op] of [[7,30,'returns','through'],[20,10,'uploads','through'],[13,6,'trial','before'],[0,-1,'returns','before'],[365,0,'uploads','through']]){
  const d=comparison(from,to,kind,op)
  const r=run('i<='+from,'i<='+to,d)
  assert.equal(r.reproduced,true)
  assert.equal(r.runs[0].revisedErrors,Math.abs(from-to))
  assert.equal(r.runs[1].outcome.bits.length,367)
  assert.equal(r.runs[1].outcome.day,Math.min(from,to)+1)
 }
})
test('errors, malformed output and non-Boolean responses never establish a match',()=>{
 for(const expr of ['null','Promise.resolve(true)','i===365?(()=>{throw Error("failed")})():i<=7','(console.log("log"),false)']){
  const r=run('i<=30',expr)
  assert.equal(r.runs[1].status,'error')
  assert.equal(r.reproduced,false)
  assert.equal(checkReport(data,r).runs[1].actual,undefined)
 }
})
test('v2 import rejects legacy, edited, truncated, reordered or inconsistent evidence',()=>{
 const good=run('i<=30','i<=7')
 assert.equal(checkReport(data,good).reproduced,true)
 for(const edit of [
  x=>delete x.version,x=>x.inputs=366,x=>x.kind='trial',x=>x.reproduced=false,
  x=>x.runs.reverse(),x=>x.runs[1].outcome.bits='0'.repeat(367),
  x=>x.runs[1].outcome.bits=x.runs[1].outcome.bits.slice(1),
  x=>x.runs[1].outcome.bits+='0',x=>x.runs[0].baselineErrors=4,
  x=>x.runs[1].status='fail',x=>x.runs[0].firstRevisedError=0,
  x=>x.runs[1].exitCode=1,x=>x.runs[0].outcome.expected=true,
  x=>x.runs[0].commit=x.runs[1].commit,x=>x.testSHA256='0'.repeat(64)
 ]){
  const edited=structuredClone(good);edit(edited)
  assert.equal(checkReport(data,edited),null)
 }
})
test('CLI exit codes distinguish match, disagreement and setup failure',()=>{
 const file=path.join(dir,'test.mjs')
 fs.writeFileSync(file,source)
 for(const [expr,code] of [['i<=7',0],['i<=1',1],['i<=30',2]]){
  const result=spawnSync(process.execPath,['verify.mjs',dir,commit('i<=30'),commit(expr),'policy.mjs',file],{encoding:'utf8'})
  assert.equal(result.status,code)
  if(code!==2)assert.equal(JSON.parse(result.stdout).reproduced,!code)
 }
 assert.throws(()=>verify(dir,'a','b','policy.mjs','old test'),/v2/)
})
test('older stored evidence remains historical only and v2 replaces active results',async()=>{
 const db=new Map()
 const issue={key:'LAB-1',id:'1',fields:{}}
 const review=service({read:async()=>({viewer:'reviewer',issue}),store:{get:k=>db.get(k),set:(k,v)=>db.set(k,v)}})
 for(const n of [30,7]){
  issue.fields={updated:String(n),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Returns: through day '+n}]}]}}
  const r=await review('read',issue.key)
  await review(n===30?'capture':'confirm',issue.key,r.revision)
 }
 const d=await review('read',issue.key)
 const oldKey=[...db.keys()].find(k=>k.endsWith(':base')).slice(0,-4)+d.revision+':report'
 db.set(oldKey,{reproduced:true})
 const old=await review('tool',issue.key)
 assert.equal(old.execution,'legacy-single-case')
 assert.equal(old.evidence,undefined)
 const report=run('i<=30','i<=7',d)
 assert.equal(report.testSHA256,sha256(witnessTest(d)))
 const saved=await review('importReport',issue.key,d.revision,report)
 assert.equal(saved.evidence.reproduced,true)
 assert.equal(saved.legacyEvidence,false)
 assert.deepEqual(saved.evidence,(await review('tool',issue.key)).evidence)
 assert.ok(db.has(oldKey))
})
