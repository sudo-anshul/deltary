const test=require('node:test'),a=require('node:assert/strict')
const {service}=require('../src/service'),{parse,compareRules}=require('../src/policy')
const doc=(...lines)=>({type:'doc',content:lines.map(text=>({type:'paragraph',content:[{type:'text',text}]}))})
const rule=n=>'Returns: through day '+n
function fixture(){
 const db=new Map(),f={viewer:'a',issue:{key:'STORE-17',id:'17',fields:{updated:'1',description:doc(rule(30))}}}
 const review=service({read:async()=>{if(!f.viewer)throw Error();return f},store:{get:k=>db.get(k),set:(k,v,opts)=>{a.equal(opts.keyPolicy,'FAIL_IF_EXISTS');if(db.has(k))throw Error();db.set(k,v)}}})
 f.run=(op='read',rev)=>review(op,'STORE-17',rev)
 f.edit=n=>f.issue.fields.description=doc(rule(n))
 f.save=async op=>f.run(op,(await f.run()).revision)
 return f
}
test('authorized tool and panel agree only after confirmation',async()=>{
 const f=fixture()
 a.equal((await f.save('capture')).status,'waiting')
 f.edit(7)
 a.deepEqual(await f.run('tool'),{status:'confirm'})
 const x=await f.save('confirm'),t=await f.run('tool')
 a.deepEqual(x.result,{first:8,last:30,count:23,previous:true,current:false})
 a.deepEqual(t.result,x.result);a.equal(t.baseline,x.base.revision);a.equal(t.revision,x.revision);a.equal(t.execution,'untested')
 f.issue.fields.updated='2';a.deepEqual(await f.run('tool'),{status:'confirm'})
 f.viewer='b';a.deepEqual(await f.run('tool'),{status:'capture'})
 f.viewer=null;a.deepEqual(await f.run('tool'),{status:'unavailable'})
})
test('stale capture, overwrite and stale confirmation blocked',async()=>{
 const f=fixture(),x=await f.run();f.edit(8)
 a.equal((await f.run('capture',x.revision)).status,'stale')
 await f.save('capture');f.edit(9)
 a.equal((await f.save('capture')).status,'conflict')
 const y=await f.run();f.edit(10)
 a.equal((await f.run('confirm',y.revision)).status,'stale')
 a.equal((await f.save('confirm')).result.first,9)
})
test('ambiguous, unsupported and invalid policies',()=>{
 for(const d of [doc(),doc(rule(7),rule(8)),doc(rule(366)),doc(rule(-1)),doc('Returns: around day 7')])a.equal(parse(d),null)
})
test('inclusive and exclusive bounds, both directions and equivalence',()=>{
 for(let i=0;i<=365;i++)for(let j=0;j<=365;j++){
 const r=compareRules({days:i,op:'through'},{days:j,op:'before'})
 a.equal(r.count,Math.abs(i+1-j))
 if(r.count){a.equal(r.first,Math.min(i+1,j));a.equal(r.last,Math.max(i,j-1));a.equal(r.current,j>i+1)}
 }
})
test('preview click flow and reset',async()=>{
 const {JSDOM}=require('jsdom')
 const dom=await JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 const d=dom.window.document,wait=()=>new Promise(resolve=>setImmediate(resolve))
 const click=async s=>{d.querySelector(s).click();await wait()}
 await wait();await click('footer button')
 d.querySelector('input').value=rule(7);await click('form button');await click('footer button')
 a.match(d.querySelector('h1').textContent,/Day 8 · Accept → Reject/)
 a.equal(d.querySelectorAll('.changed').length,23)
 a.match(d.querySelector('textarea[readonly]').value,/eligible\(8\)/)
 await click('[type=reset]');a.match(d.querySelector('h1').textContent,/Save the original/)
 dom.window.close()
})

