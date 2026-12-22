import {animate,artwork} from './art'
const resources=RESOURCES
const $=s=>document.querySelector(s)
const link=(route,label,style='text')=>`<a href="#${route}" class="${style}">${label}<span aria-hidden="true">→</span></a>`
const brand='<a class="brand" href="#home"><i></i>Deltary</a>'
const nav=[['home','Overview'],['tour','How it works'],['demo','Playground'],['docs','Docs'],['mcp','MCP'],['about','About']]
import {tour,mountTour} from './tour'
import {guide,mountDocs} from './docs'
const intro=(tag,title,body)=>`<section class="intro"><small>${tag}</small><h1>${title}</h1><p>${body}</p></section>`
function home(){return `<div class="overview">
<section class="hero"><div class="copy"><small>Deltary for Jira Cloud</small>
<h1>Find the change<br>your tests miss.</h1>
<p>Compare two versions of a Jira requirement. Find the first case that changes and export a test for all 367 supported inputs.</p>
<div class="actions">${link('demo','Try the playground','accent')}${link('tour','How it works','outline')}</div>
</div>${artwork()}</section>
<div class="index"><b>Explore Deltary</b>${link('docs','Quickstart')}${link('mcp','Connect via MCP')}${link('downloads','Developer tools')}</div>
<section class="feature"><div><small>01　 /　 Interactive example</small>
<h2>What happens on day 8?</h2>
<p>A store cuts its return window from 30 days to 7. Tests for days 1 and 31 still pass. Move the slider to find the days when customers get a different answer.</p>
${link('demo','Compare other rules')}</div>
<div class="example"><div class="exTitle"><small>Return eligibility</small><output for="scrub" id="readout"></output></div>
<div class="ruleLine"><span>Original · 30 days</span><b id="oldRule"></b></div><div class="band"></div>
<div class="ruleLine"><span>Revised · 7 days</span><b id="newRule"></b></div><div class="band short"></div>
<input id="scrub" aria-label="Day after purchase" type="range" min="0" max="35" value="8"><div class="ends"><span>Day 0</span><span>Day 35</span></div>
<div class="proof"><small>Test for this day</small><code id="assertion"></code></div></div></section>
<section class="features"><small>02　 /　 Workflow</small><h2>From Jira issue to regression test</h2><div>${[
['In Jira','Confirm the rule','Save the original requirement. After an edit, confirm the new wording and inspect the first case that changes.','Supported rules','docs/rules'],
['In your repository','Test both commits','Run the exported Node.js test before and after the fix. The local verifier records both outcomes.','Verification guide','docs/verify'],
['Back in Jira','Review the evidence','Import the report into the issue. A connected MCP client can read the confirmed change using your Jira permissions.','MCP setup','mcp']
].map(([place,title,copy,label,path])=>`<a href="#${path}"><small>${place}</small><h3>${title}</h3><p>${copy}</p><span>${label} →</span></a>`).join('')}</div></section>
<section class="closing"><h2>Start with one Jira issue.</h2>${link('downloads','Get Deltary','accent')}</section></div>`}

