# Deltary · Four-step review

Extract this archive and open a terminal at its root. Use Git and Node 22. No dependencies or GitHub account are required. Run only trusted code.

1. Open Preview.html and save the 30-day baseline. In installed Jira, use a fresh test issue with only “Returns: through day 30” in its description and save the baseline in Deltary. Each viewer has separate history.
2. Change 30 to 7 once, save, refresh and confirm. Day 8 flips from accepted to rejected. Days 8–30 account for 23 changes.
3. Choose **Select test to copy**. Press Ctrl+C or ⌘C to copy the selection. On macOS run `pbpaste > deltary.test.mjs` in a fresh folder containing this kit. Elsewhere save plain UTF-8 with LF line endings including the final newline. Run `node judge/run.mjs deltary.test.mjs`. The offline default issue can also use `node judge/run.mjs --sample`.
4. Paste broken.json, then fixed.json using **Paste JSON report**. The broken fix rejects day 8 correctly but wrongly rejects days 2–7. Expect 361/367 then 367/367. Paste broken.json again. The fixed report should stay current with four history entries.

For a realistic off-by-one case, compare “Returns: through day 7” with “Returns: before day 7” on another issue. Only day 7 flips. The bundled Git runner specifically targets 30 → 7. On the first issue change 7 to 14 and confirm. Old reports should be stale. With the 30-day baseline still active, 16 inputs differ from baseline and seven differ from the previous confirmation.

The bundled synthetic refund policy rejects days 2–7 in the broken commit. The fix matches all 367 supported integer inputs. This checks the policy function only. Reports are self-reported. An offline sample report should fail on a real Jira revision.

## Additional acceptance checks

- On a fresh issue compare Returns: through day 7 with Returns: before day 8. Expect zero differences and no export.
- Compare Uploads: up to 20 MB with Uploads: up to 10 MB. Expect 11–20 MB affected.
- Add a second paragraph granting premium customers 30 days. Expect Needs review without a test.
- With the same account compare the confirmed revision and test hash in Jira and the get-change-example MCP tool. A new authorized viewer starts without a baseline. A denied viewer should receive no issue data.

## Reading imports

Stay on the same confirmation without resetting between imports. Latest means import order only. A different pair of commits can appear next without changing any review decision. For a digest mismatch, check the issue, active baseline and confirmed revision. Download the exact test again and rerun both commits. Never edit the report digest.

The fixed sample commit rejected days 8–14. The 14-day rule accepts them. The earlier pass remains historical and says nothing about a deployment. Before promotion, the export still compares 30 → 14. To rehearse rollback separately, start fresh and repeat 30 → 7 with fixed.json, then confirm 30 directly. Expect zero changes from baseline and 23 restored relative to 7. No test is available for the unchanged active pair.

## Freshness and recovery

Your baseline is personal. Return focus to the panel or press Refresh after a Jira edit. Check the last-read time. Download and manual selection recheck the active pair. On a digest mismatch download a new export for the intended issue and confirmed revision and rerun the verifier. On execution error inspect the adapter and runtime before retrying. Reset in Preview clears only the simulator’s rule edits, personal baseline and imported history. The installed Jira panel has no reset.
