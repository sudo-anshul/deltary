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
