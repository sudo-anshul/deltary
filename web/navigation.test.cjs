const {JSDOM}=require('jsdom')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('index.html','utf8')
const dom=new JSDOM(html,{url:'https://example.org/#downloads',runScripts:'dangerously',beforeParse(w){
 w.matchMedia=()=>({matches:true})
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{}
 Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 620}})
 w.HTMLElement.prototype.scrollTo=function({top}){this.scrollTop=top;this.onscroll?.()}
}})
const win=dom.window,doc=win.document
function route(path){
 win.history.replaceState(null,'','#'+path)
 win.dispatchEvent(new win.HashChangeEvent('hashchange'))
}
const sel=s=>doc.querySelector(s)
const nav=()=>Array.from(doc.querySelectorAll('header a')).map(a=>a.hash)
const links=nav()
assert(links.includes('#mcp'))
assert.equal(doc.querySelectorAll('summary').length,4)
for(const summary of doc.querySelectorAll('summary')){summary.click();assert(summary.parentNode.open)}
assert.equal(doc.querySelectorAll('[data-file]').length,2)
assert(sel('.get a[href="#mcp"]'))
route('downloads/forge')
assert(sel('details[open] [data-file="kit"]'))
route('tour')
assert.deepEqual(nav(),links)
for(let i=0;i<6;i++){
 assert.equal(sel('.chapters [aria-current=true]').dataset.step,String(i))
 if(i<5)sel('#advance').click()
}
assert.equal(doc.querySelectorAll('.days .removed').length,23)
assert.equal(doc.querySelectorAll('.boundary .sheet').length,30)
sel('#backStep').click()
assert.equal(sel('.chapters [aria-current=true]').dataset.step,'4')
sel('[data-step="2"]').click()
assert.equal(sel('.reel').scrollTop,1240)
Object.defineProperty(sel('.reel'),'clientHeight',{value:480})
win.dispatchEvent(new win.Event('resize'))
assert.equal(sel('.reel').scrollTop,960)
win.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Home'}))
assert(sel('#backStep').disabled)
win.dispatchEvent(new win.KeyboardEvent('keydown',{key:'End'}))
assert.equal(sel('#advance').textContent,'Try it →')
sel('#menu').click()
doc.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
assert.equal(doc.activeElement,sel('#menu'))
assert.equal(sel('#menu').getAttribute('aria-expanded'),'false')
win.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Home'}))
assert.equal(sel('#advance').textContent,'Try it →')
sel('.skip').click()
assert.equal(doc.activeElement,sel('.reel'))
route('mcp')
assert(!doc.body.classList.contains('showing'))
assert.deepEqual(nav(),links)
const uuid=sel('#uuid')
const valid=uuid.value
for(const value of ['', 'invalid',valid+'/',valid]){
 uuid.value=value
 uuid.dispatchEvent(new win.Event('input'))
 assert.equal(sel('#copy').disabled,value!==valid)
 assert.equal(uuid.getAttribute('aria-invalid'),String(value!==valid))
}
assert.equal(sel('#endpoint').textContent,'https://mcp.atlassian.com/forge/'+valid)
assert(sel('.payload').textContent.includes('get-change-example'))
route('home')
assert.equal(doc.querySelectorAll('.sheet').length,30)
assert.equal(doc.querySelectorAll('.sheet.kept').length,7)
assert(sel('#pause').hidden)
for (let day=0;day<=35;day++){
 sel('#scrub').value=day
 sel('#scrub').dispatchEvent(new win.Event('input'))
 assert.equal(sel('#oldRule').textContent,day<=30?'Accept':'Reject')
 assert.equal(sel('#newRule').textContent,day<=7?'Accept':'Reject')
 assert.equal(sel('#assertion').textContent,'assert.equal(eligible('+day+'), '+(day<=7)+')')
}
assert.match(sel('#scrub').getAttribute('aria-valuetext'),/Original Reject[.] Revised Reject/)
console.log('All 36 homepage inputs passed')
for(const path of ['start','verify','rules','access','help']){
 route('docs/'+path)
 assert.equal(sel('#chapters [aria-current]').hash,'#docs/'+path)
 assert.equal(doc.title,sel('.manual h1').textContent+' · Deltary Docs')
 assert.equal(doc.querySelectorAll('.outlineDocs button').length,doc.querySelectorAll('.manual h2,.manual summary').length)
 const toggle=sel('.manual aside button')
 toggle.click()
 assert.equal(toggle.getAttribute('aria-expanded'),'true')
 assert.equal(doc.querySelectorAll('.snippet button').length,doc.querySelectorAll('.manual pre').length)
}
doc.querySelectorAll('.outlineDocs button')[1].click()
assert(doc.querySelectorAll('.manual details')[1].open)
console.log('Five documentation routes and troubleshooting links passed')
dom.window.close()
console.log('Setup paths, navigation and six chapters passed')
