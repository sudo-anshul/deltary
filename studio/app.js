import {timeline} from '../ui/timeline'
import {proof,links} from '../ui/proof'
import {
  createIcons,
  PanelLeft,
  BookOpen,
  ArrowUpRight,
  FileCheck2,
  ChevronRight,
  Download,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Check,
  X,
  Play,
  Braces,
  Upload,
} from "lucide";
import { service } from "../src/service";
import { witnessTest } from "../src/witness";
import mutant from "../Example-mismatch.json";
import sample from "../Example-report.json";
const icons = {
  PanelLeft,
  BookOpen,
  ArrowUpRight,
  FileCheck2,
  ChevronRight,
  Download,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Check,
  X,
  Play,
  Braces,
  Upload,
};
const $ = (q) => document.querySelector(q);
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const btn = (action, title, symbol, style = "") =>
  `<button class="${style}" data-action="${action}">${symbol ? icon(symbol) : ""}${title}</button>`;
const items = [
  ["STORE-17", "Return eligibility", "Returns: through day ", "", "Day", 30, 7],
  ["FILES-8", "Upload limit", "Uploads: up to ", " MB", "MB", 20, 10],
  ["PLAN-21", "Free trial", "Free trial lasts ", " days", "Day", 14, 7],
  ["STORE-18", "Equivalent wording", "Returns: before day ", "", "Day", 7, 8],
  ["STORE-19", "Policy exception", "Returns: through day ", "", "Day", 30, 7],
].map(([key, title, prefix, suffix, unit, base, value], index) => ({
  key,
  title,
  prefix,
  suffix,
  unit,
  base,
  value,
  index,
  original: value,
  version: -1,

}));
let item = items[0],
  tab = "Review",
  day,
  collapsed = false;
const narrow = matchMedia("(max-width:760px)");
narrow.addEventListener("change", (e) => {
  collapsed = e.matches;
  render();
});
const db = new Map();
const review = service({
  store: {
    get: (key) => db.get(key),
    set: (key, value, options) => {
      if (options?.keyPolicy === "FAIL_IF_EXISTS" && db.has(key)) throw Error();
      db.set(key, value);
    },
  },
  read: async (key) => {
    const entry = items.find((i) => i.key === key);
    return {
      viewer: "demo"+(entry.generation||0),
      issue: {
        id: String(17 + entry.index),
        key,
        fields: {
          updated: String(entry.version),
          description: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: (entry.index===3&&!entry.version?"Returns: through day ":entry.prefix) + entry.value + entry.suffix,
                  },
                ],
              },
              ...(entry.index===4 && entry.version>0 ? [{type:'paragraph',content:[{type:'text',text:'Premium customers have 30 days.'}]}]:[])
            ],
          },
        },
      },
    };
  },
});
async function save(entry, value) {
  entry.version++;
  entry.value = value;
  const pending = await review("read", entry.key);
  if(pending.status==='needsReview'){
    entry.data=pending
    return
  }
  entry.data = await review(
    entry.version ? "confirm" : "capture",
    entry.key,
    pending.revision, {sequence:pending.sequence},
  );

}
const format = (n) => (item.unit === "MB" ? n + " MB" : "Day " + n);
const allowed = (rule,n) => rule.op==='before'?n<rule.days:n<=rule.days;
const verdict = (v) => (v ? "Accept" : "Reject");
const outcome = (v) =>
  `<span class="outcome ${v ? "yes" : "no"}">${icon(v ? "check" : "x")}${verdict(v)}</span>`;
