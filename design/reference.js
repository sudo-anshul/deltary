const $=selector=>document.querySelector(selector)
function grid(){
 const columns=getComputedStyle(document.documentElement).getPropertyValue('--d-columns')
 $('#dimensions').textContent=innerWidth+' px / '+columns+' columns'
}
window.addEventListener('resize',grid)
grid()
for(const button of document.querySelectorAll('[data-token]')){
 button.onclick=async()=>{
  const value='var(--d-'+button.dataset.token+')'
  try{await navigator.clipboard.writeText(value);$('#notice').textContent='Copied '+value}
  catch{$('#notice').textContent=value}
 }
}
let limit=7
function render(){
 const n=Number($('#probe').value)
 $('#n').value=n
 $('#result').innerHTML=[30,limit].map((v,i)=>'<tr><td>'+(i?'Current':'Original')+'</td><td>Day '+v+'</td><td class="'+(n<=v?'ds-pass':'ds-fail')+'">'+(n<=v?'✓ Accept':'× Reject')+'</td></tr>').join('')
 $('#summary').textContent=(n<=30)===(n<=limit)?'Both rules agree on day '+n+'.':'The outcome changes on day '+n+'.'
 $('#explain').textContent=limit===30?'Both rules have the same boundary.':'Outcomes differ from day '+(Math.min(30,limit)+1)+' through day '+Math.max(30,limit)+'.'
}
$('#sample').onsubmit=e=>{
 e.preventDefault()
 const raw=$('#day').value.trim()
 const valid=/^\d+$/.test(raw)&&Number(raw)<=365
 $('#day').setAttribute('aria-invalid',String(!valid))
 $('#help').className=valid?'':'ds-fail'
 $('#help').textContent=valid?'Applied through day '+Number(raw)+'.':'Enter a whole number from 0 to 365.'
 if(!valid){$('#day').focus();return}
 limit=Number(raw);render()
}
$('#sample').onreset=()=>{limit=7;$('#day').removeAttribute('aria-invalid');$('#help').textContent='Enter a whole number from 0 to 365.';$('#help').className='';$('#probe').value=8;render()}
$('#probe').oninput=render
render()
$('#replay').onclick=()=>{
 const bar=$('#bar i')
 bar.getAnimations().forEach(a=>a.cancel())
 if($('#reduce').checked||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const style=getComputedStyle(bar)
 bar.animate([{transform:'scaleX(3.6)'},{transform:'scaleX(1)'}],{duration:parseFloat(style.getPropertyValue('--d-reveal')),easing:style.getPropertyValue('--d-ease').trim()})
}
function current(){
 const areas=Array.from(document.querySelectorAll('section'))
 const active=areas.filter(s=>s.getBoundingClientRect().top<130).pop()
 for(const a of document.querySelectorAll('nav a')){
  if(active&&a.hash==='#'+active.id)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 }
}
addEventListener('scroll',current)
current()
