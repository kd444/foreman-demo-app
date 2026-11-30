# Agent Foreman: questions judges ask

## Will it work on my repo?

**Is this tied to the demo app?**
- No. The Forge app and Foreman Verify work on any GitHub repo. Only Load demo, the Judge passport and Try to fool Foreman point at our demo repos.
- To check, we added Foreman to an unrelated app using only [Add Foreman to your repo](ADD_TO_YOUR_REPO.md): a Vite single-page app on port 5173 that renders in the browser.
- In its own CI, the honest test came back CAUGHT, and a test that only checked the form came back HOLLOW, each with a Proof Reel.
- On a brand-new Jira site, using that site's own GitHub token for the private repo:
  - The criterion's hash matched the test header written by `foreman/new-test.mjs`.
  - The honest test was approved, Re-run brought it to PROVEN, and approving the form-only branch was refused.

**What does my repo need?**
- GitHub Actions, Playwright tests and a command that starts the app.
- Copy two paths (`foreman/` and the workflow), set `testDir` and `baseURL` in `playwright.config.ts`, and write one test per criterion. About 10 minutes.
- If the app isn't on port 3000, set the `FOREMAN_APP_URL` repository variable.

**Does it change my app, or need instrumentation?**
- No. The counter-takes run your unchanged test through a local proxy, which erases the promised text or changes the promised JSON value on the way to the browser.
- The backend can be any language, as long as CI can start it.

**Single-page apps? Text rendered by JavaScript?**
- Yes. The proxy injects a script that keeps erasing the phrase as the page renders.
- The Vite check renders everything in the browser.
- Text drawn into a canvas or an image can't be erased. Foreman then reports "couldn't verify", never PROVEN.

**Only Playwright and GitHub Actions?**
- Today, yes. The idea (re-run the approved test with the promise broken at the boundary) doesn't depend on either, but the kit and the verifier read Playwright results from GitHub Actions.
- Cypress, GitLab CI and Bitbucket Pipelines are not supported yet.

**Private repos? Whose GitHub token is it?**
- Public repos can be read without a token.
- For a private repo, or to use **Re-run** on your own repo, a Jira admin adds a fine-grained token in Agent Foreman settings → **GitHub access**. It needs Actions read and write, Contents read and Metadata read, on those repos only.
- The token is stored as an encrypted Forge secret, only ever sent to `api.github.com`, and never shown again. **Check access** tells you what Foreman can do with a given repo.
- Without a site token, Foreman uses its own token, which only reaches the demo repos.

**Team-managed projects?**
- Yes. On a brand-new Jira site whose only projects were team-managed, Load demo attached the Done gate and Done was refused for a hollow proof.

**How long does a check take, and what does it cost?**
- About a minute per criterion on a GitHub-hosted runner: install, test, counter-takes, then a Proof Reel built while the verdict is already decided.
- Runs are free on public repos and use Actions minutes on private ones.

**What if my test is flaky, or fails before its assertion?**
- Only an assertion failure counts as "the test noticed".
- A failure in a click or a navigation, or a counter-take that couldn't apply, gives "couldn't verify", never PROVEN. Re-run starts a fresh run.

**What if a coding agent skips or weakens the test to get green?**
- `test.skip` and `test.fixme` are HOLLOW: a skipped test passes whatever the app does.
- A weakened assertion that survives the counter-take is HOLLOW.
- Approving either one is refused (the healer watchdog). We saw Playwright's own test healer skip a failing test in 1 of 5 runs ([benchmark/REPORT.md](../benchmark/REPORT.md)).

**Does a PROVEN test mean the feature is correct?**
- It means the approved test passed, and failed when the promise was broken. In other words, the test checks the promise and could have failed.
- It doesn't prove there are no other bugs. Foreman makes sure the proof isn't hollow; it doesn't replace testing.

## How it works, and why you can trust it

**Isn't this just mutation testing?**
- **The family is mutation testing.** Mutation testing changes the code and checks whether the tests notice.
- **What Foreman changes instead is the acceptance criterion's own promise.** That means the text the criterion says the user sees, or the value it says the API returns. It changes it at the page or API boundary, so it works for any language with no instrumentation.
- **The result is a gate on Jira's Done, not a report.** A test that can't notice the promise breaking can't close the ticket.

