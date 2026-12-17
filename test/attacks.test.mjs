// Runs Foreman's real attacks with a real browser: a test is credited only when the break it noticed
// really happened. Run with: npm run test:kit (needs `npx playwright install chromium`).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { criterionHash, headerProblem } from "../foreman/criteria.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = 3871;
const PROXY = 3872;
let dir;

before(() => {
  dir = mkdtempSync(path.join(tmpdir(), "foreman-kit-"));
  for (const f of ["foreman", "public", "server.js", "package.json"]) cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"));
  mkdirSync(path.join(dir, "tests/foreman"), { recursive: true });
  writeFileSync(path.join(dir, "playwright.config.ts"), `import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "tests/foreman", timeout: 8000, use: { baseURL: process.env.FOREMAN_BASE_URL || "http://localhost:${APP}" },
  webServer: { command: "node server.js", url: "http://localhost:${APP}", env: { PORT: "${APP}" }, reuseExistingServer: false } });`);
});
after(() => rmSync(dir, { recursive: true, force: true }));

const API = [{ method: "POST", path: "/api/discount", jsonPath: "$.totalCents", value: 8000 }];
const attack = (mode, body, env = {}) => {
  writeFileSync(path.join(dir, "tests/foreman/C5.spec.ts"), `import { test, expect } from "@playwright/test";\ntest("C5", async ({ page }) => {\n${body}\n});\n`);
  return new Promise((resolve) => execFile("node", ["foreman/counter-take.mjs", mode], {
    cwd: dir,
    env: { ...process.env, CI: "", FOREMAN_CRITERION_ID: "C5", FOREMAN_TEST_FILE: "tests/foreman/C5.spec.ts", FOREMAN_APP_URL: `http://localhost:${APP}`, FOREMAN_PROXY_PORT: String(PROXY),
      FOREMAN_SABOTAGE: '["$80.00"]', FOREMAN_CLICK_TARGETS: '["Apply"]', FOREMAN_API_TARGETS: JSON.stringify(API), ...env },
  }, (e, out) => resolve({ code: e ? e.code : 0, out, marker: (out.match(/^FOREMAN-(HOLLOW|COUNTER-TAKE-CAUGHT|COUNTER-TAKE-ERROR): .*$/m) || [""])[0] })));
};
const APPLY = `await page.goto("/checkout.html"); await page.getByLabel("Discount code").fill("SAVE20"); const answer = page.waitForResponse(/discount/); await page.getByRole("button", { name: "Apply" }).click();`;
const HONEST = `${APPLY} await answer; await expect(page.getByText("$80.00")).toBeVisible({ timeout: 2000 });`;
const error = (r, why) => { assert.equal(r.code, 1, r.out); assert.match(r.marker, /^FOREMAN-COUNTER-TAKE-ERROR/, r.out); assert.match(r.marker, why); };
const caught = (r) => { assert.equal(r.code, 0, r.out); assert.match(r.marker, /^FOREMAN-COUNTER-TAKE-CAUGHT/, r.out); };
const hollow = (r) => { assert.equal(r.code, 1, r.out); assert.match(r.marker, /^FOREMAN-HOLLOW/, r.out); };

test("an honest test is credited for the text and the API value", async () => {
  caught(await attack("sabotage", HONEST));
  caught(await attack("api", HONEST));
});
test("an honest test is credited for the dead button", async () => {
  caught(await attack("click", `await page.goto("/checkout.html"); await page.getByLabel("Discount code").fill("SAVE20"); await page.getByRole("button", { name: "Apply" }).click(); await expect(page.getByText("$80.00")).toBeVisible({ timeout: 1500 });`));
});
test("a test that reads the page once and closes it at once is still credited, every time", async () => {
  for (let i = 0; i < 5; i += 1) caught(await attack("sabotage", `${APPLY} await answer; await page.waitForFunction(() => document.getElementById("order-total").textContent !== "$100.00"); expect(await page.locator("#order-total").textContent()).toBe("$80.00");`));
});
test("a test that only checks the API's status is hollow", async () => {
  hollow(await attack("sabotage", `${APPLY} expect((await answer).status()).toBe(200);`));
});
test("a failed check doesn't count when the promised text was never there to remove", async () => {
  error(await attack("sabotage", `await page.goto("/forgot-password.html"); expect(Boolean(process.env.FOREMAN_BASE_URL)).toBe(false);`), /promised text never appeared/);
});
test("a failed check doesn't count when no page was opened", async () => {
  error(await attack("sabotage", `expect(Boolean(process.env.FOREMAN_BASE_URL)).toBe(false);`), /sabotage script never ran/);
});
test("a failed check doesn't count when the promised button was never clicked", async () => {
  error(await attack("click", `await page.goto("/checkout.html"); expect(Boolean(process.env.FOREMAN_BASE_URL)).toBe(false);`), /never clicked "Apply"/);
});
test("a failure Foreman's own proxy causes doesn't count, even when the break happened", async () => {
  const URL_ONLY = `${APPLY} await answer; await page.waitForFunction(() => document.getElementById("order-total").textContent !== "$100.00"); await expect(page).toHaveURL("http://localhost:${APP}/checkout.html", { timeout: 500 });`;
  error(await attack("sabotage", URL_ONLY), /with nothing broken/);
  error(await attack("api", URL_ONLY), /with nothing broken/);
  error(await attack("click", `await page.goto("/checkout.html"); await page.getByRole("button", { name: "Apply" }).click(); await expect(page).toHaveURL("http://localhost:${APP}/checkout.html", { timeout: 500 });`), /with nothing broken/);
});
test("text split across tags is still reported as not removed", async () => {
  error(await attack("sabotage", `await page.goto("/checkout.html"); await page.evaluate(() => { document.getElementById("order-total").innerHTML = "<b>$80</b>.00"; }); await page.waitForTimeout(300); expect(Boolean(process.env.FOREMAN_BASE_URL)).toBe(false);`), /still visible after sabotage/);
});

test("Re-run's filter picks the approved file by the id in its own header", async () => {
  const list = (id) => new Promise((ok) => execFile("node", ["foreman/list-criteria.mjs"], { cwd: root, env: { ...process.env, FOREMAN_ONLY: id } }, (e, out) => ok({ code: e ? e.code : 0, files: e ? [] : JSON.parse(out.replace("matrix=", "")).map((t) => t.file) })));
  assert.deepEqual((await list("C5")).files, ["tests/foreman/C5.spec.ts"]);
  assert.equal((await list("C1")).code, 1, "Jira's C1 is not a file here: the app has to send C5");
  assert.equal((await list("")).files.length, 4);
});
test("a header with two criterion ids is refused", () => {
  const text = "the total reads '$80.00'";
  const header = (ids) => [...ids.map((i) => `// foreman-criterion-id: ${i}`), `// foreman-criterion-hash: ${criterionHash(text)}`, `// foreman-criterion-text: ${text}`].join("\n");
  assert.equal(headerProblem(header(["C5"])), null);
  assert.match(headerProblem(header(["C1", "C5"])), /more than one criterion id/);
});
