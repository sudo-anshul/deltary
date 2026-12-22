const {buildSync}=require('esbuild')
const fs=require('node:fs')
const system=require('./design/system.cjs')
const logo='data:image/svg+xml;base64,'+fs.readFileSync('static/panel/icon.svg').toString('base64')
fs.writeFileSync('static/panel/system.css',system.css+'\nmain header:before{background:url("'+logo+'") center/contain no-repeat;border-radius:0}')
const family='node_modules/@fontsource/ibm-plex-sans/'
fs.copyFileSync(family+'files/ibm-plex-sans-latin-400-normal.woff2','static/panel/plex.woff2')
fs.copyFileSync(family+'LICENSE','static/panel/OFL.txt')
const opts={bundle:true,minify:true,legalComments:'inline'}
buildSync({...opts,entryPoints:['ui/main.js'],outfile:'static/panel/app.js'})
buildSync({...opts,entryPoints:['src/index.js'],platform:'node',packages:'external',write:false})
const demo=buildSync({...opts,entryPoints:['ui/demo.js'],write:false}).outputFiles[0].text
fs.writeFileSync('Preview.html',fs.readFileSync('static/panel/index.html','utf8')
.replace('<link rel="stylesheet" href="style.css">','<style>'+fs.readFileSync('static/panel/style.css','utf8').replace('plex.woff2','data:font/woff2;base64,'+fs.readFileSync('static/panel/plex.woff2').toString('base64'))+'</style>')
.replace('<link rel="stylesheet" href="system.css">',()=>'<style>'+system.css+'</style>')
.replace('<main','<aside><small>Jira simulator · Offline</small><form><input aria-label="Simulated Jira rule" value="Returns: through day 30"><button>Save edit</button><button type="reset" class="secondary">Reset</button></form>Save the baseline, then change 30 to 7 and save the edit. Reset clears this simulator’s edits, baseline and imported history only.</aside><main')
.replace('<script src="app.js"></script>',()=>'<script>'+demo+'</script>'))
