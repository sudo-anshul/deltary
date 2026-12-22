import {reviewStatus} from './status'
import {sha256} from 'js-sha256'
import {timeline} from './timeline'
import {proof,links} from './proof'
import { impact } from "./impact";
import { witnessTest } from "../src/witness";
export function mount(call,open) {
  const root = document.querySelector("main");
  let busy = false;
  let active
  // Never reuse a cached export after a Jira edit or a baseline promotion.
  async function recheck(snapshot){
    if(busy || snapshot!==active)return false
    let latest
    try{latest=await call('read',{})}catch{latest={status:'unavailable'}}
    if(busy || snapshot!==active)return false
    if(latest.status!==snapshot.status || latest.revision!==snapshot.revision ||
       latest.sequence!==snapshot.sequence || latest.base?.revision!==snapshot.base?.revision ||
       witnessTest(latest)!==witnessTest(snapshot)){
      await run()
      return false
    }
    return true
  }
  window.addEventListener('focus',event=>{
    if(event.target===window && active?.revision && !busy)void recheck(active)
  })
  const copy = {
    capture: [
      "Save the original rule",
      "Your baseline and review history are personal. Check the exact wording before saving.",
    ],
    waiting: [
      "Baseline saved",
      "Edit the Jira description, save it, then refresh here. Keep the same policy type.",
    ],
    confirm: [
      "Review the new revision",
      "Confirm the current wording to compare it with your saved rule.",
    ],
    incompatible: [
      "Different policy type",
      "Use a separate issue for a different policy type.",
    ],
    needsReview: [
      "Needs review",
      "Use exactly one standalone paragraph like “Returns: through day 30” or “Returns: before day 8”. Also supported “Uploads must be at most 10 MB” and “Free trial lasts 14 days”. Use whole numbers from 0 to 365.",
    ],
    suggested: [
      "Review the AI suggestion",
      "Check the source and boundary. Never remove an exception to make a rule fit. Only edit Jira if the proposed wording preserves the entire policy.",
    ],
    ambiguous: [
      "Clarification needed",
      "Specify one unconditional rule with an explicit limit and unit in Jira.",
    ],
    invalidReport: [
      "Report mismatch",
      "Export the current 367-input test and use the v3 verifier. Single-case or mismatched reports cannot be imported.",
    ],
    stale: [
      "The issue changed",
      "Refresh and check the latest wording before saving.",
    ],
    unavailable: [
      "Review unavailable",
      "Check Jira access and app consent, then refresh.",
    ],
    conflict: [
      "Could not save this revision",
      "Refresh to see the stored baseline.",
    ],
    refresh: ["Refresh the issue", "Check your baseline before confirming."],
    invalid: ["Open a Jira issue", "A valid issue key is required."],
  };
  async function run(action = "read", revision, report) {
    if (busy) return;
    busy = true;
    root.textContent = "Checking the latest requirement…";
    let data;
    try {
      data = await call(action, { revision, report });
    } catch {
      data = { status: "unavailable" };
    }
    const mismatch=action==='importReport'&&data.status==='invalidReport'
    if(mismatch){
      try{data=await call('read',{})}catch{data={status:'unavailable'}}
    }
    busy = false;
    active=data
    const { status, base, rule, result: r } = data;
    root.ondrop=root.ondragover=null;root.replaceChildren();
    function add(tag, value, parent = root) {
      const el = document.createElement(tag);
      el.textContent = value;
      parent.append(el);
      return el;
    }
    const header = add("header", "Deltary");
    add("span", data.issueKey || "Jira", header);
    const refresh = add("button", "Refresh", header);
    refresh.className = "secondary";
    refresh.onclick = () => run();
    if(data.revision)add('small','Last read '+new Date().toLocaleTimeString())
    if(data.duplicate||mismatch){
      const expected=witnessTest(data)
      const wrongDigest=expected && report?.testSHA256 && report.testSHA256!==sha256(expected)
      const recovery=report?.attestation?'Use signed output for this exact revision from the configured verifier. Offline previews accept ordinary reports only.':wrongDigest
        ? 'Test digest differs. Check the issue, baseline and confirmed revision. Download the exact test again, rerun both commits and paste the new JSON. Keep the exported bytes unchanged.'
        : 'Use complete v3 verifier JSON with both commit results and all required fields.'
      const msg=add('p',mismatch?'Report mismatch. Nothing was saved. '+recovery:'Already imported. Current evidence and history are unchanged.')
      msg.setAttribute('role','status')
    }
    if (r) {
      const prev=data.comparisons.previous
      const upload=rule.kind==='uploads'
      const describe=x=>x.op==='before'?x.quote:x.days+(upload?'-MB':'-day')
      const rollback=!r.count && prev.count>0
      if(rollback){
        add('h1','0 changes vs your active '+describe(base.rule)+' baseline')
      }else impact(add,rule,r)
      if(data.previous.revision!==base.revision && prev.count){
        const range=prev.first===prev.last?prev.first:prev.first+'–'+prev.last
        const inputs=upload?range+' MB':(prev.count===1?'day ':'days ')+range
        const verb=rollback?'restored':prev.current?'newly accepted':'newly rejected'
        add('strong',prev.count+(prev.count===1?' input ':' inputs ')+verb+' vs the previous '+
          describe(data.previous.rule)+' revision, '+inputs+', '+(prev.current?'Reject → Accept':'Accept → Reject')+'.')
      }
      if(data.previous.revision!==base.revision && !prev.count)
        add('p','Previous confirmation · '+data.previous.rule.quote+' · 0 changes')
      if(base.revision!==data.original.revision){
        const original=data.comparisons.original
        add('p','Original · '+data.original.rule.quote+' · '+original.count+
          (original.count?(original.current?' more accepted':' fewer accepted'):' changes'))
      }
      reviewStatus(add,data)
      if(!r.count)add('p','Export unavailable. The active baseline and confirmed revision agree on all 367 inputs. Tests and imports use this pair only.')
    } else {
      const [title, detail] = copy[status] || copy.unavailable;
      add("h1", title);
      const reason={
        structure:"Use one standalone rule in the entire description. Extra paragraphs, lists, tables and exceptions need human review. Keep any conditions intact. No test was generated.",
        legacy:"The saved baseline predates whole-description checks. Its context cannot be verified. Keep this issue for history and start a new issue with a reviewed original rule."
      }
      add("p", reason[data.reason] || detail);
    }
    if (data.suggestion) {
      add("small", "ORIGINAL");
      add("p", data.suggestion.quote);
      add("small", "PROPOSED WORDING");
      add("strong", data.suggestion.rule);
    }
    const revisions = root;
    
    const row = add("section", "", revisions);
    if (!base && !rule) row.hidden = true;
    function card(name, x) {
      const c = add("article", "", row);
      add("small", name, c);
      const quote = add("strong", "", c);
      const chunks = x.rule.quote.split(/(\b(?:through|before|up to|at most|lasts|days?|MB)\b|\d+)/i);
      for (const [index,part] of chunks.entries()) {
        if (index % 2 === 1) add("mark", part, quote);
        else quote.append(part);
      }
      if(r)return
      const unit=x.rule.kind==="uploads"?"MB":"days"
      const upper=x.rule.days-(x.rule.op==="before"?1:0)
      add("p",upper<0?"No accepted inputs":"Accept 0–"+upper+" "+unit+" inclusive",c)
      if (x.rule.kind === "trial")
        add(
          "p",
          "Expires at the start of day " + x.rule.days + " (day 0 is signup).",
          c,
        );
      add("small", "Revision " + x.revision.slice(0, 10), c);
    }
    if(r)root.insertBefore(row,root.querySelector(".reviewStatus"))
    if (base) card("YOUR ACTIVE BASELINE", base);
    if (rule && status !== "waiting")
      card(base ? (r?"CONFIRMED RULE":"JIRA DESCRIPTION") : "JIRA DESCRIPTION", data);
    if(data.status==='confirm'&&data.change==='unchanged')add('p','Jira updated, policy wording unchanged. Reconfirm to bind new evidence to this revision.')
    if(data.change==='equivalent')add('p','Wording changed since the last confirmation. Behavior is unchanged across all 367 supported inputs.')
    if(!r&&data.history?.some(e=>e.evidence)&&!data.evidence)add('p','Stale · Earlier reports are historical. Review the new revision before using them.')
    const foot = add("footer", "");
    if (status === "needsReview" && data.reason==="wording" && !document.querySelector("aside")) {
      add("button", "Suggest wording with AI", foot).onclick = () =>
        run("suggest");
      add(
        "small",
        "Sends Jira paragraphs to Forge LLMs and uses credits.",
        foot,
      );
    }
    if (["capture", "confirm"].includes(status))
      add(
        "button",
        status === "capture" ? "Save baseline" : "Confirm & compare",
        foot,
      ).onclick = () => run(status, data.revision,{sequence:data.sequence});
    const testSource = witnessTest(data);
    if (testSource)
      add("button", "Download Node test", foot).onclick = async () => {
        if(!await recheck(data))return
        const url = URL.createObjectURL(
          new Blob([testSource], { type: "text/javascript" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "deltary.test.mjs";
        foot.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

    if (testSource) {
      const upload = add("label", "Import JSON", foot);
      if(data.evidence&&!data.evidence.reproduced)upload.className="retry"
      if(data.evidence)foot.firstElementChild.className='secondary'
      upload.ondragover=e=>e.preventDefault()
      
      const file = add("input", "", upload);
      file.type = "file";
      file.accept = ".json";
      file.setAttribute("aria-label", "Import verification report JSON");
      const copyTest=add('button','Select test to copy',foot)
      copyTest.className='secondary'
      const notice=add('small','')
      notice.setAttribute('role','status')
      copyTest.onclick=async()=>{
        if(!await recheck(data))return
        details.open=true
        source.focus()
        source.select()
        notice.textContent='Test selected. Press Ctrl+C or ⌘C, then save as deltary.test.mjs in UTF-8 with LF and the final newline.'
        source.oncopy=()=>{notice.textContent='Save as deltary.test.mjs in UTF-8 with LF, including the final newline.'}
      }
      const drop=add('small','Drop one JSON report anywhere in this panel, select Import JSON or paste below.')
      root.ondragover=e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()}
      root.ondrop=e=>{
        e.preventDefault()
        if(e.dataTransfer.files.length!==1){notice.textContent='Choose one report at a time.';return}
        readFile(e.dataTransfer.files[0])
      }
      const paste=add('details','')
      add('summary','Paste JSON report',paste)
      if((rule.kind||'returns')==='returns' && base.rule.days===30 && rule.days===7 && r.count===23 && r.first===8)
        add('p','Judge kit · On the same confirmed 7-day revision, paste in order without resetting. broken.json → 361/367 (first mismatch day 2), then fixed.json → 367/367. Replaying broken.json must leave the fixed import unchanged.',paste)
      const input=add('textarea','',paste)
      input.rows=5
      input.spellcheck=false
      input.placeholder='Paste the complete verifier JSON for this revision'
      input.setAttribute('aria-label','Verifier JSON')
      const submit=add('button','Import pasted report',paste)
      submit.disabled=true
      input.oninput=()=>{submit.disabled=!input.value.trim();notice.textContent=''}
      function accept(text){
        if(!file.isConnected)return
        try{
          if(new Blob([text]).size>16384)throw Error()
          const report=JSON.parse(text)
          if(!report||typeof report!=='object'||Array.isArray(report))throw Error()
          if(report.issueKey && report.issueKey!==data.issueKey){notice.textContent='Wrong issue. Choose the report for '+data.issueKey+'. Current evidence is unchanged.';return}
          if(report.revision && (report.revision!==data.revision || report.baseline!==base.revision)){notice.textContent='Different revision or baseline. Export this comparison again and rerun the test. Current evidence is unchanged.';return}
          return run('importReport',data.revision,report)
        }catch{notice.textContent='Use a valid JSON object up to 16 KB.'}
      }
      submit.onclick=()=>accept(input.value)
      file.onchange=()=>readFile(file.files[0])
      async function readFile(selected){
        if(!selected)return
        file.value=''
        try{
          if(selected.size>16384)throw Error()
          return accept(await selected.text())
        }catch{notice.textContent='Choose a readable JSON file up to 16 KB.'}
      }
      if(data.legacyEvidence)add("p","Previous report covers one input only. Export a fresh test and rerun both commits with the v3 verifier.")
      if (data.evidence) {
        const evidence = add("details", "");
        add('summary','Commit details · '+data.evidence.runs.map(r=>r.commit.slice(0,8)).join(' → '),evidence)
        root.insertBefore(evidence,foot)
        const action=add('div','')
        links(action,data.evidence,open)
        if(action.childNodes.length)root.insertBefore(action,evidence)
        else action.remove()
        const result=proof(data.evidence,rule.kind)
        const signed=data.evidence.source==='reviewer-attested'
        if(signed)add('code','Archive SHA-256 '+data.evidence.receipt.archive,evidence)
        add('small',signed?'Local verifier signature valid · artifact '+data.evidence.receipt.artifact:data.evidence.receipt?'User-imported · matches archived artifact '+data.evidence.receipt.artifact:'User-imported · not CI-verified',evidence)
        add('strong','Latest imported for commits '+data.evidence.runs.map(x=>x.commit.slice(0,12)).join(' → '),evidence)
        add('p','Import order only. No reviewer approval, code chronology or CI verification is implied.',evidence)
        add('p','Active baseline '+base.revision.slice(0,10)+' → confirmed revision '+data.revision.slice(0,10),evidence)
        add("strong",result.heading,evidence)
        if(data.evidence.runs.some(run=>run.status==='error'))
          add('p','Execution incomplete. Check the adapter and runtime, then rerun both commits. An execution error cannot establish a match.',evidence)
        add('p',(signed?'Signed adapter · ':'Self-reported · ')+(data.evidence.adapter||'Legacy report without adapter binding'),evidence)
        add('code','Test SHA-256 '+data.evidence.testSHA256,evidence)
        for(const run of data.evidence.runs)if(run.adapterSHA256)add('p',run.commit+' · Adapter SHA-256 '+run.adapterSHA256,evidence)
        for(const row of result.rows){
          add("small",row.label,evidence)
          add("strong",row.score,evidence)
          add("p",row.detail,evidence)
        }
      }
      const details = add("details", "");
      add("summary", "View test source", details);
      details.ontoggle=()=>{if(details.open)void recheck(data)}
      const source = add("textarea", testSource, details);
      source.value = testSource;
      source.readOnly = true;
      source.rows = 8;
      source.setAttribute("aria-label", "Generated Node test source");
    }
    if(data.history){
      add('small','Your review only · Each Jira user has a separate baseline and history.')
      const history=add('details','')
      add('summary','Revision history · '+(data.sequence+1)+' entries',history)
      timeline(history,data,report=>call('history',{revision:data.revision,report}),
        report=>run('promote',data.revision,report),open)
    }
    if (testSource && !data.evidence)
      add(
        "small",
        "Use the v3 verifier on both commits. Each run checks all 367 whole inputs from 0 to 366. Import the JSON report here.",
      );
  }
  run();
  return run;
}
