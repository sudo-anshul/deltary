# Trusted fixture rehearsal

Local from the source root, in a clean directory with Node 22 and Git:

```sh
git clone -b main integrations/Deltary-Demo.bundle fixture
node integrations/compare.mjs fixture fixture/deltary.test.mjs
```

For the offline STORE-17 preview save 30, edit to 7, save, confirm, then import results/broken.json and results/fixed.json in order. For a fresh Jira issue use its exact test instead. Only give the verifier trusted local repositories and adapters. Child environment is minimized, not a sandbox. No signing key or GitHub credentials are passed into the child.

After separate approval, overlay the supplied workflow, integrations/compare.mjs, verify.mjs and src/witness.js onto the trusted private demo repository retaining its full Git history. Review any old push triggers before pushing. Dispatch on main with the exact synthetic export encoded using node -e "console.log(require('fs').readFileSync('deltary.test.mjs').toString('base64'))". Inputs are visible to repository users. Use only synthetic data. The fixed commit hashes must exist in that repo. A changed byte or different policy blocks execution. The broken case is an expected negative control. Download the run artifact, extract it and import the two reports in Jira. The run URL and digests are supplied claims. The backend recomputes rule consistency, not artifact origin. Trusted provenance would require authenticated retrieval of the exact artifact, checking repo, workflow identity and trusted revision, event, run attempt, artifact digest and both commits before granting an attested label. No such grant exists here. No automated Jira writes.

Report schema 3 retains the v2 generated test format. Older stored entries remain readable. Re-run the supplied verifier to replace old JSON files. Manual imports require 16 KiB or less.
