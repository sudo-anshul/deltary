const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync,spawnSync}=require('node:child_process')
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'workflow-check-'))
try{
 execFileSync('git',['clone','-qb','main',path.resolve('integrations/Deltary-Demo.bundle'),root])
 const args=[path.resolve('integrations/compare.mjs'),'.','deltary.test.mjs']
 const opts={cwd:root,env:{PATH:process.env.PATH}}
 execFileSync(process.execPath,args,{...opts,stdio:'inherit'})
 for(const file of ['broken','fixed'])assert.deepEqual(fs.readFileSync(path.join(root,'results',file+'.json')),fs.readFileSync('results/'+file+'.json'))
 fs.appendFileSync(path.join(root,'deltary.test.mjs'),' ')
 const invalid=spawnSync(process.execPath,args,opts)
 assert.match(invalid.stderr.toString(),/exact exported/)
 console.log('Exact-byte rejection passed')
}finally{fs.rmSync(root,{recursive:true,force:true})}
