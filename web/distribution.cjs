const fs=require('node:fs'),assert=require('node:assert/strict')
const {unzipSync}=require('fflate')
const html=fs.readFileSync('index.html','utf8')
const kit=Buffer.from(html.match(/kit:"(UEs[A-Za-z0-9+/=]+)"/)[1],'base64')
const files=unzipSync(kit)
const source=fs.readFileSync('manifest.yml','utf8')
const id=source.match(/ecosystem::app\/([0-9a-f-]{36})/)[1]
assert(!/^0{8}-/.test(id))
assert.equal(Buffer.from(files['Deltary/manifest.yml']).toString(),source.replace(id,'00000000-0000-4000-8000-000000000000'))
assert.match(source,/title: Deltary/)
assert.match(source,/rovo:mcp:[\s\S]+tools:\s+- get-change-example/)
assert.match(source,/actionVerb: GET/)
const active=/^  rovo:$/m.test(source)
const metadata=active?source:fs.readFileSync('design/rovo.yml','utf8')
assert.match(metadata,/tag: [a-z]{1,8}\n/)
assert.match(metadata,/description: [^\n]{1,100}\n/)
assert(metadata.match(/keywords: \[(.+)\]/)[1].length<=50)
for(const [path,bytes] of Object.entries(files)){
 assert(/^Deltary\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.includes('..'))
 assert(!Buffer.from(bytes).includes(id),path)
}
const share=html.match(/share:"([^"]*)"/)?.[1]
assert.notEqual(share,undefined)
if(share){
 const u=new URL(share)
 assert.equal(u.origin,'https://developer.atlassian.com')
 assert.equal(u.pathname,'/console/install/'+id)
 assert(!u.username&&!u.password&&!u.hash)
 assert.deepEqual([...u.searchParams.keys()],['signature','product'])
 assert.equal(u.searchParams.get('product'),'jira')
 assert.match(u.searchParams.get('signature'),/^[A-Za-z0-9+/]+=*$/)
 assert.equal(share,process.env.DELTARY_INSTALL_URL)
}
console.log('Local manifest and kit checks passed.',Object.keys(files).length,'entries. Sharing URL:',share?'configured, unverified':'missing')
const gaps=[]
if(!share)gaps.push('No judge installation URL in site build')
if(!active)gaps.push('Rovo metadata staged separately pending compatible Forge validation')
if(gaps.length)console.log(gaps.join('\n'))
if(process.argv.includes('--require-share')&&gaps.length)process.exitCode=1
if(process.argv.includes('--extract-kit'))fs.writeFileSync('Deltary-Forge.zip',kit)
