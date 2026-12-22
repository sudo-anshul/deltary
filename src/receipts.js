// Install-time trust snapshot. Only exact JSON content from the audited archive
// qualifies. Re-run node ci/check.cjs --live before admitting new receipts.
const {sha256}=require('js-sha256')
const trusted=new Set(['e26f4598baf0ce400589faf815cdcd30c37a00066a8b10acec7f8db1c36dfb06','30687d48eab53be7751a398060f02983296a045162ddb56b597590aba627859b'])
exports.receipt=report=>{
 const hash=sha256(JSON.stringify(report,null,2)+'\n')
 return trusted.has(hash)?{hash,artifact:'17044530391',workflowCommit:'49346dff1dc17e2e0113779c6d3f32fa8f7b94b5'}:null
}
