// Freshness concerns Jira. Provenance and policy correctness are independent.
export function reviewStatus(add,data){
 const {evidence,rule,result,history}=data
 const prior=history?.find(entry=>entry.evidence)
 const box=add('div','')
 box.className='reviewStatus'
 const tag=add('b',evidence?'Current':'Untested',box)
 tag.className='badge'
 if(prior&&!evidence)add('span','Stale · previous report',box).className='stale'
 if(!evidence){
   add('p','No report for this confirmed revision.',box)
   if(result.count)add('strong','Run the exported test on both commits.',box)
   return
 }
 const [before,after]=evidence.runs
 const input=i=>rule.kind==='uploads'?i+' MB':'day '+i
 const failed=evidence.runs.some(r=>r.status==='error')
 const n=after.revisedErrors
 const mismatch=n||before.baselineErrors
 tag.textContent='Current · '+(failed?'Execution error':mismatch?'Mismatch':'Matched')
 tag.dataset.outcome=failed||mismatch?'warning':'matched'
 const title=failed?'Comparison incomplete':(367-n)+'/367 match the revised rule'
 add('strong',title,box)
 if(failed)add('p','Check the adapter and runtime, then rerun both commits.',box)
 else if(n)add('p','First mismatch · '+input(after.firstRevisedError)+'. '+(after.firstRevisedError<result.first?'Check valid inputs before the boundary.':'Inspect the failing input in the revised commit.'),box)
 else if(before.baselineErrors)add('p','Baseline mismatch · '+input(before.firstBaselineError)+'. Review the earlier commit.',box)
 else add('p','Both rules matched. Review the commit pair below.',box)
 if(!failed && n && typeof after.firstExpected==='boolean')
   add('strong',input(after.firstRevisedError)+' · '+(after.firstExpected?'Expected Accept, got Reject':'Expected Reject, got Accept'),box)
 add('small',evidence.source==='reviewer-attested'?'Signed local verification · GitHub run #'+evidence.github.runId:evidence.receipt?'User-imported · matches archived GitHub run #'+evidence.github.runId:'User-imported · not CI-verified',box)
}
