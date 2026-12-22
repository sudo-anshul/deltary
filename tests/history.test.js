const test=require('node:test'),a=require('node:assert/strict')
const {service}=require('../src/service')
const good=require('../Example-report.json'),bad=require('../Example-mismatch.json')
function fixture(){
 const db=new Map()
 const issue={key:'STORE-17',id:'17'}
 let viewer='demo',v=-1
 const set=text=>{issue.fields={updated:String(++v),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text}]}]}}}
 const edit=n=>set('Returns: through day '+n)
 edit(30)
 const run=service({read:async()=>({viewer,issue}),store:{get:k=>structuredClone(db.get(k)),set:(k,x,o)=>{
   a.equal(o.keyPolicy,'FAIL_IF_EXISTS')
   if(db.has(k))throw Error('conflict')
   db.set(k,structuredClone(x))
 }}})
 const call=(op='read',d,p)=>run(op,issue.key,d?.revision,p)
 const save=async op=>{const d=await call();return call(op,d,{sequence:d.sequence})}
 const promote=d=>call('promote',d,{sequence:d.sequence,baseline:d.base.revision})
 const start=async()=>{await save('capture');edit(7);return save('confirm')}
 return {call,save,start,promote,edit,set,db,user:name=>viewer=name}
}
test('30 → 7 → 14 shows original contraction and latest expansion without changing baseline',async()=>{
 const f=fixture();await f.start()
 f.edit(14)
 const d=await f.save('confirm')
 a.deepEqual(d.result,{first:15,last:30,count:16,previous:true,current:false})
 a.deepEqual(d.comparisons.previous,{first:8,last:14,count:7,previous:false,current:true})
 a.deepEqual(d.comparisons.original,d.result)
 a.deepEqual(d.history.map(h=>h.current.rule.days),[14,7,30])
 a.deepEqual((await f.call('tool')).comparisons,d.comparisons)
})
test('explicit promotion preserves both reports, scopes future exports and isolates viewers',async()=>{
 const f=fixture();const initial=await f.start()
 const failed=await f.call('importReport',initial,bad)
 const passed=await f.call('importReport',failed,good)
 a.equal((await f.promote(failed)).status,'stale')
 const promoted=await f.promote(passed)
 a.equal(promoted.status,'waiting')
 a.equal(promoted.base.rule.days,7)
 a.equal(promoted.original.rule.days,30)
 a.equal(promoted.evidence,undefined)
 a.deepEqual(promoted.history.filter(h=>h.evidence).map(h=>h.evidence.reproduced),[true,false])
 a.equal((await f.promote(passed)).status,'stale')
 a.equal((await f.call('importReport',passed,good)).status,'stale')
 f.edit(14)
 const next=await f.save('confirm')
 a.equal(next.result.count,7)
 a.equal(next.comparisons.original.count,16)
 a.equal(next.previous.rule.days,7)
 a.equal((await f.call('importReport',next,good)).status,'invalidReport')
 const tool=await f.call('tool')
 a.equal(tool.baselineRule.days,7)
 a.equal(tool.originalRule.days,30)
 a.equal(tool.execution,'untested')
 a.equal(tool.evidence,undefined)
 f.user('other')
 a.equal((await f.call()).status,'capture')
 a.equal((await f.promote(next)).status,'stale')
 f.user(null)
 a.deepEqual(await f.call('history',next,{sequence:next.sequence}),{status:'unavailable'})
})
test('metadata updates, equivalent wording and unsupported edits have distinct states',async()=>{
 const f=fixture();const old=await f.start()
 await f.call('importReport',old,good)
 f.edit(7)
 const pending=await f.call()
 a.equal(pending.change,'unchanged')
 a.equal(pending.status,'confirm')
 a.equal(pending.evidence,undefined)
 a.equal((await f.call('importReport',old,good)).status,'stale')
 const reconfirm=await f.save('confirm')
 a.equal(reconfirm.evidence,undefined)
 a.equal((await f.call('importReport',reconfirm,good)).status,'invalidReport')
 f.set('Returns: before day 8')
 a.equal((await f.save('confirm')).change,'equivalent')
 f.set('Returns: before day 8 except VIPs')
 a.equal((await f.call('tool')).status,'needsReview')
 a.equal((await f.call('history',pending,{sequence:pending.sequence})).history,undefined)
})
test('racing promotions cannot overwrite one another',async()=>{
 const f=fixture();const d=await f.start()
 const results=await Promise.all([f.promote(d),f.promote(d)])
 a.equal(results.filter(r=>r.status==='waiting').length,1)
 a.equal((await f.call()).history.filter(h=>h.type==='promote').length,1)
})
test('history pages include every entry and reject stale cursors',async()=>{
 const f=fixture();await f.start()
 for(let i=0;i<18;i++){f.edit(i);await f.save('confirm')}
 const d=await f.call()
 let page=d,ids=[]
 while(page){
   ids.push(...page.history.map(h=>h.seq))
   page=page.older===null?null:await f.call('history',d,{sequence:d.sequence,cursor:page.older})
 }
 a.deepEqual(ids,Array.from({length:20},(_,i)=>19-i))
 await f.promote(d)
 a.equal((await f.call('history',d,{sequence:d.sequence,cursor:d.older})).status,'stale')
})
test('Jira simulator promotes a baseline and compares 14 against 7',async()=>{
 const dom=await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 try{
 const doc=dom.window.document,tick=()=>new Promise(resolve=>setImmediate(resolve))
 const click=async q=>{doc.querySelector(q).click();await tick()}
 const edit=async n=>{doc.querySelector('form input').value='Returns: through day '+n;await click('form button');await click('footer button')}
 await tick();await click('footer button');await edit(7)
 await click('.revisionLog details button')
 a.match(doc.querySelector('h1').textContent,/Baseline saved/)
 await edit(14)
 a.match(doc.querySelector('h1').textContent,/Day 8 · Reject → Accept/)
 a.match(doc.querySelector('.revisionContext').textContent,/16 fewer accepted/)
 a.match(doc.querySelector('.revisionContext').textContent,/7 more accepted/)
 }finally{dom.window.close()}
})

