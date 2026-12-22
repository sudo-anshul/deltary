# Deltary

**Which inputs change when someone edits a Jira rule?** Deltary answers that question before a pull request exists. It compares supported rules, exports a runnable test, and shows which confirmed revision each report covers.

[Watch the 2-minute demo](https://youtu.be/1at9KOVC1UE) · [Cinematic trailer](https://youtu.be/fLvSODNnzqI) · [Review guide](judge/README.md) · [Architecture](docs/architecture.md) · [Privacy](docs/privacy.md)

## The test that passes for the wrong reason

A team shortens its return window from 30 days to 7. A test checks day 8 and passes. The implementation actually rejects every return after day 1.

| First fix | Corrected commit | Another Jira edit |
| --- | --- | --- |
| ![First mismatch on day 2](docs/screens/bad.jpg) | ![All 367 inputs match](docs/screens/good.jpg) | ![Previous report is stale](docs/screens/stale.jpg) |
| 361 of 367 match. Days 2–7 fail. | 367 of 367 match for this revision. | Days 8–14 qualify again. The new revision needs a test. |

These are offline simulator captures with archived example reports. The counts describe the tested commits and supported integer inputs. They do not measure production traffic or customer impact.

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
