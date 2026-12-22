# Deltary development kit
Use Node 22, npm, Git and a signed-in Forge CLI. Install the CLI with npm install -g @forge/cli and sign in privately with forge login.
Run npm ci, npm run build, npm test and node replay.mjs from this directory.
Register your own copy once with forge register Deltary. Keep the resulting app ID.
Run forge lint, forge deploy -e development and forge install -e development --product jira. Select a Jira Cloud test site you administer. Review Forge terms, usage pricing and permissions. AI suggestions can consume credits.
Open a Jira work item with the entire description reading “Returns: through day 30”. Under View app actions open Deltary. Save the baseline, edit the paragraph to “Returns: through day 7”, refresh and confirm.
Export a test. On a trusted local repository run node verify.mjs REPO BEFORE AFTER returns.mjs deltary.test.mjs > report.json. Each commit needs a standalone module exporting eligible(number). Import the JSON in the same Jira issue. Local code runs with your permissions.
For MCP use your registered app ID in https://mcp.atlassian.com/forge/APP_ID and enable tool exposure in Atlassian Administration.

For toolchains that require app.rovo and support that field, merge the rovo block in design/rovo.yml into the existing app mapping. Preserve the registered ID and runtime. Check forge lint before deployment. The published @forge/manifest 13.10.0 JSON schema rejects app.rovo. Do not bypass validation.
