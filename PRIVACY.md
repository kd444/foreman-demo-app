# Privacy policy — Agent Foreman (demo)

Agent Foreman is a hackathon Forge app for Atlassian Codegeist 2026.

## What we process
- Jira issue and project data needed for Done Contracts and evidence links.
- No AI service decides a verdict; the optional Rovo agent runs on Atlassian's Rovo. Verdicts come from GitHub Actions runs, read through GitHub's API.
- GitHub Actions run metadata, logs and screenshot and video artifacts (for the Proof Replay) when you submit Foreman Verify evidence URLs.

## What we do not do
- Sell personal data.
- Use judge or customer data for marketing.

## Storage
App state is stored in Atlassian Forge storage on the installing site. The only secret (the GitHub token used to read Foreman Verify runs) is a Forge encrypted environment variable set by the app developer. Installers never see it, and it is never written to Jira. A Jira admin may also store their own GitHub token for their site; it is kept as an encrypted Forge secret and only sent to api.github.com.

## Contact
Open an issue at https://github.com/kd444/agent-foreman/issues
