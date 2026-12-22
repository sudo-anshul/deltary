import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import witness from './src/witness.js'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
export function verify(repo, before, after, adapter, test) {
  const header = test.toString().match(/^\/\/ Deltary-v2 (-?\d+) (-?\d+) (returns|uploads|trial)$/m)
  if (!header) throw new Error('Export a new Deltary v2 test for all 367 inputs.')
  const [,oldLimit,newLimit,kind] = header
  const limits = [Number(oldLimit), Number(newLimit)]
  if (limits[0]===limits[1] || limits.some(n=>n < -1 || n>365)) throw new Error('Invalid Deltary limits.')
  const first=Math.min(...limits)+1
  const field=name=>test.toString().match(new RegExp('^// '+name+' (.+)$','m'))?.[1]
  const issueKey=field('Jira issue'),baseline=field('Baseline'),revision=field('Confirmed revision')
  const exact=witness.witnessTest({status:'compared',issueKey,revision,base:{revision:baseline,rule:{days:limits[0]}},
    rule:{days:limits[1],kind},result:{count:Math.abs(limits[0]-limits[1]),first:Math.min(...limits)+1,current:limits[1]>limits[0]}})
  if(!exact||!Buffer.from(test).equals(Buffer.from(exact)))throw Error('Use exact exported test bytes')
  if(typeof adapter!=='string'||adapter.length>200||!/^([a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.mjs$/.test(adapter))throw Error('Invalid adapter path')
  const git = (...args) => execFileSync('git', ['-C', repo, ...args])
  const revisions = [before, after].map(ref =>
    git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').toString().trim())
  if (revisions[0] === revisions[1]) throw new Error('Choose two distinct commits.')
  const runs = revisions.map(commit => {
    const cwd = mkdtempSync(join(tmpdir(), 'deltary-verify-'))
    try {
      const source = git('show', commit + ':' + adapter)
      const adapterSHA256=hash(source)
      writeFileSync(join(cwd, 'returns.mjs'), source)
      writeFileSync(join(cwd, 'deltary.test.mjs'), test)
      const run = spawnSync(process.execPath, ['deltary.test.mjs'], {
        cwd, env:{LANG:'C'},maxBuffer:65536,encoding: 'utf8', timeout: 5000
      })
      let outcome
      try { outcome = JSON.parse(run.stdout) } catch {}
      const bits=outcome?.bits
      const valid = typeof bits==='string' && bits.length===367 && /^[01]+$/.test(bits) &&
        outcome.day===first && outcome.actual===(bits[first]==='1') &&
        outcome.expected===(first<=limits[1])
      if(valid && !run.error && !run.signal){
        const mismatch=limits.map(limit=>[...bits].flatMap((b,i)=>(b==='1')===(i<=limit)?[]:[i]))
        const exitCode=mismatch[1].length ? 1 : 0
        if(run.status===exitCode && (!exitCode || /ERR_ASSERTION/.test(run.stderr))){
          return {commit,adapterSHA256,status:exitCode?'fail':'pass',exitCode,outcome,
            baselineErrors:mismatch[0].length,revisedErrors:mismatch[1].length,
            firstBaselineError:mismatch[0][0]??null,firstRevisedError:mismatch[1][0]??null}
        }
      }
      // Avoid exporting local stack traces, paths or arbitrary adapter output.
      const error=run.error?.code==='ETIMEDOUT'?'timeout':
        run.stderr?.includes('Expected a synchronous Boolean')?'non-boolean':
        run.error||run.signal||run.status!==0?'execution':'invalid-output'
      return {commit,adapterSHA256,status:'error',exitCode:run.status,error}
    } finally {
      rmSync(cwd, { recursive: true, force: true })
    }
  })
  const [oldRun, newRun] = runs
  const reproduced = oldRun.status==='fail' && oldRun.baselineErrors===0 &&
    newRun.status==='pass' && newRun.revisedErrors===0
  return {version:3,issueKey,baseline,revision,kind,inputs:367,adapter,testSHA256:createHash('sha256').update(test).digest('hex'),reproduced,runs}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [repo, before, after, adapter, testFile] = process.argv.slice(2)
    if (![repo, before, after, adapter, testFile].every(Boolean)) {
      throw new Error('Usage: node verify.mjs REPO BEFORE AFTER ADAPTER_PATH TEST_FILE')
    }
    const report = verify(repo, before, after, adapter, readFileSync(testFile))
    console.log(JSON.stringify(report, null, 2))
    process.exitCode = report.runs.some(r=>r.status==='error') ? 2 : report.reproduced ? 0 : 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
