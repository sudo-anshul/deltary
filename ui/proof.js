// Use only validated summaries. Each commit has two distinct comparisons.
export function proof(evidence,kind){
  const input = i => kind==='uploads'?i+' MB':'day '+i
  const failed=evidence.runs.some(r=>r.status==='error')
  const heading=failed?'Execution incomplete':evidence.reproduced?
    'Both commits match their respective rules':'Policy mismatch'
  const rows=evidence.runs.map((run,i)=>{
    const label=(i?'After':'Before')+' · '+run.commit.slice(0,12)
    if(run.status==='error')return {label,score:'Execution error · '+run.error,detail:'No valid result for this commit.'}
    const n=i?run.revisedErrors:run.baselineErrors
    const first=i?run.firstRevisedError:run.firstBaselineError
    const score=(367-n)+'/367 match the '+(i?'revised rule':'comparison baseline')
    const detail='Revised test · '+run.status.toUpperCase()+
      (n?' · First mismatch against '+(i?'revision':'baseline')+' at '+input(first):'')
    return {label,score,detail}
  })
  return {heading,rows}
}

export function links(parent,evidence,open){
  const ref=evidence?.github
  if(!ref)return
  const box=document.createElement('div')
  box.className='reportLinks'
  box.textContent=evidence.source==='reviewer-attested'?'Signed run reference · GitHub access required':evidence.receipt?'Archived run · GitHub access required':'Self-reported links · GitHub access required'
  for(const [i,url] of [ref.runUrl,...ref.commits].entries()){
    const a=document.createElement('a')
    a.textContent=i?(i===1?'Before ':'After ')+evidence.runs[i-1].commit.slice(0,8):'Run #'+ref.runId+' · attempt '+ref.attempt
    a.href=url
    a.target='_blank'
    a.rel='noopener noreferrer'
    if(open)a.onclick=async event=>{
      event.preventDefault()
      try{await open(url)}catch{a.title=url; a.textContent='Copy link: '+url}
    }
    box.append(a)
  }
  parent.append(box)
}
