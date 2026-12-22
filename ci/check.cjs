const {execFileSync}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const repo='sudo-anshul/deltary-policy-demo',id='49892603949',sha='49346dff1dc17e2e0113779c6d3f32fa8f7b94b5'
const api=p=>execFileSync('gh',['api','--hostname','github.com','repos/'+repo+'/actions/'+p])
const digest=b=>createHash('sha256').update(b).digest('hex')
const expected='5e9313f7948f06a857cd0e791d9f84c47bf1696efa751e45f6b5e1018b125cae'
const live=process.argv.includes('--live')
if(live){
 const r=JSON.parse(api('runs/'+id))
 assert.deepEqual([r.repository.full_name,r.head_repository.full_name,r.head_sha,r.path,r.run_attempt,r.event,r.conclusion,r.head_branch],[repo,repo,sha,'.github/workflows/deltary.yml',1,'workflow_dispatch','success','main'])
 const a=JSON.parse(api('runs/'+id+'/artifacts')).artifacts.find(x=>x.id===17044530391)
 assert.equal(a.name,'deltary-'+id+'-1')
 assert.equal(a.digest,'sha256:'+expected)
}
const zip=live?api('artifacts/17044530391/zip'):fs.readFileSync(__dirname+'/run.zip')
assert.equal(digest(zip),expected)
const files=require('fflate').unzipSync(zip)
assert.deepEqual(Object.keys(files).sort(),['broken.json','fixed.json'])
for(const name of Object.keys(files)){
 const bytes=Buffer.from(files[name])
 assert.deepEqual(JSON.parse(bytes),{...require('../results/'+name),github:{repository:repo,runId:id,attempt:'1'}})
 assert.deepEqual(bytes,fs.readFileSync(__dirname+'/'+name))
 console.log(name,digest(bytes))
}