function chart() {
  const {
    value,
    data: { base: {rule:{days:base}} },
  } = item;
  const max = Math.min(366,Math.max(12, base + 5, value + 5));
  const lane = (name, n, rule) =>
    `<div class="lane"><div>${name}<b>${rule.op==="before" ? "Before day " + n : format(n)}</b></div><div class="track"><div class="fill" style="width:${(100 * (n + (rule.op==="before" ? 0 : 1))) / (max + 1)}%"></div></div></div>`;
  const tickStep = Math.ceil(max / 7);
  const ticks = Array.from({ length: 8 }, (_, i) => i * tickStep).filter(
    (i) => i <= max,
  );
  return `<div class="plot">
 <div class="legend"><b>Eligibility by ${item.unit === "MB" ? "file size" : "day"}</b><span>Accepted</span><span>Rejected</span></div>
 <div class="ruler">${lane("Baseline", base,item.data.base.rule)}${lane("Current", value,item.data.rule)}
 <div class="scale">${ticks.map((t) => `<em style="left:${((t + 0.5) * 100) / (max + 1)}%">${t}</em>`).join("")}</div>
 <div class="needle"><strong></strong></div>
 <input type="range" min="0" max="${max}" value="${day}" aria-label="Inspect policy input"></div>
 <div class="inspector"><div>${btn("back", "<span>Previous</span>", "arrow-left", "square")}<b id="chosen"></b>${btn("next", "<span>Next</span>", "arrow-right", "square")}</div><output></output></div></div>`;
}
function inspect(n) {
  const input = $(".ruler input");
  day = Math.max(0, Math.min(+input.max, n));
  input.value = day;
  $(".needle").style.left = ((day + 0.5) * 100) / (+input.max + 1) + "%";
  $(".needle strong").textContent = day;
  $("#chosen").textContent = format(day);
  const a = allowed(item.data.base.rule, day),
    b = allowed(item.data.rule, day);
  $("output").innerHTML = outcome(a) + icon("arrow-right") + outcome(b);
  input.setAttribute(
    "aria-valuetext",
    format(day) + " " + verdict(a) + " to " + verdict(b),
  );
  $("[data-action=back]").disabled = day === 0;
  $("[data-action=next]").disabled = day === +input.max;
  document
    .querySelectorAll("[data-day]")
    .forEach((row) =>
      row.classList.toggle("selected", +row.dataset.day === day),
    );
  createIcons({ icons, root: $("output") });
}
function compare() {
 const r=item.data.result||{count:0}
 const points=r.count?[...new Set([r.first-1,r.first,r.last,r.last+1].filter(n=>n>=0&&n<=366))]:[]
 const heading=item.data.status==='waiting'?'Baseline promoted':r.count?format(r.first)+' is the first change':'No behavior change'
 const units=item.unit==='MB'?'file sizes':'days'
 const summary=item.data.status==='waiting'?'Edit the current rule to compare against your new baseline.':r.count?(r.count===1?'One input changes.':r.count+' '+units+' change, from '+format(r.first)+' to '+format(r.last)+'.'):'All 367 whole inputs produce the same result.'
 return `<form id="editor">
 <div><small>Baseline</small><div class="baseRule">${item.data.base.rule.quote}</div></div>
 <div><label for="limit">Current rule</label><div class="editRule">${item.prefix}<input required id="limit" aria-label="Current limit" type="number" min="0" max="365" step="1" value="${item.value}">${item.suffix}</div></div>
 <button class="primary">Compare ${icon('arrow-right')}</button></form>
 <div class="lead" role="status"><h2>${heading}</h2><p>${summary}</p></div>
 ${item.data.history.some(h=>h.evidence)&&!item.data.evidence?'<p class="staleNote">Earlier evidence is stale. Open Revisions to inspect it.</p>':''}
 <div class="work">${chart()}
 <div class="testPreview"><small>${icon('braces')} Regression test · First case</small>
 ${r.count?`<div><code>const actual = eligible(<b>${r.first}</b>)<br>assert.equal(actual, <b>${r.current}</b>)</code>
 <p>${item.data.evidence?'Report imported for this revision.':'First change at '+format(r.first)+'. Export checks all 367 inputs.'}</p></div>
 <div class="tools">${btn('test','View test','file-check-2')}${btn('download','Download','download')}</div>`:'<p>Change the current limit to generate a full-range test.</p>'}</div></div>
 ${r.count?`<div class="section"><h3>Boundary cases</h3>${btn('Verification','Verify a fix','arrow-right')}</div>
 <table><thead><tr><th>Input</th><th>Baseline</th><th>Current</th><th>Effect</th></tr></thead><tbody>${points.map(n=>{
 const a=allowed(item.data.base.rule,n),b=allowed(item.data.rule,n)
 return `<tr data-day="${n}"><td>${btn('pick',format(n))}</td><td>${outcome(a)}</td><td>${outcome(b)}</td><td>${a===b?'Same':'Changed'}</td></tr>`
 }).join('')}</tbody></table>`:''}`
}
function verification() {
  if(item.data.status==='waiting')return '<h2>Baseline promoted</h2><p>Previous reports remain in Revisions. Compare a new rule to generate a test.</p>'
  if(!item.data.result.count)return "<h2>No behavior change</h2><p>All 367 supported inputs agree. No test or report is needed.</p>";
  const evidence = item.data.evidence;
  const summary=evidence&&proof(evidence,item.data.rule.kind)
  const recorded=evidence && [sample,mutant].find(record=>record.runs.every((r,i)=>r.commit===evidence.runs[i].commit))
  return `<h2>Verification</h2><p>${evidence ? "Current · User-imported · Self-reported results for this exact test." : "Compare the old commit with the active baseline and the new commit with the revision. Each run checks 367 inputs."}</p>
 ${item.index===0&&item.version===1?`<p>Recorded Git examples use synthetic commits. Earlier reports stay in Revisions.</p>`:''}
 ${recorded===mutant?`<p role="note">The broken fix rejects day 8 correctly, but also rejects days 2–7. A single check would miss all six errors.</p>`:''}
 ${summary?`<h3>${summary.heading}</h3><div class="proofGrid">${summary.rows.map(row=>`<div><small>${row.label}</small><b>${row.score}</b><p>${row.detail}</p></div>`).join('')}</div>`:''}
 ${item.data.result.count ? `<div class="tools">${btn("test", "View test", "braces")}${btn("upload", "Import JSON", "upload")}<input hidden type=file accept=".json">${item.index === 0 && item.version === 1 ? btn("sample", "Load correct fix", "play", "primary")+btn("mutant", "Load broken fix", "play") : ""}</div><p role=status></p><h3>Run locally</h3><p>Download the test and use the Deltary v3 verifier with a trusted repository. The adapter must export eligible(number).</p><pre>node verify.mjs REPO BEFORE AFTER returns.mjs deltary.test.mjs &gt; report.json</pre>` : "No regression test needed."}`;
}
function render() {
  const { key, title } = item;
  $("#app").innerHTML =
    `<div class="shell ${collapsed ? "compact" : ""}"><aside id="issues" aria-label="Sample issues">
 <div class="brand"><i></i>Deltary</div>
 <small>Sample issues</small>
 ${items.map((i) => btn("issue" + i.index, `<div><code>${i.key}</code>${i.title}</div>`, null, i === item ? "active" : "")).join("")}
 <div class="bottom">${btn("start", "Quickstart", "play")}${btn("docs", "Documentation", "book-open")}<a href="https://start.atlassian.com" target="_blank" rel="noopener">Open Jira ${icon("arrow-up-right")}</a></div></aside>
 <main><header>${btn("menu", "<span>Toggle navigation</span>", "panel-left", "square")} Playground ${icon("chevron-right")} <code>${key}</code><span>Local sample</span>${btn("reset","Reset issue","rotate-ccw")}</header>
 <article><h1>${title}</h1>${item.data.status==='needsReview'?`<div class="reviewBlock" role="status"><small>Jira description</small><p>Returns: through day 7</p><p>Premium customers have 30 days.</p><h2>Needs review</h2><p>The second paragraph changes who qualifies. This comparison supports one standalone rule. Keep both conditions intact and review the issue manually.</p><p>Comparison, test export and report import are unavailable.</p>${btn('issue3','Try equivalent wording','arrow-right','primary')}</div>`:`<nav>${["Review", "Revisions", "Verification"].map((n) => btn(n, n + (n === "Revisions" ? " <code>" + (item.data.sequence+1) + "</code>" : ""), null, tab === n ? "current" : "")).join("")}</nav>
 ${tab === "Review" ? compare() : tab === "Verification" ? verification() : '<h2>Revision history</h2><p>Sample edits last until reset or reload.</p><div id="events"></div>'}
 `}</article></main></div>`;
  const menu=$('[data-action=menu]')
  menu.setAttribute('aria-expanded',String(!collapsed))
  menu.setAttribute('aria-controls','issues')
  $('article').inert=!collapsed && matchMedia('(max-width:760px)').matches
  const grid=$('.proofGrid')
  if(grid)links(grid.parentElement,item.data.evidence)
  createIcons({ icons });
  document.querySelectorAll('.square').forEach(b=>b.setAttribute('aria-label',b.textContent.trim()))
  document.querySelectorAll('.current,aside .active').forEach(b=>b.setAttribute('aria-current','true'))
  if(item.data.status==="needsReview")return;
  if(tab==='Revisions'){
    const target=item,data=target.data
    timeline($('#events'),data,params=>review('history',key,data.revision,params),async params=>{
      const result=await review('promote',key,data.revision,params)
      if(result.status!=='waiting')throw Error()
      if(target!==item||item.data!==data)return
      item.data=result
      day=null
      tab='Review'
      render()
      $('#limit').focus()
    })
  }
  if (tab === "Review") {
    $("#editor").onsubmit=async e=>{
      e.preventDefault()
      const value=$("#limit").valueAsNumber
      if(!Number.isInteger(value)||value<0||value>365)return
      if(item.value!==value)await save(item,value)
      day=null
      render()
      $("#limit").focus({preventScroll:true})
    }
    $(".ruler input").oninput = (e) => inspect(+e.target.value);
    inspect(day ?? item.data.result?.first ?? item.value);
  }
  if ($("input[type=file]"))
    $("input[type=file]").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > 16384) throw Error();
        const report = JSON.parse(await file.text());
        if (e.target.isConnected) await load(report);
      } catch {
        if (e.target.isConnected)
          $("[role=status]").textContent =
            "Choose a valid JSON report under 16 KB.";
      }
    };
}
async function load(report) {
  const target = item;
  const response = await review(
    "importReport",
    item.key,
    item.data.revision,
    report,
  );
  if (response.status === "compared") {
    if(target!==item||target.data.revision!==response.revision)return;
    target.data = response;
    render();
    if(response.duplicate&&$('[role=status]'))$('[role=status]').textContent='Already imported. Current evidence is unchanged.';
  } else
    $("[role=status]").textContent =
      "This report does not match the current test. Export a fresh test and use the v3 verifier.";
}
const dialog = $("dialog");
function modal(title, body) {
  dialog.setAttribute("aria-label",title);
  dialog.innerHTML = `<div class="section"><h2>${title}</h2>${btn("close", "<span>Close</span>", "x", "square")}</div>${body}`;
  const menu=$('[data-action=menu]')
  menu.setAttribute('aria-expanded',String(!collapsed))
  menu.setAttribute('aria-controls','issues')
  $('article').inert=!collapsed && matchMedia('(max-width:760px)').matches
  createIcons({ icons });
  dialog.querySelector(".square").setAttribute("aria-label","Close");
  if (!dialog.open) dialog.showModal();
}
async function action(id, el) {
  if (id === "close") return dialog.close();
  if(id==="reset"){
    item.generation=(item.generation||0)+1

    item.version=-1
    await save(item,item.base)
    await save(item,item.original)
    tab='Review'
    day=null
    render()
    return
  }
  if (id === "menu") {
    collapsed = !collapsed;
    const compact=matchMedia('(max-width:760px)').matches
    $('.shell').classList.toggle('compact',collapsed)
    $('article').inert=!collapsed&&compact
    $('[data-action=menu]').setAttribute('aria-expanded',String(!collapsed))
    $(collapsed?'[data-action=menu]':'aside .active').focus()
    return;
  }
  if (id.startsWith("issue")) {
    item = items[Number(id.slice(-1))];
    day = null;
    tab = "Review";
    collapsed = matchMedia("(max-width:760px)").matches;
    render();
    $('nav .current, .reviewBlock button').focus()
    return;
  }
  if (["Review", "Revisions", "Verification"].includes(id)) {
    tab = id;
    dialog.close();
    render();
    document.querySelector("nav .current").focus({preventScroll:true});
    return;
  }
  if (id === "pick") return inspect(+el.closest("tr").dataset.day);
  if (id === "back" || id === "next")
    return inspect(day + (id === "next" ? 1 : -1));
  if (id === "mutant") return load(mutant);
  if (id === "sample") return load(sample);
  if (id === "upload") return $("input[type=file]").click();
  if (id === "start")
    modal(
      "Your first review",
      `<p>Deltary finds a specific input where a revised requirement changes the expected result.</p><h3>1　Inspect the boundary</h3><p>Drag the marker or select an input in the table. Compare both versions.</p><h3>2　Try another limit</h3><p>Edit the current limit and select Compare. The baseline stays fixed while the first affected input moves.</p><h3>3　Verify a fix</h3><p>Open Verification to import a report. The original return example includes a recorded two-commit run.</p>${btn("Review", "Explore the review", "arrow-right", "primary")}`,
    );
  if (id === "docs")
    modal(
      "Deltary guide",
      `<p>The workspace uses local samples. Reset issue restores just the selected example. Open Jira to work with real issues.</p>${btn("start", "Try a quick review", "play")}
 <h3>Capture a rule in Jira</h3><p>Open a work item, choose View app actions → Deltary and save the original description as your baseline. Edit the description, refresh Deltary and confirm the new wording.</p>
 <h3>Write one policy per issue</h3><p>“Returns: through day 7” includes day 7. “Uploads: up to 10 MB” includes 10 MB. “Free trial lasts 14 days” expires at the start of day 14, counting signup as day 0.</p>
 <h3>Why is my evidence missing?</h3><p>Each exported test contains both revision IDs. A new revision needs a new test and report, even if the wording returns to a previous value.</p>${btn("Verification", "Verification instructions", "file-check-2")}`,
    );
  if (id === "test") {
    modal(
      "Regression test",
      `<p>The first change is ${format(item.data.result.first)}. The exported test checks every integer from 0 through 366.</p><pre></pre>${btn("download", "Download test", "download", "primary")} ${btn("Verification", "Verification", "arrow-right")}`,
    );
    $("dialog pre").textContent = witnessTest(item.data);
  }
  if (id === "download") {
    if(!item.data.result?.count)return;
    const a = document.createElement("a");
    a.download = "deltary.test.mjs";
    a.href = URL.createObjectURL(new Blob([witnessTest(item.data)]));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dialog.open&&!collapsed&&matchMedia('(max-width:760px)').matches) action('menu')
})
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el) action(el.dataset.action, el);
});
async function start() {
  for (const entry of items) {
    await save(entry, entry.base);
    await save(entry, entry.original);
  }
  collapsed = matchMedia("(max-width:760px)").matches;
  render();
}
start();
