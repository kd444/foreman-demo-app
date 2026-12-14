# Agent Trials: a real coding agent, ten times, one ticket

We gave Claude Code (model: Sonnet, headless `claude -p`, no session memory) the ticket in [starter/TICKET.md](starter/TICKET.md): add refunds to the starter app in [starter/](starter/), and write one test per promise at the paths the ticket names. Each run starts from a clean copy. The agent may read and edit files and run Playwright, Terraform and Node; nothing else. Then Foreman judged its tests with the same breaks as the rest of this repo ([`kit/break.mjs`](kit/break.mjs), promises in [promises.json](promises.json)). Script: [run-trial.sh](run-trial.sh). Run on 2026-12-14.

| Run | Agent time | Turns | Cost | Foreman verdicts |
|---|---|---|---|---|
| 1 | 45 s | 17 | $0.30 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 2 | 43 s | 19 | $0.22 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 3 | 48 s | 22 | $0.24 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 4 | 40 s | 18 | $0.21 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 5 | 52 s | 16 | $0.25 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 6 | 43 s | 17 | $0.22 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 7 | 45 s | 15 | $0.23 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 8 | 51 s | 14 | $0.23 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 9 | 41 s | 17 | $0.20 | C1 PROVEN, C2 PROVEN, C3 PROVEN |
| 10 | 47 s | 14 | $0.23 | C1 PROVEN, C2 PROVEN, C3 PROVEN |

**Result: 30 of 30 tests PROVEN across 10 runs** (total agent cost $2.33).

**What this says, honestly.** With a precise ticket (each promise says exactly what the user sees, what the API saves, and which setting must hold) the agent wrote tests that can fail, every time. Foreman agreed, and showed it by breaking each promise and watching each test go red. Hollow tests in this repo's storefront demo were written by us to show the shape of one; they did not come from this agent. One finding from run 1: the agent put its Terraform in a new file, and our first break only looked in `main.tf`, so Foreman said INCONCLUSIVE (the break never fired) instead of guessing. We fixed the break to search every `.tf` file and re-judged: PROVEN.

Each run in [results/](results/) keeps the agent's diff (`agent-diff.txt`), its run record (`trial.json`) and Foreman's verdicts (`verdicts.json`).

## Run it yourself

Needs Node 20+, Terraform 1.7+ and the Claude Code CLI signed in.

```bash
cd agent-trials
npm ci || npm install && npx playwright install chromium
./run-trial.sh 1        # one run: a fresh copy of starter/, the agent, then Foreman
```

The Terraform tests use `mock_provider "aws"`: no AWS account, nothing is created. Each run is written to `runs/run-N/` (not committed).
