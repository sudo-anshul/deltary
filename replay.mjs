// Local, synthetic fixture only. Uses Node 22+ and Git. No external commands from input.
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import { verify } from './verify.mjs'
import serviceModule from './src/service.js'
import witnessModule from './src/witness.js'
const cwd=mkdtempSync(join(tmpdir(),'codegeist-test-'))
process.on('exit',()=>rmSync(cwd,{recursive:true,force:true}))
const git=(...a)=>execFileSync('git',a,{cwd,encoding:'utf8'}).trim()
const write=(name,s)=>writeFileSync(join(cwd,name),s)
const hash=s=>createHash('sha256').update(s).digest('hex')
git('init','-q')
const baseline='export function eligible(day){return day <= 30}\n'
write('old.test.mjs',`import {eligible} from './returns.mjs'
import assert from 'node:assert/strict'
assert.equal(eligible(1),true)
assert.equal(eligible(31),false)
`)
const revisions=[]
for(const code of [baseline,baseline.replace('30','7')]){
 write('returns.mjs',code)
 git('add','returns.mjs','old.test.mjs')
 git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--no-gpg-sign','-qm','Synthetic return policy '+revisions.length)
 revisions.push(git('rev-parse','HEAD'))
}
const policies=[{through:30},{through:7}]
const store=new Map()
const issue={id:'17',key:'STORE-17',fields:{}}
const review=serviceModule.service({
 read:async()=>({viewer:'demo',issue}),
 store:{get:key=>store.get(key),set:(key,value)=>{
  assert.equal(store.has(key),false)
  store.set(key,value)
 }}
})
for (const [index, policy] of policies.entries()) {
 issue.fields={
  updated:String(index),
  description:{type:'doc',content:[{type:'paragraph',content:[
   {type:'text',text:`Returns: through day ${policy.through}`}
  ]}]}
 }
 const pending=await review('read',issue.key)
 await review(index===0?'capture':'confirm',issue.key,pending.revision)
}
const comparison=await review('read',issue.key)
const tool=await review('tool',issue.key)
assert.deepEqual(tool.result,comparison.result)
assert.equal(tool.revision,comparison.revision)
assert.equal(tool.baseline,comparison.base.revision)
const test=witnessModule.witnessTest(comparison)
assert.equal(comparison.result.first,8)
assert.equal(comparison.result.current,false)
write('witness.test.mjs',test)
const run=name=>spawnSync(process.execPath,[name],{cwd,encoding:'utf8'})
const evidence=revisions.map((commit,i)=>{
 git('checkout','-q','--detach',commit)
 assert.equal(git('rev-parse','HEAD'),commit)
 assert.equal(git('diff','HEAD','--'),'')
 assert.equal(hash(readFileSync(join(cwd,'witness.test.mjs'))),hash(test))
 const prior=run('old.test.mjs'),now=run('witness.test.mjs')
 assert.equal(prior.status,0)
 assert.equal(now.status,i===0?1:0)
 if(!i)assert.match(now.stderr,/ERR_ASSERTION/)
 const outcome=JSON.parse(now.stdout)
 assert.equal(outcome.actual,!i)
 return {commit,priorExit:prior.status,witnessExit:now.status,...outcome}
})
const verification=verify(cwd,...revisions,'returns.mjs',test)
assert.equal(verification.reproduced,true)
// Counterexample: the old two tests and the day-8 witness all miss this defect.
write('returns.mjs',baseline.replace('30','1'))
git('add','returns.mjs')
git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--no-gpg-sign','-qm','Broken one-day limit')
assert.equal(run('old.test.mjs').status,0)
const counterexample=verify(cwd,revisions[0],git('rev-parse','HEAD'),'returns.mjs',test)
assert.equal(counterexample.runs[1].outcome.actual,false)
assert.equal(counterexample.runs[1].firstRevisedError,2)
assert.equal(counterexample.runs[1].revisedErrors,6)
assert.equal(counterexample.reproduced,false)
const imported=await review('importReport',issue.key,comparison.revision,verification)
assert.equal(imported.evidence.reproduced,true)
assert.deepEqual((await review('tool',issue.key)).evidence,imported.evidence)
for(const bad of [{...verification,testSHA256:'bad'}, {...verification,runs:[verification.runs[0],verification.runs[0]]}]){
 assert.equal((await review('importReport',issue.key,comparison.revision,bad)).status,'invalidReport')
}
issue.fields.updated='3'
assert.equal((await review('importReport',issue.key,comparison.revision,verification)).status,'stale')
assert.deepEqual(await review('tool',issue.key),{status:'confirm'})
assert.throws(()=>verify(cwd,...revisions,'returns.mjs',test+' '),/exact exported/)
console.log(JSON.stringify({scope:'Generated local Git fixture, no Jira, AI or external CI',policies,comparison,tool,changedDomain:comparison.result.count,testSHA256:hash(test),test,evidence,verification,counterexample},null,2))
