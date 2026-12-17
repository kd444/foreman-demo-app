# Add Agent Foreman to your repo

Foreman is not tied to this demo app. Any web app or JSON API that Playwright can test in GitHub Actions can use it. We checked that on code we didn't write: Playwright's own TodoMVC example, whose tests were written by Playwright's AI test agents. With only the steps below, Foreman found that its *Clear completed* test still [passes with the button dead](https://github.com/kd444/foreman-todomvc/actions/runs/49415021672) (HOLLOW), and the strengthened test [fails when it is](https://github.com/kd444/foreman-todomvc/actions/runs/49417694703) (PROVEN). The whole setup is in [kd444/foreman-todomvc](https://github.com/kd444/foreman-todomvc).

**You need:** a GitHub repo with a `package.json` and an npm, yarn or pnpm lockfile, `@playwright/test` as a dev dependency, and a command that starts your app; and a Jira Cloud site where you are an admin, with [Agent Foreman installed](https://github.com/kd444/agent-foreman/blob/main/JUDGES.md#install). About 15 minutes.

## 1. Copy the kit (two paths)

```bash
curl -sL https://github.com/kd444/foreman-demo-app/archive/refs/heads/main.tar.gz \
  | tar -xz --strip-components=1 foreman-demo-app-main/foreman foreman-demo-app-main/.github/workflows/foreman-verify.yml
```

That gives you `foreman/` (the attacks, the sabotage proxy, the Proof Replay builder and `new-test.mjs`) and `.github/workflows/foreman-verify.yml`. Neither needs editing. Merge them to your default branch first: every Foreman Verify run restores and checks Foreman's files against it.

## 2. Point Playwright at `tests/foreman`, and let Foreman reach your app

In `playwright.config.ts`:

```ts
export default defineConfig({
  testDir: "tests/foreman",
  reporter: [["list"], ["json", { outputFile: "foreman-report/report.json" }]],
  use: {
    baseURL: process.env.FOREMAN_BASE_URL || "http://localhost:5173", // your app's URL
    screenshot: "on",
    video: "on", // for the Proof Replay
  },
  webServer: { command: "npm run dev", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
});
```

`FOREMAN_BASE_URL` matters: the attacks re-run the same test through Foreman's proxy, which erases the promised text, changes the promised API value or makes the promised button do nothing on the way to the browser. Your app is never changed.

If your app does not listen on `http://localhost:3000`, tell Foreman:

```bash
gh variable set FOREMAN_APP_URL -b "http://localhost:5173"
```

## 3. Write one test per criterion

Write the criterion in Jira first, then start its test with the exact same text:

```bash
node foreman/new-test.mjs "After entering a weight of 2 kg and clicking Calculate, the page shows 'Shipping: \$12.00'"
```

This writes `tests/foreman/C1.spec.ts` with the header Foreman matches on (the criterion's id, text and hash). The Done Contract panel shows the same command, with your text filled in, under **Approve test**.

Replace the stub's body with a real test. It fails until you do, so it can never pass by accident. Then push. Foreman Verify runs on every push.

The criterion must name what Foreman can attack:

- **On a page:** quote the text the user should see, for example `'Shipping: $12.00'`.
- **In an API answer:** write the promise in backticks, for example `` `POST /api/refund $.refundedCents == 2000` ``.
- **A button:** quote its label right after "click", "press" or "tap", for example `clicks 'Clear completed'`. Foreman makes it do nothing.

Keep the `foreman-criterion-text` line exactly as `new-test.mjs` wrote it. Foreman breaks what that line says, so a test whose line doesn't match its hash, or Jira, is refused.

Otherwise Foreman says "couldn't verify", never PROVEN.

## 4. Connect it in Jira

1. A Jira admin adds a GitHub token first (see below). Without it, even a public repo gets INCONCLUSIVE, never HOLLOW or PROVEN.
2. On the work item, open the **Done Contract** panel. Add the criterion with the proof rule **Green GitHub Actions run**.
3. Press **Approve test** and enter your repo, test path and branch. Foreman pins that exact file, and refuses it if Foreman Verify already showed it can't fail.
4. Press **Add proof** and paste a Foreman Verify run URL, or press **Re-run**. The panel shows the verdict: PROVEN, HOLLOW, REJECTED or STALE.
5. To block Done, a Jira admin attaches the gate: Agent Foreman settings → **Protected projects** → **Protect**. This works for team-managed and company-managed projects.

**Private repo, or using Re-run on your repo?** A Jira admin adds a fine-grained GitHub token in Agent Foreman settings → **GitHub access**. The token needs Actions read and write, Contents read and Metadata read, on those repos only. **Check access** shows what Foreman can do with each repo.

**You need the token even for a public repo** to get a HOLLOW verdict: GitHub only shows a job's log to authenticated callers, and without the log Foreman can't tell a test that survived an attack from an attack that broke. It then says INCONCLUSIVE, never HOLLOW or PROVEN.

## Optional

- **API in another repo:** declare it in `foreman.deps.json`. Foreman Verify starts it at its current commit, and the proof goes STALE when that repo changes.
- **Agents:** turn on the Agent Foreman MCP tools (see [Agents over MCP](https://github.com/kd444/agent-foreman/blob/main/docs/JUDGES-MORE.md#agents-over-mcp-and-other-routes-to-done)). Coding agents can then ask "is this ready, and why not?", and none of Foreman's tools lets them approve a test.
