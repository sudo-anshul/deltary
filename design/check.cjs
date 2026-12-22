const assert=require('node:assert/strict')
const fs=require('node:fs')
const {JSDOM}=require('jsdom')
const {tokens:t,css}=require('./system.cjs')
const read=n=>fs.readFileSync(n,'utf8')
const luminance=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)
function contrast(a,b,min=4.5){
 const [x,y]=[a,b].map(luminance).sort((a,b)=>b-a)
 assert((x+.05)/(y+.05)>=min,a+' on '+b)
}
for(const ink of ['graphite','ink','copy','muted','pass','fail','warning']){
 contrast(t[ink],t.paper);contrast(t[ink],t.wash)
}
contrast(t.graphite,t.lime);contrast(t.control,t.wash,3)
const dark=Object.fromEntries([...css.split('prefers-color-scheme:dark')[1].matchAll(/--d-([\w-]+):(#[\da-f]+);/g)].map(m=>[m[1],m[2]]))
for(const name of ['text','pass','fail','muted'])contrast(dark[name],dark.surface)
contrast(dark.control,dark.surface,3)
for(const file of ['Deltary-Site.html','Preview.html','Deltary.html','Deltary-Design-System.html']){
 const html=read(file)
 assert(html.includes(css),file)
 assert(!html.includes('DELTA_MARK'))
 for(const ref of html.matchAll(/var\(--d-([\w-]+)/g))assert(css.includes('--d-'+ref[1]+':'),ref[1])
}
const dom=new JSDOM(read('Deltary-Design-System.html'),{runScripts:'dangerously'})
const doc=dom.window.document
const $=s=>doc.querySelector(s)
assert.equal(doc.querySelectorAll('nav a').length,7)
for(const a of doc.querySelectorAll('nav a'))assert($(a.hash))
const compare=value=>{$('#day').value=value;$('.ds-button').click()}
compare('-1');assert.equal($('#day').getAttribute('aria-invalid'),'true')
assert.equal(doc.activeElement,$('#day'))
compare('30');assert.match($('#summary').textContent,/agree/)
compare('0');assert.match($('#summary').textContent,/changes/)
compare('366');assert.equal($('#day').getAttribute('aria-invalid'),'true')
$('.ds-outline').click();assert.equal($('#day').value,'7')
assert.equal($('#probe').value,'8')
dom.window.close()
console.log('Design system passed 21 contrast checks, four builds and interaction tests')