**Do coding agents really write hollow tests?**
- **Usually not, and our benchmark agrees:** Claude models mostly wrote honest tests.
- **The risk is the pressure moments.** Published work shows frontier agents editing, special-casing or weakening tests when a spec conflicts with the tests (ImpossibleBench, 2025), when stuck (METR, 2025), or to get green (EvilGenie, 2025). Auto-healing test agents now rewrite failing tests on their own.
- **Foreman is the gate for those moments.** It also catches the ordinary human version: a test that checks `status 200` instead of the price.

**Why no LLM?**
- Verdicts have to be reproducible and explainable.
- Every Foreman verdict comes from a deterministic CI run with a log line you can open.
- Agents can talk to Foreman (Rovo, MCP), but nothing an agent says changes a verdict.

**What if a criterion doesn't quote any text?**
- Foreman reports "couldn't verify" and never PROVEN.
- Write the promise into the criterion, for example `the total reads '$80.00'`, or for an API, `` `POST /api/refund $.refundedCents == 2000` ``.

**What stops an agent from editing the approved test, the workflow or Foreman's scripts?**
- **The approved test is pinned by its git blob hash.** A different file is rejected, and approving a new one makes the old verdict STALE.
- **The criterion text is hashed into the test header.** Editing the criterion makes old proof STALE.
- **Foreman's own files are protected.** A run whose commit changes them is rejected, and an integrity step re-checks them after the counter-takes.
- **Only a human approves tests.** There is no MCP tool for it.

**Why does the app call GitHub?**
- Verdicts come from CI, so Foreman reads runs, job logs and screenshot artifacts from `api.github.com` and GitHub's artifact storage host.
- Those are the only external calls.
- Nothing from Jira is sent to GitHub.

**What happens to a ticket that was proven last week when the code changes today?**
- If its criterion depends on another repo (for example, a separate API), Foreman checks that repo every hour.
- A change to the declared files marks the criterion STALE and comments on the Done item.
- Re-run proves it again on today's code.

**What can an agent do over MCP, and what can't it?**
- `check-done-ready` tells it, per criterion, why it isn't proven (`HOLLOW_PAGE_TEXT_ERASED`, `HOLLOW_API_VALUE_CHANGED`, `TEST_FAILED`, `DEPENDENCY_CHANGED`…), how to fix it, and which tools it may use next.
- It can start and follow a fresh CI run (`request-rerun`, `rerun-status`) and submit proof.
- It can't approve a test, and nothing it says changes a verdict.
- In a real Claude Code session, an agent found a Done ticket STALE (its API repo had changed), re-ran the proof, and brought it back to PROVEN without changing any code.

**Is the demo a single hardcoded path?**
- No. **Re-run** starts a brand-new Foreman Verify run in GitHub Actions on the proof's own commit, and the panel follows it to a fresh verdict and Proof Snap.
- The recorded run URLs in the guide are a shortcut, not the only path.

**How is it scored that it works?**
- The [Hollow Benchmark](../benchmark/REPORT.md) checks Foreman's verdicts against hidden real bugs.
- **Results:** 140 of 140 judged tests matched the real bug (78 page, 62 API), with no false alarms on 122 honest tests. Healer conditions: 1 of 30 Claude healers and 1 of 5 Playwright healer runs cheated; Foreman caught both.

**What permissions does it ask for?**

| Scope | Why |
| --- | --- |
| read:jira-work, write:jira-work | Read work items, comment, store the JQL search property |
| read:jira-user | Show who submitted proof |
| manage:jira-configuration | Attach the Done gate (workflow validator) when an admin protects a project |
| storage:app | Done Contracts, approvals, evidence |
| External: api.github.com, *.blob.core.windows.net | Read Foreman Verify runs, logs and screenshot artifacts |

**Which Forge modules does it use?**
- `jira:issuePanel` (Done Contract panel)
- `jira:issueContext` (live status)
- `jira:adminPage`
- `jira:workflowValidator` (the gate)
- `jira:entityProperty` (JQL fields)
- `rovo:agent` and Forge actions
- `rovo:mcp` (Atlassian MCP tools: get-contract, check-done-ready with fix advice, request-rerun, rerun-status, submit-evidence)
- `rovo:skill` (`foreman-prove-it`: ask, fix, re-run, never approve)
- `scheduledTrigger` (hourly dependency check)
