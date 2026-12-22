const fs = require('node:fs')
const read = file => fs.readFileSync(file,'utf8')
const mark=read('static/panel/icon.svg').trim()
const css=read('design/system.css').replace('DELTA_MARK', 'data:image/svg+xml,'+encodeURIComponent(mark))
const tokens=Object.fromEntries([...css.split('@media')[0].matchAll(/--d-([\w-]+):([^;]+);/g)].filter(m=>m[1]!=='mark').map(m=>[m[1],m[2]]))
module.exports={css,tokens,mark}
