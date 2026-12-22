const {policy,message,hash}=require('../src/attestor')
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('node:assert/strict'),crypto=require('crypto'),{execFileSync:exec}=require('child_process')
const api=s=>exec('gh',['api','--hostname','github.com','repos/'+policy.repository+'/actions/'+s],{timeout:45000,maxBuffer:2e6})
function checkRun(r,id){
 assert.deepEqual([String(r.id),r.repository.full_name,r.head_repository.full_name,r.head_sha,r.path,r.event,r.conclusion,r.head_branch,r.status],[id,policy.repository,policy.repository,policy.workflowCommit,policy.path,'workflow_dispatch','success','main','completed'])
 assert(Number.isSafeInteger(r.run_attempt)&&r.run_attempt>0)
}
async function collect(id,testFile,out,keyFile){
 assert(/^[1-9]\d{0,18}$/.test(id))
 const r=JSON.parse(api('runs/'+id))
 checkRun(r,id)
 const attempt=String(r.run_attempt)
 const items=JSON.parse(api('runs/'+id+'/artifacts?per_page=100')).artifacts.filter(a=>a.name==='deltary-'+id+'-'+attempt)
 assert.equal(items.length,1)
 const a=items[0]
 assert(!a.expired&&a.size_in_bytes<=65536&&Number.isSafeInteger(a.id))
 const zip=api('artifacts/'+a.id+'/zip'),archive=hash(zip)
 assert.equal('sha256:'+archive,a.digest)
 const files=require('fflate').unzipSync(zip,{filter:f=>{assert(f.originalSize<=16384);return true}})
 assert.deepEqual(Object.keys(files).sort(),['broken.json','fixed.json'])
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deltary-'))
 try{
  exec('git',['clone','-qb','main',path.resolve(__dirname,'../integrations/Deltary-Demo.bundle'),tmp])
  exec(process.execPath,[path.resolve(__dirname,'../integrations/compare.mjs'),tmp,testFile?path.resolve(testFile):tmp+'/deltary.test.mjs'],{env:{PATH:process.env.PATH},cwd:tmp,stdio:'inherit'})
  const reports={}
  for(const name of Object.keys(files)){
   const expected={...JSON.parse(fs.readFileSync(tmp+'/results/'+name)),github:{repository:policy.repository,runId:id,attempt}}
   assert.deepEqual(Buffer.from(files[name]),Buffer.from(JSON.stringify(expected,null,2)+'\n'))
   reports[name]=expected
  }
  if(keyFile){
   const key=crypto.createPrivateKey(fs.readFileSync(keyFile))
   assert.equal(crypto.createPublicKey(key).export({type:'spki',format:'pem'}),require('../src/review-key.json'))
   for(const report of Object.values(reports)){
    const artifact=String(a.id)
    report.attestation={artifact,archive,signature:crypto.sign(null,message(report,artifact,archive),key).toString('base64')}
   }
  }
  fs.mkdirSync(out)
  for(const [name,report] of Object.entries(reports))fs.writeFileSync(path.join(out,name),JSON.stringify(report,null,2)+'\n')
  console.log('Authenticated run',id,'attempt',attempt,'artifact',a.id,archive)
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
module.exports={checkRun}
if(require.main===module){
 const [id,file,out,key]=process.argv.slice(2)
 collect(id,file==='--sample'?null:file,out,key).catch(e=>{console.error(e.message);process.exitCode=1})
}
