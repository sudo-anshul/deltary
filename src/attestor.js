const crypto=require('node:crypto')
const policy={repository:'sudo-anshul/deltary-policy-demo',workflowCommit:'49346dff1dc17e2e0113779c6d3f32fa8f7b94b5',path:'.github/workflows/deltary.yml'}
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')
const message=(report,artifact,archive)=>Buffer.from(JSON.stringify(['deltary/github/v1',policy,artifact,archive,hash(JSON.stringify(report))]))
function validate(report,key=require('./review-key.json')){
 try{
  const {attestation,...plain}=report
  const {artifact,archive,signature}=attestation
  if(Object.keys(attestation).length!==3||typeof artifact!=='string'||!/^\d{1,20}$/.test(artifact)||typeof archive!=='string'||!/^[a-f0-9]{64}$/.test(archive)||typeof signature!=='string'||signature.length!==88||plain.github.repository!==policy.repository)return null
  if(!crypto.verify(null,message(plain,artifact,archive),key,Buffer.from(signature,'base64')))return null
  return {plain,receipt:{...policy,artifact,archive,hash:hash(JSON.stringify(plain)),verifiedBy:'local-attestor-v1'}}
 }catch{return null}
}
module.exports={policy,message,hash,validate}
