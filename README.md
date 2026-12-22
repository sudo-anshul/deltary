# Deltary

**Review a Jira rule change before the first pull request.** See which inputs change, export a runnable test, and bring the results back to the issue.

[Product intro](https://youtu.be/fLvSODNnzqI) · [Full demo · 2:01](https://youtu.be/1at9KOVC1UE) · [Review guide](judge/README.md) · [Architecture](docs/architecture.md) · [Release history](CHANGELOG.md)

[![Deltary compares 30 and 7 days, checks the fix and marks the previous result stale when the policy changes again](docs/screens/review.gif)](https://youtu.be/1at9KOVC1UE)

*Highlights from the product demo. Jump to [saving a baseline](https://youtu.be/1at9KOVC1UE?t=35), [checking the report](https://youtu.be/1at9KOVC1UE?t=67) or [editing the rule again](https://youtu.be/1at9KOVC1UE?t=86).*

## The test that passes for the wrong reason

A team shortens its return window from 30 days to 7. A test checks day 8 and passes. The implementation actually rejects every return after day 1.

| First fix | Corrected commit | Another Jira edit |
| --- | --- | --- |
| ![First mismatch on day 2](docs/screens/bad.jpg) | ![All 367 inputs match](docs/screens/good.jpg) | ![Previous report is stale](docs/screens/stale.jpg) |
| 361 of 367 match. Days 2–7 fail. | 367 of 367 match for this revision. | Days 8–14 qualify again. The new revision needs a test. |

These are offline simulator captures with archived example reports. The counts describe the tested commits and supported integer inputs. They do not measure production traffic or customer impact.

## How the review works

```mermaid
flowchart LR
  subgraph Forge["Atlassian Forge"]
    A["Jira issue panel"] --> B["Check access and compare rules"]
    B <--> C[("Personal review history")]
    D["Validate report"] --> C
    C --> A
  end
  B -->|Export test| E["Trusted repository"]
  E -->|Import JSON| D
```

The test runs against two commits outside Forge. A reviewer imports the result into Jira. Deltary checks that the issue, comparison, test and adapter match the report. [See how evidence is checked](docs/architecture.md#what-a-report-proves).

| Rule edit | What a reviewer should see |
| --- | --- |
| Through day 7 → before day 8 | Both include day 7. No integer input changes. |
| Through day 30 → 7 → 30, without promotion | Zero changes against the baseline. Days 8–30 qualify again compared with the previous revision. |
| Upload limit 20 MB → 10 MB | 11 MB is the first affected whole-megabyte input. The bundled returns exercise covers days only. |

## Reproduce it locally

Use Node.js 22, npm and Git. Run these commands from the repository root.

```sh
npm ci
npm run build
node judge/run.mjs --sample
```

1. Open **Preview.html** and save the 30-day baseline.
2. Edit the description to **Returns: through day 7**, save and confirm. The 23 changed days are 8–30.
3. Import **broken.json** and then **fixed.json** from the printed sample folder. Stay on the same revision. Import the broken report again to check replay protection.
4. Change the rule to **Returns: through day 14** and confirm. The previous pass is historical. The active baseline remains 30 unless you promote another revision.

## Review in Jira Cloud

Have a site administrator open the production Forge installation link supplied with the submission. Review the requested access and install on a test site. Open a fresh Jira issue with only **Returns: through day 30** in its description. Open Deltary in the issue’s Apps menu and save your personal baseline.

Follow the [four-step guide](judge/README.md) using the test exported from that issue. The offline sample belongs to a different issue. Neither Rovo nor access to the private fixture repository is needed for this exercise.

## Develop and check

| Command | Scope |
| --- | --- |
| `npm test` | Domain, history, integration and evidence regressions |
| `npm run release` | Panel, tests, playground, website and design checks |
| `npm run judge-check` | Release checks plus presence and format of the signed installation URL supplied in `DELTARY_INSTALL_URL` |

The last command does not install the app. Keep signed distribution links out of Git. The website build embeds a downloadable developer kit. Review its contents before publishing that build.

Built by Anshul Kushwaha for Atlassian Codegeist 2026.


## Explore the implementation

- [Jira panel](ui/) and [Forge entry point](src/index.js) connect the issue to the reviewer’s saved history.
- [Policy comparison](src/policy.js) and [test generation](src/witness.js) translate supported rules into expected outcomes.
- [Demo repository](https://github.com/sudo-anshul/deltary-policy-demo) and [recorded Actions run](https://github.com/sudo-anshul/deltary-policy-demo/actions/runs/49892603949) require separate GitHub access. The local exercise includes its own fixture.
- [Privacy notice](docs/privacy.md) and [security guide](SECURITY.md) cover stored data and trusted code execution.
