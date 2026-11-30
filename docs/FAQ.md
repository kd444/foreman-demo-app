# Agent Foreman: questions judges ask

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
- **Results:** 78 of 78 on the page and 62 of 62 on API promises, with no false alarms on honest tests.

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
