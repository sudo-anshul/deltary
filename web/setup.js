const icons=[
 'M4 4h16v16H4z M9 9h6v6H9z M4 4l5 5m6 6 5 5',
 'M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3m-4 4-2 2a5 5 0 0 1-7-7l3-3',
 'M3 4h18v16H3z M7 9l3 3-3 3m6 0h4',
 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5m-9 5v10'
]
export function setup(choices,shared){
 return `<div class="get setup">
 <div class="setupIntro"><div><small>Deltary for Jira Cloud</small><h1>Get Deltary</h1></div>
 <div><p>${shared?'Start with the Jira app. Add the verifier or connect an AI client when you need it.':'Deltary is in developer preview. Try a sample issue now, or use the Forge kit to install your own copy.'}</p>
 <a href="#demo">Try the Playground <span aria-hidden="true">→</span></a></div></div>
 <div class="setupHead"><span>Tool</span><span>Use it to</span><span>Availability</span></div>
 ${choices.map(([name,desc,status,body],i)=>`<details name="setup" ${location.hash==='#downloads/forge'&&i===3?'open':''}>
 <summary><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg><strong>${name}</strong><span>${desc}</span><small>${status}</small></summary>
 <article><div>${['Jira Cloud','External access','Local execution','Development site'][i]}</div><div>${body}</div></article></details>`).join('')}
 <div class="setupHelp"><span>Already installed?</span><a href="#docs">Review your first issue →</a><a href="#docs/help">Troubleshooting →</a></div></div>`
}
export function connector(id){
 return `<div class="setup connect">
 <div class="setupIntro"><div><small>Rovo MCP　 /　 Preview</small><h1>Connect via MCP</h1></div><p>Ask your AI client which case changed first and whether someone imported a test result. The tool can read a comparison but cannot edit Jira or run code.</p></div>
 <div class="connectGrid"><div>
 <section><small>01　Site administrator</small><h2>Enable the tool</h2>
 <p>Start with <a href="#downloads">Deltary installed on Jira</a>. External access is off by default. In <a href="https://admin.atlassian.com/">Atlassian Administration ↗</a>, go to Apps → Sites → your site → Connected apps. Open the installed app and enable <code>get-change-example</code>.</p></section>
 <section><small>02　Client setup</small><h2>Add a remote server</h2>
 <p>Use the endpoint for your installation. If you registered the Forge kit, replace the default ID with the UUID at the end of <code>app.id</code> in your manifest.</p>
 <label for="uuid">Forge app ID</label><input id="uuid" value="${id}" spellcheck="false" autocomplete="off" aria-describedby="endpoint">
 <div class="remote"><pre id="endpoint" aria-live="polite"></pre><button id="copy">Copy endpoint</button></div>
 <p>Add the URL to a remote MCP client that supports OAuth 2.1. Sign in with your Jira account, select the site and review the requested access. Generating this URL does not check connectivity.</p></section>
 <section><small>03　First request</small><h2>Check a confirmed change</h2>
 <p>Save the baseline and confirm the revised rule in Jira with the same account. Replace MSD-19 with your issue key.</p>
 <blockquote>Which input changes first on MSD-19, and is there an imported test result?</blockquote>
 <p>For a return window shortened from 30 to 7 days, day 8 changes from accepted to rejected. The tool reports <code>untested</code> until you <a href="#docs/verify">import a report</a>.</p></section></div>
 <aside><div class="payload"><small>Example　 /　 Read only</small><h3>get-change-example</h3>
 <b>Input</b><pre>{"issueKey": "MSD-19"}</pre>
 <b>Response excerpt</b><pre>{
  "status": "compared",
  "result": {
    "first": 8,
    "last": 30,
    "count": 23,
    "previous": true,
    "current": false
  },
  "execution": "untested"
}</pre></div>
 <details><summary>Site missing during sign-in?</summary><p>Check that the app ID matches the installation and that your admin enabled external access on that site.</p></details>
 <details><summary>No comparison returned?</summary><p>Open the issue in Jira. If the status is capture, save a baseline. For waiting, revise the rule. For confirm, review the latest edit.</p></details>
 <a href="#docs/access">Data and access →</a><a href="https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/">Atlassian MCP reference ↗</a></aside></div></div>`
}
