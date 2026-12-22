const fs = require('node:fs')
const {css,tokens:t,mark}=require('./system.cjs')
const site=fs.readFileSync('Deltary-Site.html','utf8')
const faces=site.match(/<style id="faces">([^<]+)<\/style>/)[1]
const links=['Identity','Colour','Type','Layout','Components','Motion','Standards']
const anchor=x=>x.toLowerCase()
const section=(name,copy)=>`<section id="${anchor(name)}"><div class="heading"><code>0${links.indexOf(name)+1}</code><h2>${name}</h2><p>${copy}</p></div>`
const swatch=n=>`<button class="chip" data-token="${n}" title="Copy --d-${n}"><i style="background:var(--d-${n})"></i><b>${n}</b><code>${t[n]}</code></button>`
const type=(role,copy)=>`<div class="type"><code>${role}<br>${t[role]}</code><div style="font-size:var(--d-${role})">${copy}</div></div>`
const html=`<!doctype html><html lang="en" data-ds="guide"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deltary Design System v1.0</title><style>${faces}${css}${fs.readFileSync('design/reference.css','utf8')}</style></head>
<body><a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="#main"><i></i>Deltary</a><nav>${links.map(l=>`<a href="#${anchor(l)}">${l}</a>`).join('')}</nav><code>v1.0</code></header>
<main id="main"><div class="cover"><div><code>DELTARY　 /　 PRODUCT DESIGN</code><h1>Design system</h1><p>One visual language for the website, playground and Jira panel.</p></div>
<div class="plot"><svg viewBox="0 0 48 36" aria-label="Deltary mark on its construction grid" role="img">${Array.from({length:25},(_,i)=>`<path d="M${i*2} 0v36 M0 ${i*2}h48" stroke="#ffffff20" stroke-width=".05"/>`).join('')}<path d="M8 31h32L24 4Z" stroke="#d6e56a" opacity=".6" fill="none" stroke-width=".09" stroke-dasharray=".5 .4"/><g transform="translate(8 2)">${mark.replace(/<\/?svg[^>]*>/g,'').replace('#22292b','#ffffff')}</g></svg></div></div>
${section('Identity','The delta represents a change between two rules. Keep its inner cut visible and preserve the original proportions.')}
<div class="pair"><div class="sample"><span class="brand"><i></i>Deltary</span></div><div class="sample inverse"><span class="brand"><i></i>Deltary</span></div></div>
<p>Use the full wordmark at entry points. Reserve the mark alone for the app icon and compact spaces. Allow half a mark of clear space on every side. Use 20 px or larger for interface marks and 16 px for a favicon.</p>
</section>
${section('Colour','Graphite carries actions. Lime marks a change on dark surfaces. Keep status words visible so colour never has to carry the meaning alone.')}
<div class="row"><h3>Interface colours</h3><span id="notice" role="status">Select a swatch to copy its CSS variable.</span></div>
<div class="swatches">${['graphite','lime','ink','copy','muted','control','rule','wash','paper','tint','hover','pressed','pass','fail','warning'].map(swatch).join('')}</div>
<p>Use ink on white for reading and graphite on lime for highlights. Use the control colour for essential input edges. Reserve the pale rule for decorative dividers. The compact Jira panel follows the device colour scheme.</p></section>
${section('Type','IBM Plex Sans for language and IBM Plex Mono for exact values, commands and identifiers. Type sizes adapt to the viewport.')}
${[['display','Deltary'],['title','Review a change'],['heading','Return eligibility'],['lead','Day 8 is the first change.'],['body','Customers can return an order through day 7.'],['ui','Save baseline'],['label','STORE-17　 /　 DAY 08'],['caption','30 days → 7 days']].map(p=>type(...p)).join('')}
<p>Use weight 300 for large titles, 400 for reading and 500 or 600 for emphasis. Set body copy at 1.5 line height. Aim for 52 characters per line in explanatory text. Keep compact Jira text at 14 px and controls at 13 px or larger.</p></section>
${section('Layout','Use a four-pixel spacing scale. Content can span the full grid. Text and interface groups keep their own readable widths.')}
<div class="row"><h3>Responsive grid</h3><code id="dimensions"></code></div>
<div class="grid">${'<i></i>'.repeat(12)}</div>
<p>Use 12 columns above 960 px, eight from 721 to 960 px and four at 720 px or below. The public header stays 54 px tall. Local breakpoints adapt dense workspaces and the compact panel to available space.</p>
<div class="spacing">${Object.keys(t).filter(n=>/^s\d+$/.test(n)).map(n=>`<div><code>--d-${n}</code><i style="width:var(--d-${n})"></i><code>${t[n]}</code></div>`).join('')}</div>
<p>Use 4–8 px within a label, 12–16 px between controls, 20–32 px between related groups and 48–128 px between larger sections.</p></section>
${section('Components','Try the controls with a pointer or the Tab key. All examples use local sample data.')}
<div class="spec"><div><h3>Actions</h3><p>One primary action per task. Use verbs that describe the result. Disabled actions need a visible reason.</p></div>
<form id="sample"><label for="day">Last eligible day</label><input class="ds-input" aria-describedby="help" id="day" inputmode="numeric" value="7"><span id="help" role="status">Enter a whole number from 0 to 365.</span><div class="buttons"><button class="ds-button">Compare →</button><button type="reset" class="ds-outline">Reset</button><button type="button" class="ds-button" disabled>Import</button></div><p>Import requires an exported test.</p></form></div>
<div class="spec"><div><h3>Comparison</h3><p>Label both rules and the exact input. A changed outcome describes a policy difference. Only a test run can establish a regression.</p></div><div><label for="probe">Return on day <output id="n">8</output></label><input type="range" min="0" max="366" value="8" id="probe"><table><thead><tr><th>Rule</th><th>Through</th><th>Outcome</th></tr></thead><tbody id="result"></tbody></table><p id="summary" aria-live="polite"></p></div></div>
<div class="spec"><div><h3>Disclosure &amp; feedback</h3><p>Keep the main decision visible. Put details and recovery steps close to the affected action.</p></div><div><details><summary>What changed?</summary><p id="explain"></p></details><details><summary>Report unavailable</summary><p>A change to the rule made this report stale. Confirm the current rule and export a fresh test.</p></details><details><summary>Checking a report</summary><p>Use a short progress label and disable duplicate submissions. Announce completion through a status region.</p></details></div></div>
<div class="spec"><div><h3>Icons</h3><p>Use 16 px for inline actions, 20 px for tools and 24 px for navigation. Pair unfamiliar actions with labels and give icon-only buttons accessible names.</p></div><div class="icons">${['M4 12h16m-6-6 6 6-6 6','M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5','M5 12l5 5L20 7','M6 6l12 12M18 6 6 18'].map((d,i)=>`<span><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" aria-hidden="true"><path d="${d}"/></svg>${['Next','Save','Pass','Close'][i]}</span>`).join('')}</div></div></section>
${section('Motion','Use movement to show a change of state. Keep text stable and allow users to pause ambient motion.')}
<div class="spec"><div><h3>Boundary reveal</h3><p>140 ms for hover, 220 ms for state changes and 360 ms for a single reveal. The reduced-motion preference shows the final state immediately.</p></div><div><div id="bar"><i></i></div><div class="buttons"><button class="ds-outline" id="replay">Replay</button><label><input type="checkbox" id="reduce"> Reduce motion</label></div></div></div></section>
${section('Standards','Before shipping a visual change, check the same interaction in the website, embedded sample workspace and compact panel.')}
<ol><li>Maintain at least 4.5∶1 text contrast for normal copy and 3∶1 for meaningful interface boundaries.</li><li>Use 44 px touch targets. Compact desktop controls can use 36 px. Check focus visibility and return focus to the trigger after closing a dialog.</li><li>Test at 320, 390, 768, 1024 and 1440 px, at 200% zoom, and with reduced motion. Allow long commands to wrap.</li><li>Keep real Jira data separate from examples. Label imported results and explain blocked installation actions.</li></ol>
<details><summary>Implementation tokens</summary><pre>${JSON.stringify(t,null,2)}</pre></details></section>
</main><footer>Deltary Design System　 /　 v1.0 <a href="#main">Back to top ↑</a></footer>
<script>${fs.readFileSync('design/reference.js','utf8')}</script><!--${site.split('<!--').at(-1)}`
fs.writeFileSync('Deltary-Design-System.html',html)
fs.writeFileSync('design/tokens.json',JSON.stringify(t,null,2)+'\n')
