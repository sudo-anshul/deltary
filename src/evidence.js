const {sha256}=require('js-sha256')
const {witnessTest}=require('./witness')

// The report is self-reported. Recompute all counts and the verdict from the
// supplied answers, using the confirmed Jira rules rather than client limits.
const only=(obj,fields)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
  Object.keys(obj).every(k=>fields.split(' ').includes(k))
function checkReport(data,report){
  if(!only(report,'version kind issueKey baseline revision adapter inputs testSHA256 runs reproduced github'))return null
  try{if(encodeURIComponent(JSON.stringify(report)).replace(/%../g,"x").length>16384)return null}catch{return null}
  if(report.issueKey!==data.issueKey||report.baseline!==data.base?.revision||report.revision!==data.revision||
    typeof report.adapter!=='string'||report.adapter.length>200||
    !/^([a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.mjs$/.test(report.adapter))return null
  const source=witnessTest(data)
  if(!source || report?.version!==3 || report.inputs!==367 ||
     report.kind!==(data.rule.kind||'returns') || report.testSHA256!==sha256(source) ||
     !Array.isArray(report.runs)||report.runs.length!==2)return null
  const runs=[]
  for(const run of report.runs){
    if(!only(run,'commit adapterSHA256 status exitCode '+(run?.status==='error'?'error':'outcome baselineErrors revisedErrors firstBaselineError firstRevisedError')) ||
      typeof run.adapterSHA256!=='string'||!/^[a-f0-9]{64}$/.test(run.adapterSHA256))return null
    if(typeof run?.commit!=='string'||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(run.commit))return null
    if(run.status==='error'){
      if(!['execution','timeout','invalid-output','non-boolean'].includes(run.error)||
         run.outcome!==undefined || !(run.exitCode===null||Number.isInteger(run.exitCode)))return null
      runs.push({adapterSHA256:run.adapterSHA256,commit:run.commit,status:'error',error:run.error})
      continue
    }
    if(!only(run.outcome,"bits day expected actual"))return null
    const {bits,day,expected,actual}=run.outcome||{}
    if(typeof bits!=='string'||bits.length!==367||/[^01]/.test(bits)||
       day!==data.result.first||expected!==data.result.current||actual!==(bits[day]==='1'))return null
    function errors(rule){
      const result=[]
      for(let i=0;i<367;i++){
        const accepts=rule.op==='before'?i<rule.days:i<=rule.days
        if(accepts!==(bits[i]==='1'))result.push(i)
      }
      return result
    }
    const old=errors(data.base.rule),next=errors(data.rule)
    const status=next.length?'fail':'pass'
    if(run.status!==status||run.exitCode!==(next.length?1:0)||
       run.baselineErrors!==old.length||run.revisedErrors!==next.length||
       run.firstBaselineError!==(old[0]??null)||run.firstRevisedError!==(next[0]??null))return null
    runs.push({adapterSHA256:run.adapterSHA256,commit:run.commit,status,actual,baselineErrors:old.length,revisedErrors:next.length,
      firstExpected:next.length?(data.rule.op==='before'?next[0]<data.rule.days:next[0]<=data.rule.days):null,
      firstBaselineError:old[0]??null,firstRevisedError:next[0]??null})
  }
  if(runs[0].commit===runs[1].commit)return null
  const reproduced=runs[0].baselineErrors===0 && runs[1].revisedErrors===0
  if(report.reproduced!==reproduced)return null
  const github=references(report.github,runs)
  if(report.github!==undefined&&!github)return null
  const receipt=require('./receipts').receipt(report)
  return {...(receipt?{receipt}:{}),...(github?{github}:{}),version:3,issueKey:data.issueKey,baseline:data.base.revision,revision:data.revision,adapter:report.adapter,inputs:367,source:'user-imported',testSHA256:report.testSHA256,runs,reproduced}
}
module.exports={checkReport}

function references(meta,runs){
  if(!meta||typeof meta.repository!=='string'||
    !/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(meta.repository)||
    Object.keys(meta).sort().join(',')!=='attempt,repository,runId'||
    ![meta.runId,meta.attempt].every(s=>typeof s==='string'&&/^[1-9]\d{0,19}$/.test(s)))return null
  const root='https://github.com/'+meta.repository
  return {...meta,runUrl:root+'/actions/runs/'+meta.runId+'/attempts/'+meta.attempt,
    commits:runs.map(r=>root+'/commit/'+r.commit)}
}
