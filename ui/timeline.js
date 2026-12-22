import {proof,links} from './proof'

function add(parent,tag,text,css){
  const el=document.createElement(tag)
  el.textContent=text
  if(css)el.className=css
  parent.append(el)
  return el
}
function impact(r,kind){
  if(!r.count)return '0 changes across 367 inputs'
  const range=r.first===r.last?r.first:r.first+'–'+r.last
  return r.count+' '+(r.current?'more':'fewer')+' accepted · '+(kind==='uploads'?range+' MB':(r.count===1?'day ':'days ')+range)
}
export function timeline(root,data,request,promote,open){
  const kind=data.rule.kind
  const wrap=add(root,'div','','revisionLog')
  if(data.status!=='waiting'){
    const context=add(wrap,'div','','revisionContext')
    for(const [key,title] of [['original','Original'],['previous','Previous confirmation']]){
      const from=data[key]
      if(key==='previous'&&from.revision===data.original.revision)continue
      const line=add(context,'div','')
      add(line,'small',title+' → '+(data.status==='confirm'?'pending':'current'))
      add(line,'b',from.rule.quote+' → '+data.rule.quote)
      add(line,'span',impact(data.comparisons[key],kind))
    }
    if(data.change==='unchanged')add(wrap,'p','Jira updated, policy wording unchanged. Reports stay tied to the exact Jira revision.')
    if(data.change==='equivalent')add(wrap,'p','Wording changed. The previous and current rules agree on all 367 inputs.')
  }
  if(data.status==='compared'){
    const box=add(wrap,'details','')
    add(box,'summary','Use current rule as baseline')
    add(box,'p','Future tests will compare against “'+data.rule.quote+'”. Earlier reports stay in history and will no longer count as active. Promotion does not verify the code.')
    const confirm=add(box,'button','Confirm baseline change')
    confirm.onclick=async()=>{
      confirm.disabled=true
      try{await promote({sequence:data.sequence,baseline:data.base.revision})}
      catch{add(box,'p','Unable to promote. Refresh before trying again.')}
      finally{confirm.disabled=false}
    }
  }
  const list=add(wrap,'div','','events')
  let cursor=data.older
  function append(entries){
    for(const entry of entries){
      const row=add(list,'div','','revisionEntry')
      const title={capture:'Original baseline',promote:'Baseline promoted',confirm:'Rule confirmed',report:'Imported report'}[entry.type]
      const active=entry.seq===data.sequence&&data.status==='compared'
      const same=data.status==='compared' && entry.current.revision===data.revision && entry.base.revision===data.base.revision
      const badge=entry.evidence?(active?' · Latest import':same?' · Earlier import for this revision':' · Historical'):''
      add(row,'small',title+badge)
      add(row,'b',entry.current.rule.quote)
      add(row,'code','#'+entry.seq+' · '+entry.current.revision.slice(0,10))
      if(entry.type!=='capture'&&entry.type!=='promote')add(row,'span','Compared with '+entry.base.rule.quote)
      if(entry.evidence){
        add(row,'code',(entry.evidence.source==='reviewer-attested'?'Signed local verification · ':'User-imported · ')+entry.evidence.runs.map(r=>r.commit.slice(0,12)).join(' → '))
        const report=proof(entry.evidence,kind)
        const detail=add(row,'details','')
        add(detail,'summary','Self-reported · '+report.heading)
        if(entry.evidence.adapter){
          add(detail,'code',entry.evidence.adapter)
          for(const run of entry.evidence.runs)add(detail,'code',run.commit+' · adapter '+run.adapterSHA256)
        }
        links(detail,entry.evidence,open)
        for(const run of report.rows)add(detail,'p',run.label+' · '+run.score+' · '+run.detail)
        add(detail,'code','Test SHA-256 '+entry.evidence.testSHA256)
      }
    }
  }
  append(data.history)
  if(cursor!==null){
    const more=add(wrap,'button','Load older entries','secondary')
    more.onclick=async()=>{
      more.disabled=true
      try{
        const page=await request({sequence:data.sequence,cursor})
        if(!page?.history)throw Error()
        append(page.history)
        cursor=page.older
        if(cursor===null)more.remove()
        else more.disabled=false
      }catch{more.textContent='History changed. Refresh to continue.'}
    }
  }
}
