import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {verify} from '../verify.mjs'
const ci=process.env.GITHUB_ACTIONS==='true'
const repo=ci?'.':process.argv[2]
const raw=ci?process.env.EXPORTED_TEST:readFileSync(process.argv[3]).toString('base64')
if(!raw||raw.length>4096||Buffer.from(raw,'base64').toString('base64')!==raw)throw Error('Expected canonical base64')
const test=Buffer.from(raw,'base64')
if(!/^\/\/ Deltary-v2 30 7 returns$/m.test(test.toString()))throw Error('Use a 30 to 7 returns export')
const before='81551e8eadd8f8af3fd73c1dcad5c91acfddf5e8'
const refs={broken:'839f918e2b06beffaa34d4e500ae35a713a21d4c',fixed:'ed523b519c1221709c4ccb5551f558dc22a16779'}
mkdirSync('results',{recursive:true})
for(const [name,ref] of Object.entries(refs)){
 const report=verify(repo,before,ref,'policy.mjs',test)
 if(ci)report.github={repository:process.env.GITHUB_REPOSITORY,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT}
 writeFileSync('results/'+name+'.json',JSON.stringify(report,null,2)+'\n')
 const [old,next]=report.runs
 const error=report.runs.some(r=>r.status==='error')
 console.log(name,error?'Execution error':(367-next.revisedErrors)+'/367, first mismatch '+(next.firstRevisedError??'none'))
 // Broken is a negative control. Preserve both outputs even when a control fails.
 if(error)process.exitCode=2
 else if(old.baselineErrors || (name==='broken'?next.revisedErrors!==6||next.firstRevisedError!==2||next.outcome.actual!==false:!report.reproduced))process.exitCode ||= 1
}
