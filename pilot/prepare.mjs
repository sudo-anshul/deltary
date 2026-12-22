import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
for(const [dir,before,proposed,boundary] of [['returns',30,1,8],['uploads',20,4,11]]){
 mkdirSync(dir)
 const git=(...args)=>execFileSync('git',args,{cwd:dir})
 git('init','-q')
 for(const [limit,label] of [[before,'Baseline'],[proposed,'Proposed implementation']]){
  writeFileSync(dir+'/policy.mjs','export const eligible = input => Number.isInteger(input) && input >= 0 && input <= '+limit+'\n')
  writeFileSync(dir+'/check.mjs',`import {eligible} from './policy.mjs'
import assert from 'node:assert/strict'
assert.equal(eligible(${boundary}),false)
console.log('PASS · input ${boundary} rejected')
`)
  git('add','policy.mjs','check.mjs')
  git('-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--no-gpg-sign','-qm',label)
 }
 execFileSync(process.execPath,['check.mjs'],{cwd:dir,stdio:'inherit'})
}