test('Forge consent challenge propagates through the resolver service', async()=>{
 const error=Object.assign(new Error('Consent required'),{name:'NEEDS_AUTHENTICATION_ERR'})
 const review=service({read:async()=>{throw error}})
 await a.rejects(review('read','STORE-17'),raised=>raised===error)
})
test('upload limits, trial expiry and natural-language returns',async()=>{
 const extract=line=>parse(doc(line))
 a.equal(compareRules(extract('Uploads must be at most 20 MB'),extract('Uploads: up to 10 MB')).first,11)
 a.equal(compareRules(extract('Free trial lasts 14 days'),extract('Free trial lasts 7 days')).first,7)
 a.equal(compareRules(extract('Accept returns up to 30 days'),extract(rule(7))).first,8)
 a.equal(parse(doc(rule(7),'Uploads: up to 10 MB')),null)
 const f=fixture()
 await f.save('capture')
 f.issue.fields.description=doc('Free trial lasts 14 days')
 a.equal((await f.run()).status,'incompatible')
})
test('AI suggestions require an exact source paragraph and matching number',async()=>{
 const {suggest}=require('../src/suggest')
 const quote='The upload size limit is 10 MB.'
 const chat=rule=>async()=>({choices:[{message:{content:JSON.stringify({quote,rule})}}]})
 a.equal((await suggest(doc(quote),chat('Uploads: up to 10 MB'))).quote,quote)
 a.equal(await suggest(doc(quote),chat('Uploads: up to 11 MB')),null)
 a.equal(await suggest(doc('A different 10 MB rule'),chat('Uploads: up to 10 MB')),null)
})
test('extra context blocks all operations, even after a confirmed revision',async()=>{
 const f=fixture()
 await f.save('capture')
 f.edit(7)
 const ok=await f.save('confirm')
 for(const extra of ['Premium customers have 30 days.','Exceptions apply.', 'VIPs only']){
  f.issue.fields.description=doc(rule(7),extra)
  for(const op of ['read','capture','confirm','suggest','tool','importReport']){
   a.deepEqual(await f.run(op,ok.revision),{status:'needsReview',reason:'structure'})
  }
 }
})
test('only one text paragraph with harmless formatting is accepted',()=>{
 const x=doc(rule(7))
 x.content[0].content=[{type:'text',text:'Returns: '},{type:'text',text:'through day 7',marks:[{type:'strong'}]}]
 a.equal(parse(x).quote,rule(7))
 a.equal(parse(doc('',rule(7),' ')).days,7)
 for(const type of ['bulletList','table','heading','panel','blockquote']){
  const node={type,content:doc('Premium members only').content}
  a.equal(parse({type:'doc',content:[...x.content,node]}),null)
  a.equal(parse({type:'doc',content:[{type,content:x.content}]}),null)
 }
 x.content[0].content[1].marks=[{type:'strike'}]
 a.equal(parse(x),null)
 a.equal(parse(doc('Returns: through day 7 except on weekends')),null)
})
test('equivalent wording reports no change, exposes both sources and no test',async()=>{
 const f=fixture()
 f.edit(7)
 await f.save('capture')
 f.issue.fields.description=doc('Returns: before day 8')
 const data=await f.save('confirm'),m=await f.run('tool')
 a.deepEqual(m.result,{count:0})
 a.equal(m.originalRule.quote,rule(7))
 a.equal(m.currentRule.op,'before')
 a.equal(m.execution,'equivalent')
 a.equal(require('../src/witness').witnessTest(data),null)
})
test('legacy baseline cannot be silently reused or overwritten',async()=>{
 const f=fixture()
 const review=service({read:async()=>f,store:{get:()=>({rule:{days:30,op:'through'}}),set:()=>a.fail('overwrite')}})
 for(const op of ['read','capture','confirm','tool','importReport'])a.deepEqual(await review(op,'STORE-17'),{status:'needsReview',reason:'legacy'})
})
test('panel shows sources inline, handles equivalence and removes prior evidence controls',async()=>{
 const dom=await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 try{
 const d=dom.window.document,tick=()=>new Promise(resolve=>setImmediate(resolve))
 const click=async q=>{d.querySelector(q).click();await tick()}
 const edit=async text=>{d.querySelector('form input').value=text;await click('form button')}
 await tick()
 await edit(rule(7));await click('footer button')
 await edit('Returns: before day 8');await click('footer button')
 a.match(d.querySelector('h1').textContent,/No behavior change/)
 a.deepEqual([...d.querySelectorAll('article strong')].map(x=>x.textContent),[rule(7),'Returns: before day 8'])
 a.ok([...d.querySelectorAll('article mark')].some(x=>x.textContent==='before'))
 a.equal(d.querySelector('textarea[readonly]'),null)
 await edit(rule(3));await click('footer button')
 a.ok(d.querySelector('textarea[readonly]'))
 await edit('Returns: through day 7 except for premium customers')
 a.equal(d.querySelector('h1').textContent,'Needs review')
 a.equal(d.querySelector('textarea,main input[type=file],main footer button'),null)
 }finally{dom.window.close()}
})
test('Jira panel simulation renders mismatch, success and invalid evidence distinctly',async()=>{
 const dom=await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 try {
  const d=dom.window.document,tick=()=>new Promise(resolve=>setImmediate(resolve))
  const click=async q=>{d.querySelector(q).click();await tick()}
  const load=async report=>{
   const file=d.querySelector('input[type=file]')
   Object.defineProperty(file,'files',{value:[{size:3000,text:async()=>JSON.stringify(report)}]})
   await file.onchange()
   await tick()
   return d.querySelector('main').textContent
  }
  await tick();await click('footer button')
  d.querySelector('form input').value=rule(7)
  await click('form button');await click('footer button')
  const bad=await load(require('../Example-mismatch.json'))
  a.match(bad,/361\/367 match the revised rule/)
  a.match(bad,/day 2/)
  a.match(bad,/Self-reported/i)
  const sample=require('../Example-report.json')
  const good=await load({...sample,github:{repository:'example/demo',runId:'123',attempt:'1'}})
  const links=[...d.querySelectorAll('.reportLinks a')]
  a.equal(links[0].href,'https://github.com/example/demo/actions/runs/123/attempts/1')
  a.equal(links[2].href,'https://github.com/example/demo/commit/'+sample.runs[1].commit)
  a.ok(links.length>=6)
  a.match(good,/Both commits match their respective rules/)
  a.match(good,/367\/367 match the comparison baseline/)
  a.match(good,/367\/367 match the revised rule/)
  a.match(await load({version:1}),/Report mismatch/)
 }finally{dom.window.close()}
})
test('copy fallback and pasted evidence preserve validation and history',async()=>{
 const dom=await require('jsdom').JSDOM.fromFile('Preview.html',{runScripts:'dangerously'})
 try{
  const d=dom.window.document,tick=()=>new Promise(resolve=>setImmediate(resolve))
  const click=async s=>{d.querySelector(s).click();await tick()}
  await tick();await click('footer button')
  d.querySelector('form input').value=rule(7)
  await click('form button');await click('footer button')
  const button=t=>[...d.querySelectorAll('button')].find(b=>b.textContent===t)
  button('Select test to copy').click();await tick()
  a.ok(d.querySelector('textarea[readonly]').closest('details').open)
  for(const text of ['{','null','[]',' '.repeat(512001)+'{}',JSON.stringify(require('../Example-mismatch.json')),JSON.stringify(require('../Example-report.json'))]){
   const el=d.querySelector('[aria-label="Verifier JSON"]')
   el.value=text;el.oninput();button('Import pasted report').click();await tick()
   a.match(d.querySelector('main').textContent,text.includes('runs')?(text.includes('"reproduced":true')?/367\/367 match the revised/:/361\/367 match the revised/):/valid JSON object/)
  }
 }finally{dom.window.close()}
})
