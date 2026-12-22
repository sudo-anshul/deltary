# From Jira text to evidence

```mermaid
flowchart TD
  J[Jira issue] --> R[Forge resolver]
  R --> P[Parse supported rule]
  P --> C[Compare confirmed revisions]
  C <--> H[Personal Forge history]
  C --> T[Export test]
  T --> V[Trusted local verifier]
  V --> I[Import report in Jira]
  I --> E[Validate report against comparison]
  E --> H
```

## Review boundaries

- **Issue access.** The Forge entry point in [src/index.js](../src/index.js) connects Jira and the read-only Rovo tool to the review service. Keep the original manifest keys stable across upgrades.
- **Meaning.** [Policy comparison](../src/policy.js) evaluates supported boundaries. Equivalent wording can produce zero changed inputs. An unsupported exception needs review before a test can represent it.
- **History.** [Review state](../src/history.js) distinguishes the active baseline from the last confirmed rule. Returning from 7 to 30 restores 23 days relative to 7 and changes zero relative to an active 30-day baseline. Never substitute the previous rule for the active export baseline.
- **Execution.** [The verifier](../verify.mjs) runs trusted code. Inspect the fixture, both commits and adapter before execution. A reduced child environment is not a sandbox.
- **Evidence.** [Report validation](../src/evidence.js) checks consistency. A pasted run URL alone cannot authenticate execution. [The attestor](../src/attestor.js) pins the demo repository and workflow revision. Renaming that repository requires an explicit migration and regression checks.

## Release checks

Use a disposable issue on a clean Jira site. Confirm an independent administrator can install using the intended link. Have two authorized identities read the same issue and check that one reviewer cannot see or alter the other’s baseline or reports. Check a denied identity separately through Jira and Rovo. Record actual results independently of offline test outcomes.

## What a report proves

A matching report answers one question. Did the tested commit produce the expected output for each supported input on this confirmed comparison?

```mermaid
sequenceDiagram
  actor Reviewer
  participant Jira as Jira panel
  participant Forge as Forge resolver
  participant Runner as Local verifier
  Reviewer->>Jira: Confirm 30 to 7 days
  Jira->>Forge: Recheck issue and active baseline
  Forge-->>Reviewer: Export exact test bytes
  Reviewer->>Runner: Run against two trusted commits
  Runner-->>Reviewer: Return JSON and first mismatch
  Reviewer->>Jira: Import report
  Jira->>Forge: Validate identity and results
  alt Wrong issue or comparison
    Forge-->>Jira: Reject and retain current evidence
  else Exact replay
    Forge-->>Jira: Keep history unchanged
  else New matching report
    Forge-->>Jira: Show result and source
  end
```

| Question | What to check |
| --- | --- |
| Does the report apply now? | Compare the issue, active baseline and confirmed revision. A new confirmation can leave a passing result in history. |
| Which code ran? | Inspect both commit IDs, the adapter path and each adapter digest. Import order says nothing about Git chronology. |
| Did the expected test run? | The importer checks the exported test digest and consistency of the reported outcomes. For a digest mismatch, export the test again and rerun it unchanged. |
| Where did the result come from? | Manual imports are self-reported. A run link provides context. The pinned fixture has a separate [artifact review procedure](../ci/collect.cjs) and [verification tests](../tests/phase18.test.js). |

### Reproduce the failure

After installing dependencies, run `node qa/workflow.cjs` from the root. It clones the bundled fixture into a temporary directory, compares the generated reports with the saved examples and checks rejection of an edited test. The expected first mismatch is day 2. The corrected commit matches 367 inputs. Neither result establishes what is running in production.
