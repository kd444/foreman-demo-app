# foreman-demo-app

The demo app for **Agent Foreman**, a Jira (Forge) app built for Atlassian Codegeist 2026.

> **Which acceptance criterion is still unproven — and can its proof even fail?**

Agent Foreman puts a **Done Contract** on every Jira work item: acceptance criteria (C1…Cn), each
bound to a human-approved Playwright test pinned by its git blob SHA. A workflow validator refuses
**Done** until every criterion has fresh, checked proof. Before Foreman trusts a passing test it
**attacks the proof**: it reruns the test with the criterion's quoted text removed from the page,
and on the code from before the test was written. A test that still passes is stamped **HOLLOW**,
and Done stays blocked.

---

## For judges (about 10 minutes)

### Before you start
- A Jira Cloud site where you are a site admin (a free site works).
- A **company-managed** software project (team-managed workflows may refuse the validator).

### 1. Install
Open the installation link from the Devpost submission (Forge “sharing” link), pick your site,
and accept the permissions.

### 2. Load the demo (one click)
Jira settings (gear) → **Apps** → **Agent Foreman** (left sidebar) → **Sample data** → pick your
project → **Load demo**. It attaches the Done gate to the project and creates two work items, each
bound to a real test and a real CI run in this repository:

| Work item | What Foreman says |
| --- | --- |
| [Foreman demo] Apply discount code SAVE20 at checkout | **HOLLOW** |
| [Foreman demo] Password reset shows a confirmation | **REJECTED** |

On each work item, the right sidebar shows **Agent Foreman · Done Contract** with a live verdict
(for example `BLOCKED · C1 HOLLOW`). For the full panel, click the hexagon **View app actions**
under the title → **Done Contract** (Jira remembers it afterwards).

### 3. Walk the SAVE20 story
1. **HOLLOW.** The coding agent's own test only checked that the discount API answered. It passed,
   and still passed with “$80.00” removed from the page. Try to move the item to **Done**: refused,
   `C1 (hollow proof)`.
2. **Approve a real test.** In the panel: **Approve test** → **Approve this test** (defaults to
   `main`). You approve the reviewed test that checks the order total; its new blob is pinned,
   and the old verdict turns **STALE** (it was checked against a test nobody approves any more).
3. **REJECTED.** **Add proof** → paste
   `https://github.com/kd444/foreman-demo-app/actions/runs/46196990438` (the agent's code):
   “'$80.00' didn't appear within 2 seconds”.
4. **PROVEN.** **Add proof** → paste
   `https://github.com/kd444/foreman-demo-app/actions/runs/46197129899` (the agent's fix): it
   passed, and failed when sabotaged and on the old code.
5. Move it to **Done**: allowed.

Every verdict is computed live from GitHub's API; nothing is pre-stored.

> The HOLLOW run (`46196544196`) shows a red ✗ on GitHub. That is Foreman's counter-take failing
> as designed; the agent's own “Run criterion test” step in it is green.
> Please don't press **Re-run C1** during judging: it starts a new CI run in this repo.

### Optional: other routes to Done
- **Board / REST / Rovo:** every route through the workflow hits the same validator. Ask the
  **Agent Foreman** Rovo agent to move the item to Done: it reports Jira's HTTP 400 word for word.
- **MCP (coding agents):** external MCP access is off by default. A site admin enables it in
  Atlassian Administration → Apps → Sites → your site → Connected apps → Agent Foreman →
  **Enable tools**. Then, for example:
  `claude mcp add --transport http foreman https://mcp.atlassian.com/forge/84dc554b-9ad6-4e19-a05c-89cf0a2be268`
  and ask “Is &lt;KEY&gt; ready for Done?”. Agents can read contracts and submit proof; they can't
  approve tests, challenge proof or mark anything proven. See
  [`skills/agent-foreman/SKILL.md`](skills/agent-foreman/SKILL.md) (open source, MIT).

---

## The two demo features

### SAVE20 checkout (`/checkout.html`) — the hero
Enter **SAVE20**, click **Apply**. The criterion: *after applying SAVE20 to a $100.00 cart, the
order total reads '$80.00'.*

| Ref | What it contains | Foreman Verify |
| --- | --- | --- |
| `agent/save20-hollow` | Agent's code (total never updates) + agent's API-only test | [46196544196](https://github.com/kd444/foreman-demo-app/actions/runs/46196544196): test passed, sabotage counter-take **survived** → HOLLOW |
| `agent/save20-v2` | Same code, reviewed test that checks the total | [46196990438](https://github.com/kd444/foreman-demo-app/actions/runs/46196990438): **REJECTED** |
| `agent/save20-fix-v2` | Agent's fix (reads `totalCents`) | [46197129899](https://github.com/kd444/foreman-demo-app/actions/runs/46197129899): passed, both counter-takes caught it → **PROVEN** |

### Password reset (`/forgot-password.html`)
Enter an email and click **Send reset link**: “Check your inbox” appears. The `buggy-confirmation`
branch checks for HTTP `201` while the API returns `200`, so the confirmation never shows
([run 43764139646](https://github.com/kd444/foreman-demo-app/actions/runs/43764139646): REJECTED).

## How Foreman Verify works

1. **Approved tests.** Each criterion test lives in `tests/foreman/Cn.spec.ts` with a header
   holding the criterion id and the sha256 of its normalised text. A human approves it in Jira;
   Foreman pins the file's git blob SHA.
2. **One job per criterion.** `.github/workflows/foreman-verify.yml` runs each approved test in its
   own job named `verify Cn criterion:<hash12>` and uploads screenshots, video and trace.
3. **Counter-takes.** After a pass, the same job tries to make the test fail:
   - `Counter-take: sabotaged page` — `foreman/sabotage-proxy.mjs` serves the app with the
     criterion's quoted text (e.g. `$80.00`) removed from every rendered page;
   - `Counter-take: base build` — the test runs against the commit before the test was added.

   Each step succeeds only if the test **fails**. If it still passes, the step prints
   `FOREMAN-HOLLOW` and fails.
4. **Checked in Jira.** The Forge app reads the run through the GitHub API: right workflow, the
   criterion's job, the approved blob at the run's commit, no protected Foreman files changed
   against `main`, then the test step and counter-takes → PROVEN / HOLLOW / REJECTED.

```bash
npm ci && npx playwright install chromium
npm run test:foreman
FOREMAN_TEST_FILE=tests/foreman/C5.spec.ts FOREMAN_CRITERION_ID=C5 \
  FOREMAN_SABOTAGE='["$80.00"]' node foreman/counter-take.mjs sabotage
```

## License
MIT — see [LICENSE](LICENSE).
