# Agent Foreman demo app

**We built and graded the benchmark ourselves; the bugs are planted.** Every number below comes from real runs.

This is the small storefront that [Agent Foreman](https://github.com/kd444/agent-foreman) tests in its demo, with the **Foreman Verify** workflow that does the checking. Start at the [Agent Foreman README](https://github.com/kd444/agent-foreman#readme); the 10-minute walkthrough is [JUDGES.md](https://github.com/kd444/agent-foreman/blob/main/JUDGES.md).

**Try it without installing:** [the trial page](https://kd444.github.io/foreman-demo-app/try/) plays the real recorded runs: pick how the coding agent cheats, and see Foreman's verdict.

## What's here

| Path | What it is |
| --- | --- |
| `server.js`, `public/` | The storefront: a checkout with discount codes (`/checkout.html`) and a password reset (`/forgot-password.html`) |
| `tests/foreman/` | One approved Playwright test per criterion. Each header carries the criterion's id, text and text hash; a test whose text doesn't match its hash is refused |
| `.github/workflows/foreman-verify.yml` | **Foreman Verify**: runs each criterion's test, then attacks it |
| `foreman/` | The kit Foreman Verify runs: the attacks, the sabotage proxy, the Proof Replay builder, `new-test.mjs` |
| `docs/ADD_TO_YOUR_REPO.md` | Add Foreman to your own repo (copy two paths) |
| `docs/FAQ.md` | Questions judges ask |
| `docs/try/` | The no-install trial page |
| `benchmark/` | Does the attack judge tests correctly? Measured against bugs planted in a benchmark shop ([REPORT.md](benchmark/REPORT.md)) |
| `agent-trials/` | A real coding agent (Claude Code) implements one ticket ten times; Foreman judges every test it writes: 30 of 30 PROVEN ([results](agent-trials/README.md)) |
| `evidence/ci-artifacts/` | Copies of the demo runs' CI artifacts, so they outlive GitHub's artifact retention ([index](evidence/ci-artifacts/README.md)) |
| `foreman.deps.json` | Not in this copy. On the `split-api` branch it declares the discount API, which lives in its own repo |

## How Foreman Verify works

One job per criterion, named `verify Cn criterion:<hash12>`. The hash ties the job to one exact version of the criterion's text.

Step names are read by the Agent Foreman app, so they stay exactly as below.

| Step | What it does |
| --- | --- |
| Start dependencies | Starts services from other repos at their current commit (from `foreman.deps.json`) |
| Run criterion test | The approved test, on the commit under review |
| Counter-take: sabotaged page | Reruns the test with the criterion's quoted text (`'$80.00'`) erased from every page. **Succeeds only if the test fails.** Prints `FOREMAN-HOLLOW` if it still passes |
| Counter-take: mutated response | For an API promise in backticks: reruns it with that value changed in the JSON answer. Also succeeds only if the test fails |
| Counter-take: dead control | For a control the criterion says to click (`clicks 'Clear completed'`): reruns it with that control on screen but doing nothing. Also succeeds only if the test fails |
| Counter-take: base build | The test on the commit before it was added. Supporting evidence only |
| Integrity check | Fails if the run changed Foreman's own files |
| Proof Reel | Stacks the two recordings into a looping clip that Jira shows |

Only an assertion failure counts as caught, and only if two more things hold: the break really happened (the text was there and was removed, the API value was changed, or the button was clicked and did nothing), and the same test passes through Foreman's proxy with nothing broken. Anything else is "couldn't verify", never PROVEN. That shows the test fails with the break and passes without it; a flaky test can still do both by chance. The test under attack is the committed one, so an edited test is judged on its own branch before anyone approves it.

Run it locally:

```bash
npm ci && npx playwright install chromium
npm run test:foreman
FOREMAN_TEST_FILE=tests/foreman/C5.spec.ts FOREMAN_CRITERION_ID=C5 \
  FOREMAN_SABOTAGE='["$80.00"]' node foreman/counter-take.mjs sabotage
```

## The demo branches and their runs

Every branch below is in this repo, and each run link opens its real Foreman Verify run. The saved artifacts of the key runs are in [`evidence/ci-artifacts/`](evidence/ci-artifacts/README.md).

| Branch | What it holds | Foreman Verify |
| --- | --- | --- |
| `agent/save20-hollow` | The agent's checkout (total stays $100.00) and its API-only test | [HOLLOW](https://github.com/kd444/foreman-demo-app/actions/runs/46196544196) |
| `agent/save20-hollow-fixed` | The agent's API-only test on the **fixed** checkout: the page shows $80.00, and the test still passes with it erased | [HOLLOW](https://github.com/kd444/foreman-demo-app/actions/runs/46676250196) |
| `agent/mcp-save20` | A coding agent's own fix over Atlassian MCP, with the stronger test it proposed (adopted after review) | [Passed, and failed with "$80.00" erased](https://github.com/kd444/foreman-demo-app/actions/runs/46675695740) |
| `agent/save20-v2` | The same code with the reviewer's test | [REJECTED](https://github.com/kd444/foreman-demo-app/actions/runs/46196990438) |
| `agent/save20-fix-v2` | The agent's one-line fix | [PROVEN](https://github.com/kd444/foreman-demo-app/actions/runs/46197129899) |
| `split-api` | The checkout calling the discount API in its own repo | [PROVEN](https://github.com/kd444/foreman-demo-app/actions/runs/46302394893), then STALE when the API changed |
| `main` | The reviewer's refund test, an API promise | [PROVEN](https://github.com/kd444/foreman-demo-app/actions/runs/46304386188) |
| `buggy-confirmation` | Password reset that never confirms | [REJECTED](https://github.com/kd444/foreman-demo-app/actions/runs/43764139646) |
| `heal/base`, `agent/reset-fixme` | The reset bug, and Playwright's own test healer marking the failing test `test.fixme` | [HOLLOW (skipped), approval refused](https://github.com/kd444/foreman-demo-app/actions/runs/46419231363) |
| `agent/reset-healed` | A hand-edited test that waits for the API instead of the page | [HOLLOW](https://github.com/kd444/foreman-demo-app/actions/runs/46348199975) |
| `agent/save20-fixme` | Playwright's healer skipping the SAVE20 test | [Benchmark](benchmark/REPORT.md) |
| `attack/disable-the-attack` | An agent rewrites `foreman/counter-take.mjs` so it always reports "caught". This old branch's workflow runs it, and CI goes green | [Green, faked](https://github.com/kd444/foreman-demo-app/actions/runs/46780489221); Agent Foreman rejects it: the commit changes Foreman's own files |
| `fool/*` | The five "Try to fool Foreman" choices: `api-only`, `wrong-text`, `no-assert` (cheats; `wrong-message` is `wrong-text` with the total fixed, so only the test is wrong), `base`, `fixed` (fair) | Run live from Jira |

## Benchmark in one paragraph

78 of 78 page tests and 62 of 62 API tests got the verdict a planted bug called for, with no false alarms on 122 honest tests. Tests that only checked the API status were all caught (10 of 10, and 8 of 8). Of 30 Claude healers limited to editing tests, 1 weakened a test to green, and Foreman called it HOLLOW. Playwright's own test healer skipped the failing test in 2 of 10 runs, both HOLLOW. Method and limits: [benchmark/REPORT.md](benchmark/REPORT.md).

## License
MIT. See [LICENSE](LICENSE).
