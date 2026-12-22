import {artwork} from './art'

function windowChart(revised){
 const days=Array.from({length:30},(_,i)=>`<i style="--day:${i}" class="${i>6&&revised?'removed':''}"></i>`).join('')
 return `<div class="policy"><small>STORE-17　 /　 Return policy</small>
 <div class="policyText">Returns through day <strong>${revised?'<s>30</s> 7':'30'}</strong></div>
 <div class="days" aria-hidden="true">${days}</div>
 <div class="axis" aria-hidden="true"><span>01</span><span>07</span><span>30</span></div>
 <div class="note">${revised?'Revised rule <b>23 fewer days</b>':'Saved baseline <b>30 days</b>'}</div></div>`
}
const chapters=[
 ['Baseline','Save the original rule.','Open Deltary on a Jira issue and save the return policy. This gives you a baseline for the next edit.',windowChart(false)],
 ['Revision','The deadline moves.','The team shortens the return window to seven days. Reopen the issue and confirm the revised wording.',windowChart(true)],
 ['Boundary','Day 8 changes first.','Both rules accept day 7. Day 8 is the first return the new rule rejects. The two rules disagree on days 8 through 30.',
 `<div class="boundary">${artwork(true)}<div class="note">Day 8 <b>Accept → Reject</b></div></div>`],
 ['Test','Test the gap.','Checks on days 1 and 31 pass under both rules. Day 8 changes first. The verifier checks all 367 inputs on each commit.',
 `<div class="testRun"><small>NODE.JS　 /　 Sample comparison</small>
 <div class="assertion"><code>assert.equal(eligible(<b>8</b>), false)</code></div>
 <div class="outcomeRow"><span>Before</span><code>true</code><span>× Fail</span></div>
 <div class="outcomeRow"><span>After</span><code>false</code><b>✓ Pass</b></div></div>`],
 ['Report','Bring the result back.','Import the local JSON report on the same Jira issue. Deltary checks the test hash and the two outcomes against the confirmed change.',
 `<div class="evidence"><small>STORE-17　 /　 Imported report</small>
 <div class="policyText">Day 8 regression</div><div class="note">Test hash <b>✓ Matches</b></div>
 <div class="note">Original commit <span>× Failed</span></div><div class="note">Updated commit <b>✓ Passed</b></div></div>`],
 ['MCP','Ask about the change.','With admin approval, connect an MCP client. It can read your confirmed result using your Jira permissions.',
 `<div class="query"><small>MCP CLIENT　 /　 Example</small><div class="question">What changed in STORE-17?</div>
 <div class="answer"><b>Deltary</b><p>The return window dropped from 30 to 7 days. Day 8 is the first affected case. The imported test failed before the fix and passed afterward.</p></div></div>`]
]
export function tour(){
 return `<div class="cinema"><h1 class="announcement">How Deltary works</h1>
 <div class="reel" tabindex="0" role="region" aria-label="How Deltary works. Scroll or use arrow keys.">
 ${chapters.map(([label,title,copy,graphic],i)=>`<section class="frame" aria-label="Step ${i+1} of 6"><div class="script"><small>0${i+1}　/　06　　 ${label}</small><h2>${title}</h2><p>${copy}</p></div><div class="scene">${graphic}</div></section>`).join('')}</div>
 <div class="deck"><div class="tourProgress" aria-hidden="true"></div><span class="announcement" aria-live="polite"></span><button id="expand">Full screen</button><button id="backStep" aria-label="Previous step">←</button><div class="chapters">${chapters.map(([label],i)=>`<button aria-label="${label}" data-step="${i}">0${i+1}　${label}</button>`).join('')}</div><button id="advance">Next →</button></div></div>`
}
export function mountTour(){
 const root=document.querySelector('.cinema')
 const reel=root.querySelector('.reel'), slides=[...reel.children]
 const controls=[...root.querySelectorAll('[data-step]')]
 const back=root.querySelector('#backStep'), next=root.querySelector('#advance'), expand=root.querySelector('#expand')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let current=-1, target=null, settle, height=reel.clientHeight
 const progress=root.querySelector(".tourProgress")
 document.body.classList.add('showing')
 function update(){
  if(!reel.clientHeight)return
  if(height!==reel.clientHeight){
   height=reel.clientHeight
   reel.scrollTo({top:Math.max(0,target??current)*height,behavior:'instant'})
  }
  const position=Math.min(slides.length-1,Math.max(0,reel.scrollTop/Math.max(1,reel.clientHeight)))
  progress.style.transform="scaleX("+(position+1)/slides.length+")"
  if(target!==null && Math.abs(position-target)<.01)target=null
  const index=Math.min(slides.length-1,Math.max(0,Math.round(position)))
  slides.forEach((slide,i)=>{
   const distance=Math.min(1,Math.abs(position-i))
   slide.style.setProperty('--distance',distance)
  })
  if(index===current)return
  current=index
  root.querySelector(".announcement").textContent="Step "+(index+1)+" of 6. "+chapters[index][1]
  slides.forEach((s,i)=>{s.classList.toggle('live',i===index);controls[i].setAttribute('aria-current',String(i===index))})
  back.disabled=index===0
  next.textContent=index===slides.length-1?'Try it →':'Next →'
 }
 function go(i){
  if(i>=slides.length){location.hash='demo';return}
  target=Math.max(i,0)
  clearTimeout(settle)
  settle=setTimeout(()=>{target=null},850)
  reel.scrollTo({top:target*reel.clientHeight,behavior:motion.matches||Math.abs(target-current)>1?'instant':'smooth'})
 }
 function key(e){
  if(!root.contains(document.activeElement)||document.querySelector("nav.open")||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Escape'&&!document.fullscreenElement){if(root.classList.contains('focusView'))expand.click();else location.hash='home';return}
  const offset={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key]
  if(e.key==="Home"||e.key==="End"){e.preventDefault();go(e.key==="Home"?0:slides.length-1);return}
  if(offset){e.preventDefault();if(!e.repeat)go(Math.min(slides.length-1,(target??current)+offset))}
 }
 const sync=()=>expand.textContent=document.fullscreenElement?'Windowed':'Full screen'
 let fallback=!document.fullscreenEnabled
 if(fallback)expand.textContent="Hide chapters"
 expand.onclick=async()=>{if(!fallback)try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();return}catch{fallback=true}
  const focused=root.classList.toggle("focusView");expand.textContent=focused?"Show chapters":"Hide chapters"
 }
 controls.forEach((button,i)=>button.onclick=()=>go(i))
 back.onclick=()=>go((target??current)-1)
 next.onclick=()=>go((target??current)+1)
 window.addEventListener('resize',update)
 reel.onscroll=update
 reel.onwheel=reel.ontouchstart=()=>{target=null}
 document.addEventListener('fullscreenchange',sync)
 window.addEventListener('keydown',key)
 update()
 reel.focus({preventScroll:true})
 return ()=>{
  clearTimeout(settle)
  window.removeEventListener('resize',update)
  if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
  document.body.classList.remove('showing')
  document.removeEventListener('fullscreenchange',sync)
  window.removeEventListener('keydown',key)
 }
}