test('broken → fixed → repeated broken cannot roll back evidence, including legacy records',async()=>{
 const f=fixture(),d=await f.start()
 await f.call('importReport',d,bad)
 const fixed=await f.call('importReport',d,good)
 for(const report of [bad,good,{...bad,github:{repository:'example/test',runId:'10',attempt:'1'}}]){
   const repeat=await f.call('importReport',fixed,report)
   a.equal(repeat.duplicate,true)
   a.equal(repeat.sequence,fixed.sequence)
   a.deepEqual(repeat.evidence,fixed.evidence)
 }
 for(const event of f.db.values())delete event.reportId
 a.equal((await f.call('importReport',fixed,bad)).duplicate,true)
 a.equal((await f.call('importReport',fixed,{...bad,testSHA256:'0'.repeat(64)})).status,'invalidReport')
 a.deepEqual((await f.call()).history,fixed.history)
 a.deepEqual((await f.call('tool')).evidence,fixed.evidence)
})
test('a second viewer cannot read, import or promote the first viewer’s evidence',async()=>{
 const f=fixture(),d=await f.start()
 const saved=await f.call('importReport',d,good)
 f.user('second')
 a.deepEqual(await f.call('tool'),{status:'capture'})
 for(const op of ['history','importReport','promote'])a.equal((await f.call(op,saved,good)).status,'stale')
 await f.save('capture')
 a.equal((await f.call()).history.length,1)
 f.user('demo')
 a.deepEqual((await f.call()).evidence,saved.evidence)
 f.edit(14)
 const next=await f.save('confirm')
 a.equal(next.evidence,undefined)
 a.equal(next.history[1].evidence.reproduced,true)
 a.equal((await f.call('tool')).execution,'untested')
})

