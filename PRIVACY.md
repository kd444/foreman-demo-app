# Privacy policy — Agent Foreman (demo)

Agent Foreman is a hackathon Forge app for Atlassian Codegeist 2026.

## What we process
- Jira issue and project data needed for Done Contracts, evidence links, and Ask Foreman chat.
- Ask Foreman: the one message you type (plus a few hint words such as issue keys) is sent to Google Gemini to classify the request. Gemini never sees evidence, never writes the reply and never decides a verdict. Without a Gemini key, Foreman uses a local rule-based fallback.
- Optional Meet bot audio/transcripts when you invite the bot; processed via Recall.ai and TTS providers configured by the installer.
- GitHub Actions run metadata when you submit Foreman Verify evidence URLs.

## What we do not do
- Sell personal data.
- Use judge or customer data for marketing.

## Storage
App state is stored in Atlassian Forge storage on the installing site. Secrets (the GitHub token used to read Foreman Verify runs, and API keys for Gemini and optional meeting providers) are Forge encrypted environment variables set by the app developer. Installers never see them, and they are never written to Jira.

## Contact
karkeradarshan98@gmail.com
