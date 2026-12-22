const {JSDOM}=require('jsdom')
const assert=require('node:assert/strict')
let blob,filename
const dom=new JSDOM(require('fs').readFileSync('Deltary.html','utf8'),{
  runScripts:'dangerously',beforeParse(w){
    w.matchMedia=()=>({matches:false,addEventListener(){}})
    w.TextEncoder=TextEncoder
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    w.HTMLDialogElement.prototype.close=function(){this.open=false}
    w.Blob=Blob
    w.URL.createObjectURL=b=>{blob=b;return 'blob:test'}
    w.URL.revokeObjectURL=()=>{}
    w.HTMLAnchorElement.prototype.click=function(){filename=this.download}
  }
})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const $=q=>dom.window.document.querySelector(q)
const click=async id=>{$('[data-action="'+id+'"]').click();await tick()}
const edit=async n=>{$('#limit').value=n;$('#editor').requestSubmit();await tick()}
const check=n=>assert.match($('#chosen').textContent,new RegExp('\\b'+n+'\\b'))
async function run(){
  await tick()
  check(8)
  $('#limit').value='12'
  await click('menu')
  await click('menu')
  assert.equal($('#limit').value,'12')
  assert.equal(dom.window.document.activeElement,$('aside .active'))
  $('#limit').value='7'
  await click('back')
  check(7)
  await click('test')
  const code=$('dialog pre').textContent
  assert.match(code,/eligible\(8\)/)
  await click('close')
  await click('download')
  assert.equal(filename,'deltary.test.mjs')
  assert.equal(await blob.text(),code)
  await click('Verification')
  await click('mutant')
  assert.match($('.proofGrid').textContent,/361\/367 match the revised rule/)
  assert.match($('.proofGrid').textContent,/day 2/)
  await click('sample')
  assert.match($('.proofGrid').textContent,/367\/367 match the revised rule/)
  assert.match($('article').textContent,/FAIL.*PASS/s)
  await click('Review')
  await edit(12)
  check(13)
  await click('Verification')
  assert.doesNotMatch($('article').textContent,/Imported report|Load correct fix/)
  await click('issue1')
  check(11)
  await click('issue2')
  check(7)
  await click('reset')
  await click('issue0')
  check(13)
  await edit(30)
  assert.equal($('.testPreview button'),null)
  await edit(35)
  check(31)
  await click('reset')
  check(8)
  await click('issue3')
  assert.match($('.lead').textContent,/No behavior change/)
  assert.equal($('.testPreview button'),null)
  await edit(7)
  check(7)
  await click('reset')
  assert.match($('.lead').textContent,/No behavior change/)
  await click('issue4')
  assert.match($('.reviewBlock').textContent,/Needs review/)
  assert.equal($('article [data-action=download],article [data-action=test],article [data-action=Verification]'),null)
  await click('reset')
  assert.ok($('.reviewBlock'))
  await click('issue0')
  check(8)
  await click('Verification')
  await click('sample')
  await click('Revisions')
  $('.revisionLog details button').click()
  await tick()
  assert.match($('.lead').textContent,/Baseline promoted/)
  assert.equal($('.testPreview button'),null)
  await edit(14)
  check(8)
  await click('Revisions')
  assert.match($('.revisionLog').textContent,/Imported report · Historical/)
  assert.match($('.revisionContext').textContent,/16 fewer accepted/)
  assert.match($('.revisionContext').textContent,/7 more accepted/)
  console.log('Playground checks passed')
}
run().finally(()=>dom.window.close())