import {setup,connector} from './setup'
function mcp(){return connector(resources.appId)}
function downloads(){
 const choices=[
 ['Jira app','Review requirement changes inside a Jira Cloud issue.',resources.share?'Available':'Developer preview',
 resources.share?`<p>A site administrator selects the Jira site and reviews permissions.</p><a class="accent" href="${resources.share}">Install on Jira Cloud ↗</a>`:
 `<p>Public installation is pending. For now, try a sample issue in your browser or deploy your own copy to a Jira test site.</p><div class="actions">${link('demo','Try a sample issue','accent')}${link('downloads/forge','Get the Forge kit')}</div>`],
 ['Connect via MCP','Ask an AI client about a confirmed change.','Jira + admin access',`<p>Install Deltary on your site first. Ask your admin to enable external tool access, then configure the endpoint in a compatible client.</p>${link('mcp','Configure MCP','accent')}`],
 ['Local verifier','Run an exported test against two Git commits.','Node.js 22 + Git',`<p>Use a trusted repository and a standalone ES module. Import the resulting JSON report in the same Jira issue.</p><div class="actions"><button class="accent" data-file="verifier">Download verify.mjs ↓</button>${link('docs/verify','Read the testing guide')}</div>`],
 ['Forge developer kit','Build and install your own copy on a test site.','Source ZIP',`<p>Use Node.js 22 and a Jira test site you administer. Unzip the kit and open the Deltary directory. Review Forge pricing and permissions before registering a new app.</p><button class="accent" data-file="kit">Download Forge kit ↓</button><pre>npm install -g @forge/cli
forge login
npm ci
npm run build
npm test
forge register Deltary
forge lint
forge deploy -e development
forge install -e development --product jira</pre><p>Select a test site you administer. Open a Jira issue and choose Deltary under View app actions.</p>${link('docs','Read the quickstart')}`]
 ]
 return setup(choices,resources.share)
}
function about(){return '<div class="aboutPage">'+intro('About Deltary','The requirement changed. Did the tests?','Deltary turns a revised Jira requirement into a test case your team can run against two versions of the code.')+`<section class="columns"><h2>Why we built it</h2><article><p>A pull request can pass every existing test while implementing yesterday’s policy. Say a store cuts its return window from 30 days to 7. Tests on days 1 and 31 still pass. A return on day 8 exposes the difference.</p><h3>What counts as evidence</h3><p>The rule engine finds differences in whole-number inputs. The verifier checks each commit against its rule for all 367 supported integers. Results cover only that range and the supplied module. Imported reports describe local runs and are labelled accordingly.</p><h3>Where each step happens</h3><p>Jira stores the requirement. Forge records your baseline and confirmation. The verifier executes on your machine. This website contains a separate playground with five sample issues.</p><div class="actions">${link('docs/access','Read about data handling')}${link('demo','Explore the playground')}</div></article></section></div>`}
let cleanup=()=>{}
function render(event){
 cleanup();cleanup=()=>{}
 const [route,slug]=location.hash.slice(1).split('/')
 const pages={home,tour,docs:()=>guide(slug),mcp,downloads,about,demo:()=>'<iframe title="Deltary sample workspace"></iframe>'}
 const page=Object.hasOwn(pages,route)?route:'home'
 document.title='Deltary · '+(nav.find(([path])=>path===page)?.[1]||'Get Deltary')
 $('header').innerHTML=brand+'<button id="menu" aria-label="Menu" aria-controls="primary" aria-expanded="false">☰</button><nav id="primary" aria-label="Main">'+nav.map(([path,name])=>`<a href="#${path}" ${path===page?'aria-current="page"':''}>${name}</a>`).join('')+'</nav>'+link('downloads','Get Deltary','accent')
 $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 $('header').onclick=e=>{if(e.target.closest('a')){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}}
 if(page==='downloads')$('header>.accent').setAttribute('aria-current','page')
 $('main').innerHTML=pages[page]()
 $('footer').innerHTML=page==='demo'?'':brand+link('docs/access','Data & access')+link('docs/help','Help')+link('about','About')+link('downloads','Get Deltary')
 window.scrollTo(0,0)
 if(page==="docs")cleanup=mountDocs()
 if(event && page!=='tour')$('main').focus({preventScroll:true})
 if(page==='downloads'&&slug==='forge')$('.get details[open]').scrollIntoView()
 if(page==='home'){
 cleanup=animate($('.art'),$('#pause'))
 const scrub=$('#scrub')
 scrub.oninput=()=>{
 const day=+scrub.value
 const original=day<=30?'Accept':'Reject', revised=day<=7?'Accept':'Reject'
 $('#readout').textContent='Day '+day
 $('#oldRule').textContent=original
 $('#newRule').textContent=revised
 $('#assertion').textContent='assert.equal(eligible('+day+'), '+(day<=7)+')'
 scrub.setAttribute('aria-valuetext','Day '+day+'. Original '+original+'. Revised '+revised)
 $('.example').style.setProperty('--at',(day+.5)/36*100+'%')
 }
 scrub.oninput()
 }
 if(page==='tour')cleanup=mountTour()
 if(page==='demo')$('iframe').srcdoc=resources.demo
 if(page==='mcp'){
 const uuid=$('#uuid')
 uuid.oninput=()=>{
 const ok=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(uuid.value.trim())
 $('#endpoint').textContent=ok?'https://mcp.atlassian.com/forge/'+uuid.value.trim():'Enter a valid Forge UUID.'
 $('#uuid').setAttribute('aria-invalid',String(!ok));$('#copy').disabled=!ok;$('#copy').textContent='Copy endpoint'
 }
 uuid.oninput()
 $('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#endpoint').textContent);$('#copy').textContent='Copied'}
 catch{const range=document.createRange();range.selectNodeContents($('#endpoint'));getSelection().removeAllRanges();getSelection().addRange(range);$('#copy').textContent='Selected · copy manually'}
 }
 }
 document.querySelectorAll('[data-file]').forEach(button=>button.onclick=()=>{
 const key=button.dataset.file,a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(resources[key]),v=>v.charCodeAt(0))]))
 a.download=key==='kit'?'Deltary-Forge.zip':'verify.mjs'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 })
}
function dismissMenu(){
 if(!$('nav.open'))return
 $('#menu').click()
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!$('nav.open'))return
 e.stopPropagation()
 dismissMenu()
 $('#menu').focus()
})
for(const type of ['focusin','pointerdown'])document.addEventListener(type,e=>{
 if(!e.target.closest('#menu,#primary'))dismissMenu()
})
window.addEventListener('resize',()=>{if(innerWidth>960)dismissMenu()})
$('.skip').onclick=e=>{
 e.preventDefault()
 dismissMenu()
 window.scrollTo(0,0)
 ;($('.reel')||$('main')).focus({preventScroll:true})
}
window.addEventListener('hashchange',render)
history.scrollRestoration='manual'
render()
