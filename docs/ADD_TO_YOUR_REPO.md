# Add Agent Foreman to your repo

Foreman is not tied to this demo app. Any web app or JSON API that Playwright can test in GitHub Actions can use it. We checked that by adding it, with only the steps below, to an unrelated app: a Vite single-page app on port 5173 that renders everything in the browser (`kd444/foreman-kit-check`). The honest test came back CAUGHT, and a test that only checked the form came back HOLLOW. We also added it to an app we didn't write, [MDN's React todo app](https://github.com/kd444/todo-react) (yarn), in about 20 minutes: a test that only checks a new task appears is [HOLLOW](https://github.com/kd444/todo-react/actions/runs/49372709505), and one that asserts the "4 tasks remaining" heading is [PROVEN](https://github.com/kd444/todo-react/actions/runs/49372711734).

**You need:** a GitHub repo with a `package.json` and an npm or yarn lockfile, `@playwright/test` as a dev dependency, and a command that starts your app. About 10 minutes.

## 1. Copy the kit (two paths)

```bash
curl -sL https://github.com/kd444/foreman-demo-app/archive/refs/heads/main.tar.gz \
  | tar -xz --strip-components=1 foreman-demo-app-main/foreman foreman-demo-app-main/.github/workflows/foreman-verify.yml
```

That gives you `foreman/` (the attacks, the sabotage proxy, the Proof Replay builder and `new-test.mjs`) and `.github/workflows/foreman-verify.yml`. Neither needs editing.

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

`FOREMAN_BASE_URL` matters: the attacks re-run the same test through Foreman's proxy, which erases the promised text or changes the promised API value on the way to the browser. Your app is never changed.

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

Otherwise Foreman says "couldn't verify", never PROVEN.

## 4. Connect it in Jira

1. On the work item, open the **Done Contract** panel. Add the criterion with the proof rule **Green GitHub Actions run**.
2. Press **Approve test** and enter your repo, test path and branch. Foreman pins that exact file, and refuses it if Foreman Verify already showed it can't fail.
3. Press **Add proof** and paste a Foreman Verify run URL, or press **Re-run**. The panel shows the verdict: PROVEN, HOLLOW, REJECTED or STALE.
4. To block Done, a Jira admin attaches the gate: Agent Foreman settings → **Protected projects** → **Protect**. This works for team-managed and company-managed projects.

**Private repo, or using Re-run on your repo?** A Jira admin adds a fine-grained GitHub token in Agent Foreman settings → **GitHub access**. The token needs Actions read and write, Contents read and Metadata read, on those repos only. **Check access** shows what Foreman can do with each repo.

**You need the token even for a public repo** to get a HOLLOW verdict: GitHub only shows a job's log to authenticated callers, and without the log Foreman can't tell a test that survived an attack from an attack that broke. It then says INCONCLUSIVE, never HOLLOW or PROVEN.

## Optional

- **API in another repo:** declare it in `foreman.deps.json`. Foreman Verify starts it at its current commit, and the proof goes STALE when that repo changes.
- **Agents:** turn on the Agent Foreman MCP tools (see JUDGES.md). Coding agents can then ask "is this ready, and why not?", and can never approve a test.
