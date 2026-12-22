const test=require('node:test'),a=require('node:assert/strict')
const {suggest}=require('../src/suggest')
const doc=(...lines)=>({type:'doc',content:lines.map(text=>({type:'paragraph',content:[{type:'text',text}]}))})
test('suggestion respects units and boundary, unsafe wording never reaches chat',async()=>{
 const quote='Returns are accepted before day 7.'
 const chat=rule=>async()=>({choices:[{message:{content:JSON.stringify({quote,rule})}}]})
 for(const rule of ['Returns: through day 7','Uploads: up to 7 MB','Free trial lasts 7 days'])
   a.equal(await suggest(doc(quote),chat(rule)),null)
 a.ok(await suggest(doc(quote),chat('Returns: before day 7')))
 for(const d of [doc(quote,'Premium gets 30 days.'),doc(quote+' Except members.'),doc('The upload size limit is 7.5 MB.')])
   a.equal(await suggest(d,()=>a.fail('Unexpected AI request')),null)
})
test('Forge entry points share confirmed evidence, respect caller and deny inaccessible Jira issues',async()=>{
 const db=new Map()
 let viewer='a',allowed=true,version=0,calls=0
 const issue={key:'STORE-17',id:'17'}
 class Resolver{
   constructor(){this.handlers={}}
   define(k,fn){this.handlers[k]=fn}
   getDefinitions(){return this.handlers}
 }
 const mocks={
   '@forge/resolver':Resolver,
   '@forge/llm':{chat:()=>{calls++}},
   '@forge/kvs':{kvs:{get:k=>db.get(k),set:(k,v)=>db.set(k,v)}},
   '@forge/api':{route:String.raw,asUser:()=>({requestJira:async path=>{
     if(path==='/rest/api/3/myself')return {ok:true,json:()=>({accountId:viewer})}
     a.equal(path,'/rest/api/3/issue/STORE-17?fields=description,updated')
     return {ok:allowed,status:allowed?200:403,json:()=>({...issue,fields:{updated:String(version),description:doc('Returns: through day '+(version?7:30))}})}
   }})}
 }
 const code=require('esbuild').buildSync({entryPoints:['src/index.js'],bundle:true,platform:'node',external:['@forge/*'],write:false}).outputFiles[0].text
 const mod={exports:{}}
 new Function('module','require',code)(mod,id=>mocks[id]||require(id))
 const {handler,compare}=mod.exports
 const call=(name='read',revision,report)=>handler[name]({context:{extension:{issue}},payload:{revision,report}})
 const tool=()=>compare({issueKey:issue.key,viewer:'a'})
 await call('capture',(await call()).revision)
 version++
 a.equal((await tool()).status,'confirm')
 const d=await call('confirm',(await call()).revision)
 a.equal(d.result.count,23)
 const github={repository:'example/returns',runId:'123',attempt:'2'}
 const report=require('../Example-report.json')
 for(const bad of [{repository:'evil/..'},{repository:'x/y?z'},{attempt:0},{runId:'1/2'},{url:'https://example.com'}])
   a.equal((await call('importReport',d.revision,{...report,github:{...github,...bad}})).status,'invalidReport')
 const saved=await call('importReport',d.revision,{...report,github})
 const result=await tool()
 a.equal(result.revision,d.revision)
 a.deepEqual(result.evidence,saved.evidence)
 a.equal(result.evidence.github.runUrl,'https://github.com/example/returns/actions/runs/123/attempts/2')
 a.deepEqual(result.evidence.github.commits,report.runs.map(r=>'https://github.com/example/returns/commit/'+r.commit))
 viewer='b'
 a.deepEqual(await tool(),{status:'capture'})
 allowed=false
 a.deepEqual(await tool(),{status:'unavailable'})
 a.equal((await call()).status,'unavailable')
 a.equal(calls,0)
})