async function withSeven(check){
 const dom=await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 try{
  const doc=dom.window.document,tick=()=>new Promise(resolve=>setImmediate(resolve))
  const click=async q=>{doc.querySelector(q).click();await tick()}
  const edit=async n=>{
   doc.querySelector('form input').value='Returns: through day '+n
   await click('form button');await click('footer button')
  }
  const paste=async report=>{
   const field=doc.querySelector('[aria-label="Verifier JSON"]')
   field.value=JSON.stringify(report);field.oninput()
   field.closest('details').querySelector('button').click();await tick()
  }
  await tick();await click('footer button');await edit(7);await paste(good)
  await check({doc,edit,paste,click,text:()=>doc.querySelector('main').textContent})
 }finally{dom.window.close()}
}
test('rollback highlights both pairs outside history and disables active-pair export',()=>withSeven(async({doc,edit,text})=>{
 await edit(30)
 a.equal(doc.querySelector('h1').textContent,'0 changes vs your active 30-day baseline')
 a.match(doc.querySelector('main > strong').textContent,/23 inputs restored vs the previous 7-day revision, days 8–30, Reject → Accept/)
 a.match(text(),/No report for this confirmed revision.*Export unavailable/)
 a.match(text(),/Imported report · Historical/)
 a.equal(doc.querySelector('textarea'),null)
}))
test('unseen commit pair is latest by import only, replay and wrong digest preserve it',()=>withSeven(async({doc,paste,text})=>{
 const other=structuredClone(bad)
 other.runs.forEach((r,i)=>r.commit=(i?'b':'a').repeat(40))
 await paste(other)
 const latest=/Latest imported for commits a{12} → b{12}Import order only/
 a.match(text(),latest)
 a.match(text(),/Earlier import for this revision/)
 a.match(text(),/broken.json → 361\/367 \(first mismatch day 2\)/)
 await paste(good);a.match(text(),/Already imported/);a.match(text(),latest)
 await paste({...good,testSHA256:'0'.repeat(64)})
 a.match(text(),/rerun both commits/);a.match(text(),latest)
 a.equal(doc.querySelectorAll('.revisionEntry').length,4)
}))
for(const promoted of [false,true])test('7-day pass becomes historical at 14, promotion='+promoted,()=>withSeven(async({doc,edit,click,text})=>{
 if(promoted)await click('.revisionLog details button')
 await edit(14)
 a.match(text(),/No report for this confirmed revision/)
 a.match(text(),/Imported report · Historical/)
 a.doesNotMatch(text(),/Latest imported for commits/)
 if(!promoted)a.match(text(),/7 inputs newly accepted vs the previous 7-day revision, days 8–14/)
 const source=doc.querySelector('textarea[readonly]').value
 a.ok(source.includes('// Deltary-v2 '+(promoted?7:30)+' 14 returns'))
}))

test('rollback keeps the tool and panel aligned and never revives a prior report',async()=>{
 const f=fixture(),seven=await f.start()
 await f.call('importReport',seven,good)
 const active=await f.call('tool')
 a.equal(active.evidence.testSHA256,good.testSHA256)
 f.edit(30)
 const d=await f.save('confirm'),tool=await f.call('tool')
 a.equal(tool.baseline,d.base.revision)
 a.equal(tool.revision,d.revision)
 a.equal(tool.result.count,0)
 a.deepEqual(tool.comparisons.previous,{first:8,last:30,count:23,previous:false,current:true})
 a.equal(tool.evidence,undefined)
 a.equal(d.history[1].evidence.testSHA256,good.testSHA256)
 a.equal((await f.call('importReport',seven,good)).status,'stale')
})
test('denied issue yields no Jira or tool state and never reads storage',async()=>{
 let accesses=0
 const deny=service({read:async()=>{throw Error('denied')},store:{get:()=>accesses++,set:()=>accesses++}})
 for(const op of ['read','history','tool','promote','importReport','confirm','capture'])
   a.deepEqual(await deny(op,'STORE-17',good.testSHA256,good),{status:'unavailable'})
 a.equal(accesses,0)
})
for(const action of ['focus','Download Node test','Select test to copy']){
 test('external Jira edit blocks stale export on '+action,async()=>{
  const f=fixture(),seven=await f.start()
  await f.call('importReport',seven,good)
  const w=new (require('jsdom').JSDOM)('<main></main>',{runScripts:'outside-only'}).window
  try{
   const bundle=require('esbuild').buildSync({entryPoints:['ui/panel.js'],globalName:'panel',bundle:true,write:false})
   w.eval(bundle.outputFiles[0].text+';window.mountPanel=panel.mount')
   const tick=()=>new Promise(resolve=>setImmediate(resolve))
   w.mountPanel(op=>f.call(op));await tick()
   const doc=w.document
   a.match(doc.body.textContent,/Latest imported for commits/)
   let exports=0
   w.URL.createObjectURL=()=>{exports++;return 'blob:test'}
   f.edit(14)
   if(action==='focus')w.dispatchEvent(new w.Event('focus'))
   else [...doc.querySelectorAll('button')].find(b=>b.textContent===action).click()
   await tick()
   a.equal(exports,0)
   a.equal(doc.querySelector('textarea[readonly]'),null)
   a.match(doc.body.textContent,/Review the new revision/)
   a.doesNotMatch(doc.body.textContent,/Latest imported for commits/)
  }finally{w.close()}
 })
}
