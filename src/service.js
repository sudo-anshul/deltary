const {journal}=require('./history')
const {sha256}=require('js-sha256')
const {standalone,parse,compareRules}=require('./policy')
const {checkReport}=require('./evidence')
const digest=x=>sha256(JSON.stringify(x))
function service({read,store,proposal,authenticate}){
  return async function review(operation,key,expected,report){
    if(typeof key!=='string'||!/^([A-Z][A-Z0-9_]*-)?[1-9]\d*$/.test(key)||key.length>100)return {status:'invalid'}
    try{
      const {viewer,issue}=await read(key)
      if(!viewer||!issue?.id||!issue.fields?.updated)return {status:'unavailable'}
      const {description,updated}=issue.fields
      const rule=parse(description)
      if(!rule&&!standalone(description))return {status:'needsReview',reason:'structure'}
      if(!rule && operation==='suggest' && proposal){
        const suggestion=await proposal(description)
        return suggestion?{status:'suggested',suggestion}:{status:'ambiguous'}
      }
      if(!rule)return {status:'needsReview',reason:'wording'}
      const revision=digest([issue.id,updated,description])
      const prefix='handoff:v1:'+digest([viewer,issue.id])
      const baseKey=prefix+':base'
      const currentKey=prefix+':'+revision
      const original=await store.get(baseKey)
      const kind=rule.kind||'returns'
      if(original && original.validation!==2)return {status:'needsReview',reason:'legacy'}
      if(original && (original.rule.kind||'returns')!==kind)return {status:'incompatible'}
      const snapshot={revision,rule,updated,validation:2}
      const stale={status:'stale'}
      if(operation==='capture'){
        if(expected!==revision)return stale
        if(original)return {status:'conflict'}
        try{await store.set(baseKey,snapshot,{keyPolicy:'FAIL_IF_EXISTS'})}
        catch{ return {status:'conflict'} }
        return review('read',key)
      }
      if(!original){
        if(operation==='tool')return {status:'capture'}
        if(operation!=='read')return stale
        return {status:'capture',issueKey:issue.key,revision,rule,updated}
      }
      const log=journal(store,prefix,original)
      const head=await log.latest()
      const base=head.base
      // Pre-journal versions used an exact revision key. Only recover a matching
      // confirmation while still on the original baseline.
      const prior=!head.seq && revision!==original.revision?await store.get(currentKey):null
      const recovered=prior?.validation===2&&prior.revision===revision
      const last=recovered?prior:head.current
      const confirmed=last.revision===revision
      const status=!confirmed?'confirm':base.revision===revision?'waiting':'compared'
      const result=status==='compared'?compareRules(base.rule,rule):null
      const previous=confirmed?(head.previous||original):last
      const change=previous.rule.quote===rule.quote?'unchanged':
        compareRules(previous.rule,rule).count?'policy':'equivalent'
      const comparisons={original:compareRules(original.rule,rule),previous:compareRules(previous.rule,rule)}
      const data={status,issueKey:issue.key,revision,rule,updated,base,result,original,previous,change,comparisons,sequence:head.seq}
      const active=!!result?.count
      const evidence=active?(recovered?await store.get(currentKey+':report:v2'):head.evidence):undefined
      const legacyEvidence=!!(active&&!evidence&&await store.get(currentKey+':report'))
      if(operation==='tool')return result?{status,issueKey:issue.key,revision,baseline:base.revision,
        result,kind,originalRule:original.rule,baselineRule:base.rule,previousRule:previous.rule,
        currentRule:rule,comparisons,change,domain:kind==='uploads'?'integer MB 0-366':'integer days 0-366',
        execution:!result.count?'equivalent':evidence?(evidence.source==='reviewer-attested'?'reviewer-attested':'user-imported'):legacyEvidence?'legacy-single-case':'untested',legacyEvidence,evidence}:{status}
      if(operation==='history'){
        if(expected!==revision||report?.sequence!==head.seq)return stale
        return log.page(head,report.cursor)
      }
      if(['confirm','promote','importReport'].includes(operation)){
        if(expected!==revision)return stale
        let event
        if(operation==='confirm'){
          if(status!=='confirm')return {status:'refresh'}
          if(report?.sequence!==undefined&&report.sequence!==head.seq)return stale
          event={type:'confirm',base,current:snapshot,previous:last}
        }else if(operation==='promote'){
          if(status!=='compared'||report?.sequence!==head.seq||report?.baseline!==base.revision)return stale
          event={type:'promote',base:snapshot,current:snapshot,previous}
        }else{
          if(!active)return stale
          let signed
          if(report && Object.hasOwn(report,'attestation')){
            if(JSON.stringify(report).length>16384)return {status:'invalidReport'}
            signed=authenticate?.(report)
            if(!signed)return {status:'invalidReport'}
            report=signed.plain
          }
          const checked=checkReport(data,report)
          if(checked && signed){
            checked.receipt=signed.receipt
            checked.source='reviewer-attested'
          }
          if(!checked)return {status:'invalidReport'}
          // Ignore optional link metadata. Earlier builds retained only the validated summary.
          const summary=e=>digest([e.issueKey,e.baseline,e.revision,e.adapter,e.testSHA256,e.runs.map(r=>[r.adapterSHA256,r.commit,r.status,r.error,r.actual,
            r.baselineErrors,r.revisedErrors,r.firstBaselineError,r.firstRevisedError])])
          const reportId=digest([summary(checked),report.runs.map(r=>r.outcome?.bits)])
          const matches=e=>summary(e)===summary(checked)
          if((recovered&&evidence&&matches(evidence))||await log.contains(head,reportId,matches))
            return {...await review('read',key),duplicate:true}
          event={type:'report',base,current:snapshot,previous,evidence:checked,reportId}
        }
        if(recovered){
          const migrated={type:'confirm',base,current:prior,previous:original}
          if(evidence)migrated.evidence=evidence
          if(!await log.append(head,migrated))return {status:'conflict'}
          head.seq++
        }
        if(!await log.append(head,event))return {status:'conflict'}
        return review('read',key)
      }
      return {...data,legacyEvidence,evidence,...await log.page(head)}
    }catch(error){
      // Let Forge handle its consent challenge for asUser requests.
      if(error?.name==='NEEDS_AUTHENTICATION_ERR')throw error
      return {status:'unavailable'}
    }
  }
}
module.exports={service}
