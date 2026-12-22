const system=require('../design/system.cjs')
const fs=require('node:fs')
const {buildSync}=require('esbuild')
const {zipSync}=require('fflate')
const read=path=>fs.readFileSync(path,'utf8')
const encode=bytes=>Buffer.from(bytes).toString('base64')
const fonts=[300,400,500,600].map(w=>['sans',w]).concat([['mono',400]])
const faces=fonts.map(([kind,w])=>{
 const font='ibm-plex-'+kind
 const path='node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+w+'-normal.woff2'
 return `@font-face{font-family:${kind==='sans'?'PlexSans':'PlexMono'};font-weight:${w};src:url(data:font/woff2;base64,${encode(fs.readFileSync(path))}) format("woff2")}`
}).join('')
const licenses=['sans','mono'].map(x=>read('node_modules/@fontsource/ibm-plex-'+x+'/LICENSE')).join('\n')
const js=(entry,define={})=>buildSync({entryPoints:[entry],bundle:true,write:false,minify:true,legalComments:'inline',define}).outputFiles[0].text
const manifest=read('manifest.yml')
const appId=manifest.match(/ecosystem::app\/([\da-f-]+)/)[1]
const kit={}
for(const file of ['design/rovo.yml','design/system.css','design/system.cjs','package.json','package-lock.json','build.cjs','verify.mjs','replay.mjs','Example-report.json','Example-mismatch.json','manifest.yml',...['ui','src','tests','static/panel'].flatMap(dir=>fs.readdirSync(dir).filter(f=>!f.startsWith('.')&&!['app.js','OFL.txt','plex.woff2'].includes(f)).map(f=>dir+'/'+f))]){
 kit['Deltary/'+file]=Buffer.from(file==='manifest.yml'?manifest.replace(appId,'00000000-0000-4000-8000-000000000000'):read(file))
}
kit['Deltary/package.json']=Buffer.from(JSON.stringify({...JSON.parse(read('package.json')),scripts:{build:'node build.cjs',test:'node --test tests/*.test.js'}},null,2))
kit['Deltary/START.md']=Buffer.from(read('web/START.md'))
const trial=js('studio/app.js')
const demo=`<!doctype html><html lang="en" data-ds="studio"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><style>${faces}${read('studio/theme.css').replaceAll('Inter,','PlexSans,').replaceAll('Plex,','PlexMono,')}${read('web/demo.css')}${system.css}</style><div id="app"></div><dialog></dialog><script>${trial}</script></html>`
const resources={demo,kit:encode(zipSync(kit)),verifier:encode(buildSync({entryPoints:['verify.mjs'],platform:'node',format:'esm',bundle:true,write:false}).outputFiles[0].contents),appId,share:process.env.DELTARY_INSTALL_URL||process.env.HANDOFF_INSTALL_URL||''}
if(resources.share){
 const root='https://developer.atlassian.com/console/install/'+appId+'?signature='
 if(!resources.share.startsWith(root)||! /^(?:[A-Za-z0-9]|%2B|%2F|%3D)+&product=jira$/.test(resources.share.slice(root.length)))throw Error('Check the signed Jira sharing URL')
}
const code=js('web/site.js',{RESOURCES:JSON.stringify(resources)})
fs.writeFileSync('Deltary-Site.html',`<!doctype html><html lang="en" data-ds="web"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Deltary for Jira</title><style id="faces">${faces}</style><style>${read('web/site.css')}${read('web/home.css')}${read('web/tour.css')}${read('web/docs.css')}${read('web/setup.css')}${system.css}</style></head><body><a class="skip" href="#content">Skip to content</a><header></header><main id="content" tabindex="-1"></main><footer></footer><script>${code.replace(/<\/script/gi,'<\\/script')}</script><!--${licenses.replaceAll('--','–')}--></body></html>`)
