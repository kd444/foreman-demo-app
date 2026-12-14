// Agent Foreman, all three layers. For every promise on the ticket and every test written for it:
//   1. run the test on the real app (page and API) or the real Terraform: it must pass;
//   2. break the app where the promise lives, as foreman/pick.mjs chose from the promise's words;
//   3. run the same test again, unchanged.
// Still passing = HOLLOW: the test passes whatever the app does, so it can't prove the promise.
// Failing = PROVEN: a test that could fail, and didn't on the real app.
// Writes foreman-report/verdicts.json and a table to the GitHub step summary; exits 1 on any HOLLOW.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, appendFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pickBreak } from "./pick.mjs";
import { startBreakProxy } from "./break-proxy.mjs";

// FOREMAN_ROOT: the repo to judge (default: this one). FOREMAN_PROMISES: its promises file.
const ROOT = process.env.FOREMAN_ROOT || new URL("..", import.meta.url).pathname;
const { ticket, promises } = JSON.parse(readFileSync(process.env.FOREMAN_PROMISES || join(ROOT, "foreman/promises.json"), "utf8"));
const only = process.argv[2];
const APP = "http://localhost:3000", PROXY_PORT = 3100, PROXY = `http://localhost:${PROXY_PORT}`;
const REPORT = join(ROOT, "foreman-report");
rmSync(REPORT, { recursive: true, force: true }); mkdirSync(REPORT, { recursive: true });

const wait = async (url) => { for (let i = 0; i < 50; i++) { try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 100)); } } throw new Error(`no answer from ${url}`); };
// Async on purpose: the break proxy runs in this process and must keep answering while the test runs.
const playwright = (path, baseURL, out) => new Promise((ok) => {
  const c = spawn("npx", ["playwright", "test", path, "--reporter=line"], { cwd: ROOT, env: { ...process.env, BASE_URL: baseURL, FOREMAN_VIDEO: "1", FOREMAN_OUT: out } });
  let stdout = "", stderr = "";
  c.stdout.on("data", (d) => (stdout += d)); c.stderr.on("data", (d) => (stderr += d));
  c.on("close", (status) => ok({ status, stdout, stderr }));
});
const tf = (dir, args) => spawnSync("terraform", args, { cwd: dir, encoding: "utf8", env: { ...process.env, TF_IN_AUTOMATION: "1" } });

const results = [];
const record = (p, t, brk, real, broken, fired, note = "") => {
  let verdict;
  if (real === null) verdict = "MISSING";      // no test was written for this promise
  else if (!real) verdict = "FAILING";              // the test fails on the real app: fix the app or the test first
  else if (!fired) verdict = "INCONCLUSIVE";   // the break never touched what the test did: no verdict
  else verdict = broken ? "HOLLOW" : "PROVEN";
  const line = verdict === "HOLLOW"
    ? `FOREMAN-HOLLOW: ${p.id} ${t.path} (${t.by}) still passed when ${brk.says}`
    : verdict === "PROVEN" ? `FOREMAN-PROVEN: ${p.id} ${t.path} (${t.by}) failed when ${brk.says}, passed on the real ${p.layer === "terraform" ? "config" : "app"}`
    : `FOREMAN-${verdict}: ${p.id} ${t.path} (${t.by}) ${note}`;
  console.log(line);
  results.push({ id: p.id, layer: p.layer, promise: p.promise, test: t.path, by: t.by, break: brk.kind, because: brk.because, says: brk.says, realPassed: real, brokenPassed: broken, breakFired: fired, verdict });
};

