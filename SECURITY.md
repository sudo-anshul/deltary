# Security and evidence handling

Report suspected issues privately to connect.anshulkushwaha@outlook.com. Include a synthetic reproduction, environment and expected result. Remove customer descriptions, tokens, signed URLs and personal identifiers from reports.

## Maintainer checklist

- Review the app ID, permission scopes and stable module keys before any deployment. Never register a duplicate app to test a branding change.
- Treat the verifier as local code execution. Only run repositories and adapters you have reviewed.
- Keep the signing key outside the repository. The checked-in review key is public. Treat imported reports as user supplied unless the relevant verification checks succeed.
- Keep generated site builds private until reviewed. They can include both an installation URL and a downloadable source kit.
- Test identity isolation with synthetic data. Follow the [release checklist](docs/architecture.md#release-checks) before claiming cross-account coverage.
