const link=(path,label)=>`<a class="text" href="#${path}">${label} <span aria-hidden="true">→</span></a>`
const docs=[
 ['Quickstart',`<h2>Find the first change</h2>
 <p>Open <a href="#demo">Return eligibility in the Playground</a>. The original rule accepts returns through day 30. The revised rule shortens the window to 7 days.</p>
 <table aria-label="Return eligibility by day"><thead><tr><th>Return date</th><th>Through day 30</th><th>Through day 7</th></tr></thead>
 <tbody>${[[7,'Accept','Accept'],[8,'Accept','Reject'],[31,'Reject','Reject']].map(([n,a,b])=>`<tr><th scope="row">Day ${n}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
 <p>Day 8 is the first day the rules disagree. Select <strong>View test</strong> to see how Deltary checks that a return on day 8 is rejected.</p>
 <div class="tryRule"><b>Try it yourself</b><p>Change the current limit to 12 and select <strong>Compare</strong>. The first rejection moves to day 13.</p>${link('demo','Open Playground')}</div>
 <h2>Review a Jira issue</h2><p>Once <a href="#downloads">Deltary is installed</a>, create a test issue. Use the following line as the entire description.</p>
 <pre>Returns: through day 30</pre>
 <ol><li>Save the issue. Open <strong>View app actions → Deltary</strong> and save the original rule as your baseline.</li><li>Change 30 to 7 in the description and save the issue again.</li><li>Refresh the panel and select <strong>Confirm &amp; compare</strong>. Check that day 8 is the first changed case.</li></ol>
 <h2>Compare successive edits</h2><p>Open <strong>Revision history</strong> in Jira or <strong>Revisions</strong> in the Playground. For a 30-day window shortened to 7 days and then extended to 14, the latest edit accepts seven more days. Compared with the original, 16 fewer days qualify.</p><p>To use 7 as the reference for future tests, promote it while it is the current confirmed rule. This makes earlier evidence historical. If only the Jira timestamp changes, reconfirm the wording before importing fresh evidence.</p><h2>Export the test</h2><p>Download the Node.js test from the panel. Keep the file unchanged so that a report can be matched to this revision. You’ll need two Git commits to verify the fix.</p>`],
 ['Verify a change',`<h2>Prepare both commits</h2><p>Use Node.js 22 and Git. Each commit needs a self-contained module at the same path. Export a synchronous function named <code>eligible</code> that returns a Boolean. Here’s the revised rule for returns.</p>
 <pre>export function eligible(day) {
  return day &lt;= 7
}</pre>
 <p>The earlier commit should contain the original implementation. For the quickstart, that version accepts returns through day 30.</p>
 <h2>Run the verifier</h2><p>Save <button data-file="verifier">verify.mjs</button> beside the exported test. Run this command from that directory, replacing REPO with the repository path and BEFORE and AFTER with distinct Git references. Adjust the module path relative to the repository root.</p>
 <pre>node verify.mjs REPO BEFORE AFTER returns.mjs deltary.test.mjs &gt; report.json</pre>
 <p>Only run trusted files. The verifier executes each module with your local permissions in a temporary directory. It copies the module and test alone, so relative imports of other project files will fail.</p>
 <h2>Read the result</h2><dl><dt>Exit 0</dt><dd>Both commits match their respective rules on every integer from 0 through 366. The old code fails the revised test and the new code passes it.</dd><dt>Exit 1</dt><dd>At least one commit disagrees with its rule, or a run failed. Inspect the mismatch counts or error. Even a passing revised test cannot compensate for a wrong baseline.</dd><dt>Exit 2</dt><dd>Setup failed. Check paths, commit references and file access.</dd></dl>
 <h2>Import the report</h2><p>Use the current verifier for a v3 report up to 16 KiB. Keep the exported test bytes unchanged. Single-case reports are historical only. Each successful run records 367 Boolean answers. The panel recalculates the counts before accepting a report. Inspect <code>report.json</code>, then choose <strong>Import JSON</strong> on the original issue. The hash ties the result to the exported test. Results are self-reported and cannot establish which machine or repository produced them.</p>`],
 ['Supported rules',`<p>Use one supported paragraph as the entire description. Extra text, lists, tables or exceptions trigger Needs review. Never remove a condition to get a test. Thresholds are whole numbers from 0 to 365. Deltary compares inputs from 0 through 366.</p><h2>Returns</h2><pre>Returns: through day 7\nReturns: before day 8</pre><p>These two forms are equivalent. Use one per issue.</p><h2>File size</h2><pre>Uploads: up to 10 MB</pre><p>10 MB qualifies. 11 MB exceeds the limit. The adapter receives whole megabytes.</p><h2>Trial duration</h2><pre>Free trial lasts 14 days</pre><p>Signup is day zero. Day 14 is the first expired day.</p><h2>AI suggestions</h2><p>For unsupported wording, the optional suggestion action sends description paragraphs to Forge LLMs and can use credits. Check the quote and number, then edit Jira yourself. Deltary compares confirmed rules deterministically.</p>`],
 ['Access & data',`<h2>Who can see a result?</h2><p>Each read checks your Jira access. The baseline belongs to your user account on this installation. Another person reviewing the same issue starts with their own baseline.</p><h2>What is stored?</h2><p>Forge storage holds the extracted rule, issue update time, revision fingerprints and any imported test summary. A new import becomes active. Earlier summaries stay in revision history as stale evidence. Stored records have no automatic expiry configured by the app.</p><h2>Local tools</h2><p>The verifier runs locally. The playground keeps sample state in memory until reload. Downloaded files remain on your device.</p>${link('mcp','Review MCP access')}`],
 ['Troubleshooting',`<details open><summary>Deltary is missing from Jira</summary><p>Check that the app is installed on the same Jira Cloud site. Open an issue and look under View app actions. Ask your site administrator to check Connected apps.</p></details><details><summary>The report does not match</summary><p>Refresh the issue, confirm its latest revision and export the test again. Run that exact file against both commits. A report from the playground belongs to its sample issue.</p></details><details><summary>Why did my comparison disappear?</summary><p>The revision includes the Jira update timestamp. An issue edit can require a new confirmation even if the policy itself is unchanged.</p></details><details><summary>Why does my baseline need review?</summary><p>Earlier versions saved a rule without validating the rest of the description. Keep the old issue for history and start a fresh test issue with a reviewed baseline.</p></details><details><summary>How do I reset a baseline?</summary><p>Open Revision history, select Use current rule as baseline and confirm. The original stays in history. Future test exports compare against the promoted rule. In the Playground, choose Reset issue to restore one sample. Reload to restore all five.</p></details>`]
]
const slugs=['start','verify','rules','access','help']
const leads=[
 'Compare two return policies and export a test for the first day they disagree. Start in the Playground without a Jira account.',
 'Check the same case against two commits and bring the result back to Jira.',
 'Write one rule per issue. The wording determines whether the limit itself qualifies.',
 'See who can read a comparison and where each part of the review lives.',
 'Find a missing panel, resolve a revision mismatch or start a fresh comparison.'
]
export function guide(slug){
 const i=Math.max(0,slugs.indexOf(slug))
 const [title,html]=docs[i]
 const row=j=>`<a href="#docs/${slugs[j]}" ${i===j?'aria-current="page"':''}>${docs[j][0]}</a>`
 return `<div class="manual">
 <aside aria-label="Documentation"><button aria-expanded="false" aria-controls="chapters">Documentation <span>⌄</span></button><div id="chapters">
 <b>Documentation</b>
 <div>Get started</div>${row(0)}${row(1)}
 <div>Reference</div>${row(2)}${row(3)}${row(4)}
 <div>Setup</div>${link('downloads','Installation')}${link('mcp','MCP setup')}</div></aside>
 <article><div class="folio">Deltary for Jira　 /　 ${i<2?'Get started':'Reference'}</div>
 <h1 tabindex="-1">${title}</h1><p class="docLead">${leads[i]}</p>${html}
 <div class="pager">${i?link('docs/'+slugs[i-1],'Previous · '+docs[i-1][0]):''}${i<4?link('docs/'+slugs[i+1],'Next · '+docs[i+1][0]):link('demo','Open Playground')}</div></article>
 <div class="outlineDocs"><b>On this page</b></div></div>`
}
export function mountDocs(){
 const root=document.querySelector('.manual')
 const toggle=root.querySelector('aside button')
 toggle.onclick=()=>toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')==='false')
 document.title=root.querySelector('h1').textContent+' · Deltary Docs'
 if(document.activeElement!==document.body) document.querySelector('main').focus({preventScroll:true})
 const sections=[...root.querySelectorAll('h2,summary')]
 const buttons=sections.map(section=>{
   const b=document.createElement('button')
   b.textContent=section.textContent
   b.onclick=()=>{
     if(section.matches('summary'))section.parentNode.open=true
     section.tabIndex=-1
     section.focus({preventScroll:true})
     section.scrollIntoView({block:'start'})
   }
   root.querySelector('.outlineDocs').append(b)
   return b
 })
 function track(){
   let index=Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=130))
   if(innerHeight+scrollY>=document.documentElement.scrollHeight-2&&scrollY>0)index=sections.length-1
   buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','location'):b.removeAttribute('aria-current'))
 }
 track()
 window.addEventListener('scroll',track,{passive:true})
 root.querySelectorAll('pre').forEach(pre=>{
   const bar=document.createElement('div'),copy=document.createElement('button')
   bar.className='snippet'
   bar.textContent=pre.textContent.startsWith('node ')?'Terminal':pre.textContent.startsWith('export ')?'returns.mjs':'Issue description'
   copy.textContent='Copy'
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(pre.textContent);copy.textContent='Copied'}
     catch{const r=document.createRange();r.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(r);copy.textContent='Selected · copy manually'}
     setTimeout(()=>copy.textContent='Copy',2200)
   }
   bar.append(copy)
   pre.before(bar)
 })
 return ()=>window.removeEventListener('scroll',track)
}