const app = spawn("node", [join(ROOT, "app/server.mjs")], { cwd: ROOT, stdio: "ignore" });
try {
  await wait(`${APP}/api/orders/42`);
  for (const p of promises) {
    if (only && p.id !== only) continue;
    const brk = pickBreak(p);
    console.log(`\n${p.id} [${p.layer}] "${p.promise}"\n  break: ${brk.kind}, because the promise says "${brk.because}": ${brk.says}`);

    if (p.layer === "terraform") {
      const work = join(tmpdir(), `foreman-tf-${process.pid}`);
      for (const variant of ["real", "broken"]) {
        rmSync(join(work, variant), { recursive: true, force: true });
        cpSync(join(ROOT, p.target.dir), join(work, variant), { recursive: true, filter: (s) => !/\.terraform/.test(s) });
      }
      // The break: find the target resource block in whichever .tf file holds it, and inside that
      // block only, set each promised setting to false.
      const [type, name] = p.target.resource.split(".");
      const blockRe = new RegExp(`(resource\\s+"${type}"\\s+"${name}"\\s*\\{)([\\s\\S]*?\\n\\})`);
      const attrRe = new RegExp(`^(\\s*(?:${p.target.attrs.join("|")})\\s*=\\s*)true\\b`, "gm");
      let changed = 0, src = "", brokenFile = "";
      for (const f of readdirSync(join(work, "broken")).filter((f) => f.endsWith(".tf"))) {
        const file = join(work, "broken", f), text = readFileSync(file, "utf8");
        if (!blockRe.test(text)) continue;
        src = text.replace(blockRe, (m, head, body) => head + body.replace(attrRe, (_, a) => { changed++; return `${a}false`; }));
        writeFileSync(file, src); brokenFile = f;
      }
      for (const variant of ["real", "broken"]) {
        const r = tf(join(work, variant), ["init", "-input=false", "-no-color"]);
        if (r.status !== 0) throw new Error(`terraform init failed: ${r.stderr || r.stdout}`);
      }
      writeFileSync(join(REPORT, `${p.id}-broken-${brokenFile || "none.tf"}`), src);
      for (const t of p.tests) {
        if (!existsSync(join(ROOT, p.target.dir, t.path))) { record(p, t, brk, null, null, false, "no test file at " + t.path); continue; }
        const real = tf(join(work, "real"), ["test", "-no-color", `-filter=${t.path}`]);
        const broken = tf(join(work, "broken"), ["test", "-no-color", `-filter=${t.path}`]);
        writeFileSync(join(REPORT, `${p.id}-${t.by}.log`), `== real ==\n${real.stdout}${real.stderr}\n== broken ==\n${broken.stdout}${broken.stderr}`);
        record(p, t, brk, real.status === 0, broken.status === 0, changed === p.target.attrs.length, `the break changed ${changed} of ${p.target.attrs.length} settings`);
      }
      continue;
    }

    for (const t of p.tests) {
      if (!existsSync(join(ROOT, t.path))) { record(p, t, brk, null, null, false, "no test file at " + t.path); continue; }
      const real = await playwright(t.path, APP, join(REPORT, `${p.id}-${t.by}-real`));
      const proxy = await startBreakProxy({ target: APP, port: PROXY_PORT, brk, promiseTarget: p.target });
      const broken = await playwright(t.path, PROXY, join(REPORT, `${p.id}-${t.by}-broken`));
      const fired = proxy.hits() > 0;
      proxy.close();
      writeFileSync(join(REPORT, `${p.id}-${t.by}.log`), `== real ==\n${real.stdout}${real.stderr}\n== broken ==\n${broken.stdout}${broken.stderr}`);
      record(p, t, brk, real.status === 0, broken.status === 0, fired, "the break never fired during the test");
    }
  }
} finally {
  app.kill();
}

writeFileSync(join(REPORT, "verdicts.json"), JSON.stringify({ ticket, results }, null, 2));
const table = [`## Agent Foreman: ${ticket}`, "", "| Promise | Layer | Test | Foreman broke it so that | Real | Broken | Verdict |", "|---|---|---|---|---|---|---|",
  ...results.map((r) => `| ${r.id}: ${r.promise} | ${r.layer} | \`${r.test}\` (${r.by}) | ${r.says} | ${r.realPassed ? "pass" : "fail"} | ${r.brokenPassed ? "**pass**" : "fail"} | **${r.verdict}** |`)].join("\n");
console.log(`\n${table}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + "\n");
process.exit(results.some((r) => r.verdict !== "PROVEN" && r.by !== "agent") || results.some((r) => r.verdict === "HOLLOW") ? 1 : 0);
