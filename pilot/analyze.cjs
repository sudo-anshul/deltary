const fs=require('node:fs'),assert=require('node:assert/strict')
function analyze(rows,who){
 assert.equal(rows.length,2)
 return rows.map((r,i)=>{
  const task=i?'uploads':'returns',first=i?5:2
  assert(r.who===who&&r.repo===task&&r.assisted===(who==='A'?i===1:i===0))
  assert(typeof r.help==='boolean'&&Number.isFinite(r.seconds)&&r.seconds>=0&&Number.isFinite(r.setup)&&r.setup>=0)
  let t=0,wrong=0,correct=null
  for(const [sec,x,expected,actual] of r.attempts){
   assert(Number.isFinite(sec)&&sec>=t&&sec<=r.seconds&&Number.isInteger(Number(x))&&Number(x)>=0&&Number(x)<=366)
   t=sec
   if(sec>300)continue
   if(Number(x)===first&&expected==='Accept'&&actual==='Reject')correct??=sec
   else wrong++
  }
  return {who,task,condition:r.assisted?'Deltary':'plain',setupSeconds:r.setup,firstCorrectSeconds:correct,incorrectSubmissions:wrong,helpReceived:r.help,overFiveMinutes:r.seconds>300,reproductionForManualReview:r.steps,friction:r.friction}
 })
}
module.exports={analyze}
if(require.main===module){
 const paths=process.argv.slice(2)
 assert(paths.length===2,'Provide A.json and B.json in order')
 console.log(JSON.stringify(paths.flatMap((p,i)=>analyze(JSON.parse(fs.readFileSync(p)),i?'B':'A')),null,2))
}
