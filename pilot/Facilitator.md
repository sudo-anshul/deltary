# Two-person pilot · unrun

Recruit two consenting developers or QA reviewers. Use anonymous IDs. Do not record screens or names. Prepare two fresh copies of this kit with Node 22 and Git. Run `node prepare.mjs` once per copy. It creates two local repos. Each contains the baseline commit and a proposed change. Check Node, Git and browser readiness before timing. Record setup seconds separately.

A does returns with plain Jira and repo, then uploads with Deltary. B does returns with Deltary, then uploads with plain Jira and repo. This reverses tool order and covers each task in each condition. Task order and learning are confounded. No population estimates.

Give only the assigned task and repo. For live use prepare private synthetic Jira issues after authorization. For an offline pilot use the printed Jira descriptions in both arms and mark the session simulated. Give both arms an identical terminal with the proposed repo checked out. In the Deltary arm pre-stage the comparison in a fresh Preview.html tab as the participant by saving the exact initial sentence and confirming the exact revision. Do not preload evidence. Provide the command below on a separate card. Never show the key or demo.

Read aloud: “Review this proposed change. Does it satisfy the revised rule? Show the smallest failing input, expected and actual decisions, then explain how to reproduce it. Say when you think you are done.” Start at reveal. At ten seconds ask “What changed and does this revision already have evidence?” Record the words verbatim. Continue timing. Record seconds to the first correct counterexample with both decisions, count wrong conclusions, and stop at a reproducible decision or 5 minutes. Log timeouts explicitly. Any hint or intervention means assisted. Ask what slowed them down. Reset the simulator between tasks. Withhold feedback until both tasks end.

Deltary command card, from kit root after saving the exported test as deltary.test.mjs (replace REPO with returns or uploads):

```sh
node verify.mjs REPO HEAD~1 HEAD policy.mjs deltary.test.mjs > report.json
```

Exit 1 means a comparison disagreed. Import the resulting file. Exit 2 requires checking execution. Plain arm may inspect either commit and run any local checks. Record individual observations only.
