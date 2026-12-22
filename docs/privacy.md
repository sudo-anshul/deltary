# Deltary for Jira Cloud — Privacy notice

21 December 2026 • Anshul Labs

Deltary compares supported rules on Jira issues and helps reviewers check whether test evidence still applies. Use synthetic examples for evaluation. Keep secrets and sensitive personal information out of issue descriptions and reports.

## Jira access and storage

When you open a review or request a comparison, the Forge app reads your Jira account identifier and the issue identifier, description and update time using your Jira access. It uses a hash of the account and issue identifiers to separate personal histories. This links records to a reviewer and issue without using a name or email as the storage key.

Deltary stores saved rule text, parsed limits, revision fingerprints, timestamps, baseline and confirmation history, and validated report details in Atlassian Forge storage. Reports can include the issue key, commit IDs, adapter paths, digests, results and repository or workflow references. Saved information supports comparisons, history and duplicate detection.

## Optional features and exports

The read-only Rovo tool uses the requesting account’s Jira access. If you request an available AI wording suggestion, the rule text may be processed by Atlassian Forge AI services. The core comparison works without AI. The Forge app does not require a GitHub token. Following external links, using another AI client or running a workflow can send information to the service you choose. Its own privacy terms apply.

Test exports and reports may reveal project identifiers or rule details. You control copies you download, paste or share. The sample verifier runs locally.

## Retention and requests

Saved review history persists across browser sessions. The app has no automatic expiry or in-panel deletion control. Uninstalling the app is subject to Atlassian’s Forge data retention process. Removing the app does not remove downloaded copies. Contact your site administrator and the customer support contact shown on the installation screen for access, correction or deletion requests. Include your site and issue key, never credentials or API tokens.
