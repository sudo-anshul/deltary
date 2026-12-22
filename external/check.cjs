const busboy=require('busboy'),assert=require('node:assert/strict'),{once}=require('node:events')
const MB=1000000
async function upload(size,limit){
 const parser=busboy({headers:{'content-type':'multipart/form-data; boundary=delta'},limits:{fileSize:limit}})
 let result
 parser.on('file',(_,file)=>{file.on('end',()=>result=!file.truncated);file.resume()})
 const closed=once(parser,'close')
 parser.write('---'.slice(1)+'delta\r\nContent-Disposition: form-data; name="file"; filename="case.bin"\r\nContent-Type: application/octet-stream\r\n\r\n')
 parser.end(Buffer.concat([Buffer.alloc(size,97),Buffer.from('\r\n--delta--\r\n')]))
 await closed
 assert.equal(typeof result,'boolean')
 return result
}
;(async()=>{
 for(const n of [20,10]){
 const cap=n*MB
 for(const size of [cap-1,cap,cap+1,cap+MB]){
 const raw=await upload(size,cap),inclusive=await upload(size,cap+1)
 assert.equal(raw,size<cap);assert.equal(inclusive,size<=cap)
 console.log({cap,size,raw,inclusive})
 }
 }
})().catch(e=>{console.error(e);process.exitCode=1})
