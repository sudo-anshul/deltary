import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {verify} from '../verify.mjs'
import witness from '../src/witness.js'

const bundle=fileURLToPath(new URL('../integrations/Deltary-Demo.bundle',import.meta.url))
const tmp=mkdtempSync(join(tmpdir(),'deltary-'))
try{
  execFileSync('git',['clone','-q','-b','main',bundle,tmp])
  const git=(...args)=>execFileSync('git',['-C',tmp,...args],{encoding:'utf8'})
  const fixed='ed523b519c1221709c4ccb5551f558dc22a16779'
  if(git('rev-parse','HEAD').trim()!==fixed)throw Error('Unexpected demo version')
  const sample=process.argv[2]==='--sample'
  const test=sample?git('show','HEAD:deltary.test.mjs'):readFileSync(process.argv[2]||'deltary.test.mjs','utf8')
  const field=name=>test.match(new RegExp('^// '+name+' (.+)$','m'))?.[1]
  const expected=witness.witnessTest({status:'compared',issueKey:field('Jira issue'),revision:field('Confirmed revision'),
    base:{revision:field('Baseline'),rule:{days:30}},rule:{days:7},result:{first:8,current:false,count:23}})
  if(test!==expected)throw Error('Use the original Deltary export for returns through day 30 → through day 7.')
  const before=git('show','HEAD:baseline.txt').trim()
  const run=ref=>verify(tmp,before,ref,'policy.mjs',Buffer.from(expected))
  const wrong=run(git('show','HEAD:broken.txt').trim()),right=run(fixed)
  if(!right.reproduced||wrong.reproduced||wrong.runs[1].revisedErrors!==6||wrong.runs[1].firstRevisedError!==2)
    throw Error('Unexpected policy results')
  const out=mkdtempSync(sample?'sample-':'jira-')
  for(const [name,data] of [['broken',wrong],['fixed',right]])
    writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  console.log(sample?'Offline simulator':'Supplied export',field('Jira issue'),field('Confirmed revision'))
  console.log(out,'• broken 361/367 • fixed 367/367 • locally generated, self-reported')
}finally{rmSync(tmp,{recursive:true,force:true})}
