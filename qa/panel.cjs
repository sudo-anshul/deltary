const fs=require('fs')
const preview=fs.readFileSync('Preview.html','utf8')
const broken=fs.readFileSync('Example-mismatch.json','utf8')
const fixed=fs.readFileSync('Example-report.json','utf8')
const script=`<script>
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
const find=s=>document.querySelector(s)
async function play(){
 const step=async s=>{find(s).click();await tick()}
 const edit=async day=>{find('form input').value='Returns: through day '+day;await step('form button');await step('footer button')}
 const paste=async obj=>{const el=find('[aria-label="Verifier JSON"]');el.value=JSON.stringify(obj);el.oninput();await step('textarea[aria-label="Verifier JSON"] + button')}
 await tick();await step('footer button');await edit(7);await paste(${broken})
 if(location.hash==='#fixed'||location.hash==='#stale')await paste(${fixed})
 if(location.hash==='#stale')await edit(14)
 document.querySelector('aside').remove()
 const msg=document.createElement('p')
 msg.textContent='Local fixture · '+document.documentElement.scrollWidth+'px / '+innerWidth+'px'
 document.body.append(msg)
}
play()
</script>`
for(const theme of ['light','dark']){
 const html=preview.replace(/@media\s*\(prefers-color-scheme:\s*dark\)/g,theme==='dark'?'@media all':'@media not all')+script
 fs.writeFileSync('qa/'+theme+'.html',html)
}
fs.writeFileSync('qa/index.html','<!DOCTYPE html><meta charset="utf-8"><title>Deltary QA</title><style>body{background:#e9edf2;color:#172b4d;font:14px system-ui}iframe{border:0;vertical-align:top}</style><p>Local fixture · Broken fix / Correct fix / After the 14-day edit</p><iframe width="320" height="920" src="light.html"></iframe> <iframe width="360" height="920" src="dark.html#fixed"></iframe> <iframe width="360" height="920" src="light.html#stale"></iframe>')
