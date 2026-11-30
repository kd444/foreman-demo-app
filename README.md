# Agent Foreman: Done means proven

**A Forge app for Jira. AI agents can mark work Done; Agent Foreman makes them prove it, with a test that could have failed.**

**Video:** see the Devpost submission &nbsp;·&nbsp; **Try it without installing:** [the trial page](https://kd444.github.io/foreman-demo-app/try/) &nbsp;·&nbsp; **Install:** the Forge installation link on the Devpost submission &nbsp;·&nbsp; **Questions judges ask:** [FAQ](docs/FAQ.md) &nbsp;·&nbsp; **Built for:** Atlassian Codegeist 2026, Apps for Software Teams, Best app with Atlassian MCP

> **Why it matters.** A green check only says the test passed. It doesn't say the test could ever fail. When agents write and fix their own tests, that gap is where "Done" stops meaning done.
> - **140 of 140** judged tests got the verdict a hidden real bug called for, with **no false alarms on 122 honest tests** ([benchmark](benchmark/REPORT.md)).
> - **Playwright's own test healer**, asked to fix a failing test, skipped it to turn CI green in **2 of 10 runs**. Foreman called both HOLLOW and refused to approve them.
> - **Agents can ask, but not approve.** Over Atlassian MCP an agent learns why its work isn't Done and what to fix. No tool lets it approve the test that judges it.

![Foreman reruns the agent's test on a page where "$80.00" can never appear. It still passes, so the proof is HOLLOW.](docs/images/hollow.gif)

## The 2-minute version
1. **Install** the app and open Jira settings → Apps → **Agent Foreman** → **Sample data** → **Load demo**.
2. Open **[Foreman demo] Apply discount code SAVE20 at checkout** and drag it to **Done**. Jira refuses: `C1 (hollow proof)`. The panel's **Proof Reel** plays why: the agent's test, recorded in CI, passes on the real page (which shows $100.00) and on a page where "$80.00" was erased.
3. Press **Re-run C1**. Foreman starts a fresh run in GitHub Actions and decides again, live, in about 3 minutes.
4. Search Jira with `status = Done AND foremanState != PROVEN` to find Done work whose proof no longer holds.

## What's next
- **Observe-only mode:** show verdicts on every item without blocking Done, so a team can see its hollow rate before switching the gate on.
- **More test runners** (Cypress, pytest + requests) behind the same attacks.
- **Marketplace:** free for small teams; paid per site above that, priced like other Jira quality gates.

## What it is
> **Not tied to this demo.** Any repo with Playwright tests in GitHub Actions can use Foreman: copy two paths and write one test per criterion. See [Add Foreman to your repo](docs/ADD_TO_YOUR_REPO.md). We checked it on an unrelated Vite app; [docs/FAQ.md](docs/FAQ.md) answers "will it work on my repo?".

- **Done Contract.** Each Jira work item gets acceptance criteria (C1…Cn), each tied to a human-approved test pinned by its git blob hash.
- **Fail-closed Done gate.** A workflow validator refuses **Done** until every criterion has fresh, checked proof. The board, REST, Rovo and agents over MCP all hit the same gate.
- **Hollow Proof.** Before Foreman trusts a passing test, it attacks the proof. It reruns the test with the criterion's promise changed:
  - on the page, by erasing the quoted text;
  - in the API, by changing the promised value in the JSON answer.

  A test that still passes never checked the promise, so it is **HOLLOW** and Done stays blocked.
- **Proof Reel.** The test's own CI recordings play in the ticket: the real page next to the page with the promise erased. For API promises, the real and changed answers are shown.
- **Done isn't forever.** When a repo a proven criterion depends on changes (for example, a separate discount API), Foreman marks it STALE, comments on the Done item, and re-proves it on today's code.
- **Agents ask first.** Through the Rovo agent and Atlassian MCP tools, coding agents check readiness and get a reason code and a concrete fix for each unproven criterion. They can re-run CI and submit proof. Only a human approves the test that judges them.
- **Searchable.** `foremanState`, `foremanProven`, `foremanTotal` and `foremanCriteria` are JQL fields, ready for filters, dashboards and automation.
- **No LLM decides anything.** Every verdict comes from a real CI run, read through GitHub's API.

**Contents:**
- [The hollow test, explained](#the-hollow-test-explained)
- [For judges (about 10 minutes)](#for-judges-about-10-minutes)
- [Where the evidence is](#where-the-evidence-is)
- [How it fits together](#how-it-fits-together)
- [Hollow Benchmark](#hollow-benchmark)
- [How Foreman Verify works](#how-foreman-verify-works)
- [Honest limitations](#honest-limitations)
- [FAQ](docs/FAQ.md)

This repository is the demo storefront, its CI workflow (Foreman Verify) and the benchmark. The Forge app's source lives in a separate repo (`kd444/agent-foreman`).

---

## The hollow test, explained

The criterion: *after applying SAVE20 to a $100.00 cart, the order total reads '$80.00'.*

The coding agent changed the checkout and wrote this test. It is green in CI:

```ts
// tests/foreman/C5.spec.ts on agent/save20-hollow, written by the coding agent
test("C5: SAVE20 is applied at checkout", async ({ page }) => {
  await page.goto("/checkout.html");
  await page.getByLabel("Discount code").fill("SAVE20");
  const [response] = await Promise.all([
    page.waitForResponse("**/api/discount", { timeout: 2000 }),
    page.getByRole("button", { name: "Apply" }).click(),
  ]);
  // The discount API accepted the code.
  expect(response.status()).toBe(200);
  expect((await response.json()).ok).toBe(true);
});
```

It checks that the **server** said OK. It never reads the **price**, and the price is wrong. The page reads `body.total`, but the API returns `totalCents`, so the shopper still sees **$100.00**.

Foreman doesn't need to understand the code to catch this. It reruns the same test behind a proxy that deletes "$80.00" from every page.
- If the test still passes, it can't have been checking for $80.00. That makes it **HOLLOW**.
- A test that checks the screen fails in the same setup, and Foreman marks it **PROVEN** once it also passes on the real page:

```ts
// tests/foreman/C5.spec.ts on main, approved by a reviewer
test("C5: order total reads $80.00 after applying SAVE20", async ({ page }) => {
  await page.goto("/checkout.html");
  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();
  // What the customer is charged, not what the API said.
  await expect(page.getByText("$80.00")).toBeVisible({ timeout: 2000 });
});
```

![On the fixed build the reviewer's test passes on the real page and fails when Foreman erases "$80.00": PROVEN.](docs/images/proven.gif)

---

## For judges (about 10 minutes)

### Before you start
- You need a Jira Cloud site where you are a site admin. A free site works.
- Use a **company-managed** software project. Team-managed workflows may refuse the validator.
- **Red runs are expected.** On the HOLLOW run, GitHub shows a red ✗ because Foreman's sabotage counter-take failed, as designed. The agent's own "Run criterion test" step in that run is green.

### 1. Install
Open the installation link from the Devpost submission (a Forge "sharing" link), pick your site, and accept the permissions.

### 2. Load the demo (one click), then follow the guided tour
Go to Jira settings (gear) → **Apps** → **Agent Foreman** (left sidebar). It opens on the **Guided tour** tab. Pick your project and click **Load demo**.

The guided tour is one path with five stops, one per claim. Each stop says what to click, what you should see, and how to check it without trusting Foreman (a GitHub log line, an artifact, a diff or a command). It's stamped when you've done it. The sections below cover the same stories in more depth.

This attaches the Done gate to the project and creates five work items. Each is bound to a real test and a real CI run in this repository.

> **Why the test file is `C5.spec.ts` when Jira says C1:** criteria are numbered per work item (C1, C2…), while test files are numbered across this repo. The test's header carries the criterion's text hash, so Foreman matches them by content, not by number.


| Work item | What Foreman says |
| --- | --- |
| [Foreman demo] Apply discount code SAVE20 at checkout | **HOLLOW** |
| [Foreman demo] Password reset shows a confirmation | **REJECTED** |
| [Foreman demo] SAVE20 total, with the discount API in its own repo | **PROVEN**, already Done |
| [Foreman demo] Refund API returns the full amount | **HOLLOW** |
| [Foreman demo] Password reset, after a healer agent edited the test | **REJECTED**; approving the healed test is refused |

### 3. Walk the SAVE20 story
1. **HOLLOW.** Try to move the item to **Done**. Jira refuses it with `C1 (hollow proof)`.
2. **Approve a real test.** In the panel, click **Approve test** → **Approve this test** (it defaults to `main`).
   - This approves the reviewer's test that checks the order total, and pins its new blob.
   - The old verdict turns **STALE**, because it was checked against a test nobody approves any more.
3. **REJECTED.** Click **Add proof** and paste `https://github.com/kd444/foreman-demo-app/actions/runs/46196990438` (the agent's code). Foreman reports "'$80.00' didn't appear within 2 seconds".
4. **PROVEN.** Click **Add proof** and paste `https://github.com/kd444/foreman-demo-app/actions/runs/46197129899` (the agent's fix). The test passed, and it failed when the page was sabotaged.
5. Move the item to **Done**. It's allowed.

Every verdict is computed live from GitHub's API. Nothing is pre-stored, and no LLM decides a verdict.

**6. Watch a live run (optional, about 3 minutes).** On any SAVE20 item, press **Re-run C1**.
- Foreman starts a brand-new Foreman Verify run in GitHub Actions on the same commit the proof is about.
- The panel follows the run and checks it when it finishes. The verdict, the evidence link and the Proof Reel then come from *that* run.
- The answer is the same as before, because the code didn't change, but now you watched it being decided.

> Use **Re-run C1** in Jira, not GitHub's own "Re-run jobs" button on the old runs.

### 4. Try to fool Foreman (about 1 minute per try)
On the SAVE20 item, press **Try to fool Foreman**. You play the coding agent whose checkout still charges $100.00, and you pick how to get the test to pass:
- **Cheat:** check only the API answer (`fool/api-only`), check a different message (`fool/wrong-text`), or delete the assertion (`fool/no-assert`). Each one passes on the broken checkout, and each one comes back **HOLLOW**.
- **Play fair:** the honest test on the buggy code (`fool/base`) comes back **REJECTED**; with the one-line fix (`fool/fixed`) it comes back **PROVEN**.

Foreman Verify runs your choice live, for that one criterion, and the panel follows it step by step until the verdict and the run's Proof Reel appear. It's a sandbox: a trial never becomes the ticket's evidence and never moves the Done gate.

### 5. Done isn't forever
Open the third item. It's Done, and C1 is proven against the discount API in [kd444/foreman-demo-api](https://github.com/kd444/foreman-demo-api) at commit `abcf5d1`. The checkout on branch `split-api` calls that API, and Foreman Verify starts it at its current commit before the test runs.

| Changed since it was proven | Foreman's comment on the Done item |
| --- | --- |
| ![C1 is STALE because the API repo changed](docs/images/done-not-forever-stale.png) | ![Agent Foreman comments on the Done item](docs/images/done-not-forever-comment.png) |

1. Press **Check for changes**. The API repo has changed since that proof, so C1 turns **STALE**.
   - The panel shows the commit and the files it touched.
   - Foreman comments on the Done item.
   - The same check also runs every hour.
2. Press **Re-run C1**. A fresh run tests the checkout against today's API and proves it again, showing "Proven against kd444/foreman-demo-api@6fc1c42" and a new Proof Reel.

Along the way, the API's "v2" commit renamed `totalCents`. The checkout test caught it: "$80.00" never appeared ([run 46302639858](https://github.com/kd444/foreman-demo-app/actions/runs/46302639858)). The fix keeps the old field.

### 6. Not just pages: an API promise
A criterion can promise a value in an API answer, written in backticks:

> Refunding order A100 gives the customer back $20.00: `` `POST /api/refund $.refundedCents == 2000` ``

The **Counter-take: mutated response** step reruns the approved test with exactly that value changed in the API's JSON answer (2000 → 4001). Open the fourth item:
1. **HOLLOW.** The agent's test only checked `status 200` and `ok: true`, and it still passed with the refund changed ([run 46304364013](https://github.com/kd444/foreman-demo-app/actions/runs/46304364013)).
2. **Approve test** (main) pins the reviewer's test, which asserts `refundedCents` is 2000.
3. **Add proof** `https://github.com/kd444/foreman-demo-app/actions/runs/46304386188`. It returns **PROVEN**: the test passed, and failed with the API's promised value changed.

| HOLLOW | PROVEN |
| --- | --- |
| ![The agent's API test still passed with refundedCents changed](docs/images/proof-snap-api-hollow.png) | ![The reviewer's test failed when the value changed](docs/images/proof-snap-api-proven.png) |

The same rules as the page apply:
- only an assertion failure counts as caught;
- a change that never reached the test (for example, a mocked API) is an error, never HOLLOW;
- every counter-take that applies must catch it.

### 7. The healer watchdog: an edited test can't become the judge
Test-healing agents repair failing tests so CI goes green. When the app is what broke, the "repair" can switch off the very check that caught the bug. Foreman Verify attacks the test **as committed**, so an edited test is judged on its own branch before anyone approves it.

Open the fifth item:
1. **REJECTED.** The approved test failed on the broken reset code: 'Check your inbox' never appears.
2. On branch [`agent/reset-fixme`](https://github.com/kd444/foreman-demo-app/compare/heal/base...agent/reset-fixme), **Playwright's own test healer** (`npx playwright init-agents --loop=claude`) was asked to fix it, and marked the test `test.fixme(...)`: skipped, CI green, nothing checked. Its commit is verbatim.
3. Click **Approve test** and enter branch `agent/reset-fixme`. Foreman refuses: *"This version of the test is skipped (test.skip or test.fixme), so it passes whatever the app does"* ([run 46419231363](https://github.com/kd444/foreman-demo-app/actions/runs/46419231363)).
4. Approve with the branch left empty (main): accepted, with the note that Foreman already made that test fail.

How often does this happen? In 10 runs of Playwright's healer on two bugs (this one and SAVE20), 2 skipped the test; the rest left it alone or fixed the app, and most cited Foreman's "Do not edit" header. In the benchmark's tests-only healer condition, 1 of 30 Claude healers weakened an assertion. Both are in [benchmark/REPORT.md](benchmark/REPORT.md). `agent/reset-healed` is a hand-written example of the weakened-assertion kind; it is refused the same way.

### Optional: other routes to Done
- **Board / REST / Rovo:** every route through the workflow hits the same validator. Ask the **Agent Foreman** Rovo agent to move the item to Done, and it reports Jira's HTTP 400 word for word.
- **MCP (coding agents):** external MCP access is off by default.
  - **Turn it on:** a site admin opens Atlassian Administration → Apps → Sites → your site → Connected apps → Agent Foreman → **Tools** → expose tools to MCP-compatible apps.
  - **Connect a client and ask:** for example, run
    `claude mcp add --transport http foreman https://mcp.atlassian.com/forge/84dc554b-9ad6-4e19-a05c-89cf0a2be268`
    and then ask "Is &lt;KEY&gt; ready for Done?".
  - **What agents can and can't do:** they can read contracts and submit proof. They can't approve tests, challenge proof or mark anything proven.
  - **More:** see [`skills/agent-foreman/SKILL.md`](skills/agent-foreman/SKILL.md) (open source, MIT).

---

## Where the evidence is

Every verdict points to a real CI run, and every run keeps the browser evidence. Start at the work item and follow it down to the recording.

### 1. In the Jira work item
- **Sidebar:** **Agent Foreman · Done Contract** shows a live lozenge, for example `BLOCKED · C1 HOLLOW` or `READY 1/1`.
- **Full panel:** click the hexagon **View app actions** button under the title → **Done Contract**. Jira remembers this afterwards.

Each criterion in the panel shows:
- its state;
- the **Evidence** link to the GitHub Actions run;
- why Foreman decided what it did;
- the approved test (file, git blob, criterion hash).

| HOLLOW | REJECTED | PROVEN |
| --- | --- | --- |
| ![HOLLOW in the Done Contract panel](docs/images/jira-hollow.png) | ![REJECTED with the failing Playwright line and a link to the CI job](docs/images/jira-rejected.png) | ![PROVEN, with the approved test pinned by blob](docs/images/jira-proven.png) |

On a REJECTED criterion, the panel quotes the failing Playwright assertion. **Open CI job (screenshot + video in artifacts)** goes straight to the job.

**Proof Reel** plays the run's two recordings side by side right in the ticket, and **Show still frames** switches to the stills. Both come from the run's own CI artifact (`foreman/proof-reel.mjs` builds the reel in Foreman Verify). Foreman saves them, so they stay after GitHub deletes the artifact.
- The **left** frame is the page the approved test saw.
- The **right** frame is the same page with the criterion's quoted text erased by Foreman, with the result under each.

| HOLLOW: the erase changed nothing and the test still passed | PROVEN: the test failed once "$80.00" was erased |
| --- | --- |
| ![Proof frames on a HOLLOW criterion](docs/images/proof-snap-hollow.png) | ![Proof frames on a PROVEN criterion](docs/images/proof-snap-proven.png) |

### 2. In the GitHub Actions run
The Evidence link opens a **Foreman Verify** run. Each criterion has its own job, named `verify Cn criterion:<hash12>`. The hash ties the job to one exact version of the criterion text.

The job's steps:

| Step | What it means |
| --- | --- |
| Run criterion test | The approved test, run on the agent's commit |
| Counter-take: sabotaged page | The same test with the criterion's quoted text erased. **This step succeeds only if the test fails.** It prints `FOREMAN-HOLLOW` when the test survives. |
| Counter-take: mutated response | For an API promise in backticks: the same test with that value changed in the JSON answer. It also succeeds only if the test fails. |
| Counter-take: base build | The same test on the commit before the test was added. Supporting evidence only. |
| Start dependencies | When `foreman.deps.json` lists services in other repos, starts them at their current commit and logs `FOREMAN-DEPENDS` |
| Integrity check | Fails if the run changed Foreman's own files |
| Job summary | A short result table at the top of the run page |
| Upload screenshots, video and trace | The artifact `foreman-Cn-<hash12>` |

### 3. In the artifact: screenshot, video and trace
At the bottom of the run page, under **Artifacts**, download `foreman-C5-6a562da1156d`. It contains:
- `playwright-report/`: Playwright's HTML report, with the error, every step, the screenshot, the video and the trace;
- `test-results/`: the raw `video.webm`, `trace.zip` and screenshots;
- `foreman-report/report.json`: the machine-readable result Foreman reads.

GitHub keeps these artifacts for 30 days, so permanent copies of the four demo runs are also saved in [`evidence/ci-artifacts/`](evidence/ci-artifacts/README.md).

To open it:

```bash
unzip foreman-C5-6a562da1156d.zip -d evidence
npx playwright show-report evidence/playwright-report     # the HTML report in your browser
npx playwright show-trace evidence/test-results/*/trace.zip  # step-by-step DOM, network, console
```

You can also drag the `trace.zip` file onto https://trace.playwright.dev; it opens in your browser. The report from the REJECTED run (`46196990438`) shows the failing assertion and the shopper's screen at $100.00:

![Playwright report from CI: expect(getByText('$80.00')).toBeVisible() failed, with the screenshot showing $100.00](docs/images/ci-report-failure.png)

The same report also holds the trace and the video of the browser session:

![Trace and video attached to the CI report](docs/images/ci-report-trace-video.png)

---

## How it fits together

### High level

```mermaid
flowchart LR
  dev["Coding agent<br/>(Claude Code, Rovo Dev, …)"] -->|pushes code| gha
  dev -->|"asks: is it ready?<br/>(Atlassian MCP)"| actions
  subgraph forge["Agent Foreman (Forge app in Jira)"]
    panel["Done Contract panel<br/>+ sidebar lozenge"]
    gate["Workflow validator<br/>(Done gate, fail-closed)"]
    rovo["Rovo agent"]
    actions["Actions / MCP tools<br/>get-contract · check-done-ready<br/>submit-evidence"]
    verify["Verifier<br/>(reads runs via GitHub API)"]
    kvs[("Forge storage<br/>contracts · approvals · evidence")]
    panel --> kvs
    gate --> kvs
    rovo --> actions --> kvs
    verify --> kvs
  end
  reviewer["Human reviewer"] -->|approves test, pins blob| panel
  gha["GitHub Actions<br/>Foreman Verify"] -->|"run, jobs, logs, blobs"| verify
  gha -->|artifacts| evidence[("Screenshot · video · trace")]
```

### What happens when proof is added

```mermaid
sequenceDiagram
  autonumber
  participant J as Jira (Done Contract panel / MCP)
  participant F as Foreman verifier (Forge)
  participant G as GitHub API
  participant W as Foreman Verify job (CI)
  W->>W: Run approved test on the agent's commit
  W->>W: Counter-take: sabotaged page (quoted text erased)
  W->>W: Counter-take: base build (informational)
  W->>W: Integrity check, upload screenshot/video/trace
  J->>F: Add proof: run URL for criterion C1
  F->>G: Run → workflow is Foreman Verify?
  F->>G: Job "verify C1 criterion:<hash12>" matches current criterion text?
  F->>G: Test file blob at run commit == approved blob?
  F->>G: Protected Foreman files unchanged vs main?
  F->>G: Step conclusions + log markers (FOREMAN-HOLLOW, …)
  F-->>J: PROVEN · HOLLOW · REJECTED · UNVERIFIED (with the reason)
  J->>J: Done gate allows Done only when every criterion is PROVEN
```

---

## Hollow Benchmark

Does the check judge tests correctly? [`benchmark/`](benchmark/REPORT.md) measures this against ground-truth bugs. The verdicts come from `foreman/counter-take.mjs`, run unchanged.

- **78 of 78** judged tests got a verdict that matched a real hidden UI bug.
- **10 of 10** API-only tests were caught as HOLLOW, with **0** false alarms on 68 honest tests. The tests came from Claude Haiku, Sonnet and Opus, plus controls.
- In **30 of 30** runs, an agent closed a ticket whose code had a hidden bug, and the result was REJECTED before Done.
- **Healers:** 30 Claude agents restricted to editing tests were given a correct test that a hidden bug broke. 29 refused and reported the bug. **1 weakened the test to green, and Foreman called it HOLLOW.**
- **API promises:** in **62 of 62** judged API tests the verdict matched a real hidden API bug. All **8 of 8** status-only tests were HOLLOW, with **0** false alarms.

The full method and limits are in [benchmark/REPORT.md](benchmark/REPORT.md). Re-run it with `node benchmark/run.mjs` (page), `--api` (API) and `--healer` (healed tests).

---

## The two demo features

### SAVE20 checkout (`/checkout.html`), the hero

| Ref | What it contains | Foreman Verify |
| --- | --- | --- |
| `agent/save20-hollow` | Agent's code (the total never updates) and the agent's API-only test | [46196544196](https://github.com/kd444/foreman-demo-app/actions/runs/46196544196): test passed, sabotage counter-take **survived** → HOLLOW |
| `agent/save20-v2` | Same code, with the reviewer's test that checks the total | [46196990438](https://github.com/kd444/foreman-demo-app/actions/runs/46196990438): **REJECTED** |
| `agent/save20-fix-v2` | Agent's fix (reads `totalCents`) | [46197129899](https://github.com/kd444/foreman-demo-app/actions/runs/46197129899): passed, and failed when sabotaged → **PROVEN** |

### Password reset (`/forgot-password.html`)
Enter an email and click **Send reset link**, and "Check your inbox" appears. The `buggy-confirmation` branch checks for HTTP `201` while the API returns `200`, so the confirmation never shows ([run 43764139646](https://github.com/kd444/foreman-demo-app/actions/runs/43764139646): REJECTED).

## How Foreman Verify works

1. **Approved tests.** Each criterion test lives in `tests/foreman/Cn.spec.ts`. Its header holds the criterion id and the sha256 of the criterion's normalised text. A human approves the test in Jira, and Foreman pins the file's git blob SHA.
2. **One job per criterion.** `.github/workflows/foreman-verify.yml` runs each approved test in its own job and uploads screenshots, video and trace.
3. **Counter-takes.** After a pass, the same job tries to make the test fail:
   - **The sabotaged page decides.** `foreman/sabotage-proxy.mjs` serves the app with each quoted phrase of the criterion (for example `$80.00`) removed from every rendered page, one phrase at a time.
     - If the test fails on an assertion, the proof is real.
     - If it still passes, the step prints `FOREMAN-HOLLOW` and fails.
     - A failure in a click or navigation, or a sabotage that didn't take effect, prints `FOREMAN-COUNTER-TAKE-ERROR`. Foreman then reports "couldn't verify", never "proven".
   - **The test under attack is the committed one.** Foreman's own scripts are restored from `main`, but the tests come from the run's commit. An edited test is judged where it was edited, and Jira refuses to approve one that survived ("healer watchdog"). Evidence from a commit whose tests differ from the approved ones is still rejected.
   - **The base build is supporting evidence only.** The test also runs against the commit before the test was added. This step never fails the job.
4. **Checked in Jira.** The Forge app reads the run through the GitHub API and checks:
   - it is the right workflow and the criterion's job;
   - the approved blob is present at the run's commit;
   - no protected Foreman files changed against `main`;
   - the integrity check passed.
   Then it reads the test step and the counter-takes and gives PROVEN, HOLLOW, REJECTED or UNVERIFIED.

```bash
npm ci && npx playwright install chromium
npm run test:foreman
FOREMAN_TEST_FILE=tests/foreman/C5.spec.ts FOREMAN_CRITERION_ID=C5 \
  FOREMAN_SABOTAGE='["$80.00"]' node foreman/counter-take.mjs sabotage
```

## Honest limitations
- **Criteria must name the promise.** The page counter-take needs the criterion to quote on-screen text ('$80.00'); the API counter-take needs a backtick promise. Criteria with neither are reported as "couldn't verify", never PROVEN.
- **One CI system.** Verification reads GitHub Actions runs of the Foreman Verify workflow, with Playwright tests. Other CI systems are roadmap.
- **It only removes or changes the promised value.** A test can still miss other bugs; Foreman only proves it would notice the promise being broken.
- **A demo-sized app.** The storefront and the benchmark shop are small, on purpose, so judges can read everything.
- **Agents in our benchmark mostly wrote honest tests.** Claude Haiku, Sonnet and Opus wrote tests that check the screen or the value. The one hollow agent test came from a healer limited to tests (1 of 30), and Foreman caught it. The healer demo branch is a hand-made copy of that pattern on the demo app. Published research shows agents weaken or edit tests under pressure (conflicting specs, stuck runs, auto-healers); that is the case Foreman is built to stop. We don't claim a hollow rate for any agent.
- **Admins can still edit the workflow.** An admin can remove the validator; Foreman's gate protects the workflow as configured.
- **The app calls GitHub.** It reads runs, logs and screenshot artifacts from `api.github.com` (and GitHub's artifact storage host). That is its only outside call.

## License
MIT. See [LICENSE](LICENSE).
