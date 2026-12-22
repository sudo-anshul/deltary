function witnessTest(comparison) {
  if (comparison.status !== 'compared' || !comparison.result?.count) return null
  const {first, current} = comparison.result
  const {issueKey, revision} = comparison
  const baseline = comparison.base?.revision
  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey) ||
      ![baseline, revision].every(value => /^[a-f0-9]{64}$/.test(value)) ||
      !Number.isInteger(first) || first < 0 || first > 366 ||
      typeof current !== 'boolean') return null
  const kind=comparison.rule?.kind||'returns'
  const end = rule => rule.days - Number(rule.op==='before')
  const oldEnd=end(comparison.base.rule), newEnd=end(comparison.rule)
  if(![oldEnd,newEnd].every(n=>Number.isInteger(n)&&n>=-1&&n<=365) ||
     first!==Math.min(oldEnd,newEnd)+1 || oldEnd===newEnd || current!==(newEnd>oldEnd))return null
  return `import { eligible } from './returns.mjs'
import assert from 'node:assert/strict'

// Jira issue ${issueKey}
// Baseline ${baseline}
// Confirmed revision ${revision}
// Deltary-v2 ${oldEnd} ${newEnd} ${kind}
// Inclusive last accepted inputs above. -1 means none.
// First change: eligible(${first}) should return ${current} under the revised rule.
const answers = Array.from({length:367}, (_, input) => {
  const answer = eligible(input)
  if (typeof answer !== 'boolean') throw new TypeError('Expected a synchronous Boolean at input ' + input)
  return answer
})
const actual = answers[${first}]
const mismatches = answers.flatMap((value,i) => value === (i <= ${newEnd}) ? [] : [i])
console.log(JSON.stringify({ day: ${first}, expected: ${current}, actual, bits: answers.map(Number).join('') }))
assert.equal(mismatches.length, 0, 'Revised ${kind} rule: ' + mismatches.length + ' mismatches. First input: ' + mismatches[0])
`
}

module.exports = {witnessTest}
