// One plane per positive day in the original policy. Draw far to near.
export function artwork(diagramOnly=false){
 const plates=Array.from({length:30},(_,index)=>{
   const d=30-index
   const x=72+(d-1)*13+(d>=8?24:0)+(d>8?30:0)
   const y=218-(d-1)*4.85
   const face=d===8?'cut':d<8?'kept':'past'
   return `<g transform="translate(${x} ${y})"><g class="sheet ${face}" style="--delay:${(d-1)*36}ms">
   <path d="M0 0l132 71v154L0 154Z" fill="url(#${face})" stroke="currentColor" stroke-width="1.15"/>
   <path d="M0 0l4-2 132 71-4 2ZM132 71l4-2v154l-4 2Z" fill="currentColor"/>
   ${d===8?'<path d="M10 76l112 60M10 90l112 60M10 104l112 60" stroke="#354020" opacity=".25"/><text x="11" y="58" transform="skewY(28)" font-size="46" fill="#22292b">08</text>':''}
   </g></g>`
 }).join('')
 const content=`<div class="art" role="group" aria-label="Example return policy changing from 30 to 7 days">
 <div class="plateTitle"><span>Return window</span><b>30 → 7 days</b></div>
 <svg class="planes" viewBox="0 0 720 475" aria-hidden="true">
 <defs>
 <linearGradient id="past" x2=".7" y2="1"><stop stop-color="#868f90" stop-opacity=".5"/><stop offset=".46" stop-color="#353e40" stop-opacity=".78"/><stop offset="1" stop-color="#13191b"/></linearGradient>
 <linearGradient id="kept" x2=".5" y2="1"><stop stop-color="#eef0eb" stop-opacity=".9"/><stop offset=".64" stop-color="#7a8487" stop-opacity=".92"/><stop offset="1" stop-color="#343d40"/></linearGradient>
 <linearGradient id="cut" x2=".4" y2="1"><stop stop-color="#f3ffb1"/><stop offset=".52" stop-color="var(--d-lime)"/><stop offset="1" stop-color="#82913b"/></linearGradient>
 <pattern id="matrix" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#ffffff33"/></pattern>
 </defs>
 <rect width="720" height="475" fill="url(#matrix)"/>
 <path d="M0 400L720 131M0 460L720 191M0 310L307 475M446 0L720 147" stroke="#ffffff26" fill="none" stroke-dasharray="4 6"/>
 ${plates}
 <g class="leader"><path d="M207 116V50H89" stroke="var(--d-lime)" fill="none"/><circle cx="207" cy="116" r="4" fill="var(--d-lime)"/><text x="87" y="37" fill="var(--d-lime)" font-size="18">DAY 08</text></g>
 </svg>
 <div class="plateNote"><span>First change · Day 8</span><b>Accept → Reject</b></div>
 <button id="pause" aria-label="Replay animation">↻</button></div>`
 return diagramOnly?content.slice(content.indexOf("<svg"),content.indexOf("</svg>")+6):content
}
export function animate(art,button){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let timer
 function stop(){
  clearTimeout(timer)
  art.classList.remove('drawing')
  button.textContent='↻'
  button.setAttribute('aria-label','Replay animation')
  button.hidden=reduce.matches
 }
 function play(){
  stop()
  if(reduce.matches)return
  art.classList.add('drawing')
  button.textContent='Ⅱ'
  button.setAttribute('aria-label','Finish animation')
  timer=setTimeout(stop,2900)
 }
 button.onclick=()=>art.classList.contains('drawing')?stop():play()
 reduce.addEventListener?.('change',stop)
 play()
 return ()=>{clearTimeout(timer);reduce.removeEventListener?.('change',stop)}
}
