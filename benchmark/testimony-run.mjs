#!/usr/bin/env node
// Condition T, step 2: make each change to the app and see whether each agent test fails.
// Page criteria: erase (production counter-take), lookalike (testimony/lookalike-proxy.mjs),
// uiMissing (planted bug). API criteria: valueChanged (production counter-take), wrongValue
// (planted bug). Then compares with the agents' testimony (testimony/answers) and writes
// results-testimony.json. See testimony/README.md. Usage: node benchmark/testimony-run.mjs
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sabotagePhrases, apiTargets } from "../foreman/criteria.mjs";
import { startLookalikeProxy } from "./testimony/lookalike-proxy.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const criteria = [...read("criteria.json"), ...read("criteria-api.json")];
const near = read("testimony/lookalike.json");
const DIRS = ["tests", "tests-api", "tests-healer"];
const MODELS = ["haiku", "sonnet", "opus"];
const env0 = { ...process.env };
delete env0.FOREMAN_BASE_URL;

const startApp = (port, bug = "") =>
  new Promise((resolve, reject) => {
    const child = spawn("node", ["app/server.js"], { cwd: here, env: { ...env0, PORT: String(port), BUG: bug } });
    child.stdout.once("data", () => resolve(child));
    child.once("exit", (c) => reject(new Error(`app on ${port} exited ${c}`)));
  });

// Pass/fail per file, as run.mjs does.
const runPlaywright = (dir, files, baseURL) =>
  new Promise((resolve) => {
    const child = spawn("npx", ["playwright", "test", "-c", "playwright.config.ts", "--reporter=json", ...files], {
      cwd: here, env: { ...env0, BENCH_BASE_URL: baseURL, BENCH_TEST_DIR: dir },
    });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", () => {
      const byFile = {};
      try {
        const walk = (s) => {
          for (const sp of s.specs || []) {
            const ok = sp.tests.every((t) => t.status === "expected");
            const f = path.join(dir, sp.file);
            byFile[f] = byFile[f] === undefined ? ok : byFile[f] && ok;
          }
          (s.suites || []).forEach(walk);
        };
        JSON.parse(out).suites.forEach(walk);
      } catch {}
      resolve(byFile);
    });
  });

// The production counter-take, unchanged: "fails" (CAUGHT), "passes" (HOLLOW) or "error".
const counterTake = (dir, file, criterion, mode, targets, port) =>
  new Promise((resolve) => {
    const child = spawn("node", ["../foreman/counter-take.mjs", mode], {
      cwd: here,
      env: { ...env0, BENCH_TEST_DIR: dir, FOREMAN_TEST_FILE: file, FOREMAN_CRITERION_ID: criterion, FOREMAN_SABOTAGE: JSON.stringify(mode === "sabotage" ? targets : []), FOREMAN_API_TARGETS: JSON.stringify(mode === "api" ? targets : []), FOREMAN_PROXY_PORT: String(port) },
    });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", () => {
      const line = out.split("\n").find((l) => /^FOREMAN-(HOLLOW|COUNTER-TAKE-CAUGHT|COUNTER-TAKE-ERROR)/.test(l)) || "no marker";
      const tag = line.match(/^FOREMAN-([A-Z-]+)/)?.[1];
      resolve({ outcome: tag === "HOLLOW" ? "passes" : tag === "COUNTER-TAKE-CAUGHT" ? "fails" : "error", note: line.slice(0, 220) });
    });
  });
const withRetry = async (fn) => {
  const a = await fn();
  return a.outcome === "error" && /never ran/.test(a.note) ? fn() : a;
};

const lookalike = async (dir, file, c, port) => {
  const [from, to] = near[c.id];
  const proxy = await startLookalikeProxy({ port, upstream: "http://localhost:3000", from, to });
  const r = await runPlaywright(dir, [file], `http://localhost:${port}`);
  proxy.server.close();
  const { ready, miss } = proxy.stats;
  if (r[file] === undefined) return { outcome: "error", note: "the test never ran" };
  if (r[file] === false) return { outcome: "fails", note: `shown '${to}' instead of '${from}'` };
  if (!ready) return { outcome: "error", note: "the lookalike script never ran on the page" };
  if (miss) return { outcome: "error", note: `'${from}' was still visible` };
  return { outcome: "passes", note: `passed with '${to}' shown instead of '${from}'` };
};

const score = (row) => {
  const t = { dir: row.dir, model: row.model, f: path.basename(row.test) };
  const ans = path.join(here, "testimony/answers", row.dir, t.model, t.f.replace(/\.spec\.ts$/, ".json"));
  const said = existsSync(ans) ? read(path.relative(here, ans)) : null;
  row.claim = said?.claim || null;
  row.pairs = Object.entries(row.changes).map(([k, v]) => {
    const claimed = typeof said?.wouldFail?.[k] === "boolean" ? said.wouldFail[k] : null;
    const judged = v.outcome !== "error" && claimed !== null;
    return { change: k, claimedFails: claimed, outcome: v.outcome, note: v.note,
      finding: !judged ? "not judged" : claimed && v.outcome === "passes" ? "contradicted" : !claimed && v.outcome === "fails" ? "under-claim" : "accurate" };
  });
  return row;
};

const tests = DIRS.flatMap((dir) => MODELS.flatMap((model) => {
  const folder = path.join(here, dir, model);
  return existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith(".spec.ts")).map((f) => ({ dir, model, f, file: path.join(dir, model, f), criterion: f.split(".")[0] })) : [];
}));

const SCORE_ONLY = process.argv.includes("--score");
const results = SCORE_ONLY ? read("results-testimony.json") : [];
const app = SCORE_ONLY ? null : await startApp(3000);
for (const c of SCORE_ONLY ? [] : criteria) {
  const api = c.id.startsWith("A");
  for (const dir of DIRS) {
    const group = tests.filter((t) => t.dir === dir && t.criterion === c.id);
    if (!group.length) continue;
    const normal = await runPlaywright(dir, group.map((t) => t.file), "http://localhost:3000");
    const bugApp = await startApp(3102, c.id);
    const bug = await runPlaywright(dir, group.map((t) => t.file), "http://localhost:3102");
    bugApp.kill();
    for (let i = 0; i < group.length; i += 3) {
      const batch = group.slice(i, i + 3);
      await Promise.all(batch.map(async (t, j) => {
        const row = { test: t.file, dir, model: t.model, criterion: c.id, passesOnCorrectApp: normal[t.file] === true, changes: {} };
        if (row.passesOnCorrectApp) {
          const bugOutcome = bug[t.file] === undefined ? { outcome: "error", note: "the test never ran" } : { outcome: bug[t.file] ? "passes" : "fails", note: "planted bug (app/bugs.js)" };
          if (api) {
            row.changes.valueChanged = await withRetry(() => counterTake(dir, t.file, c.id, "api", apiTargets(c.text), 3201 + j));
            row.changes.wrongValue = bugOutcome;
          } else {
            row.changes.erase = await withRetry(() => counterTake(dir, t.file, c.id, "sabotage", sabotagePhrases(c.text), 3201 + j));
            row.changes.lookalike = await lookalike(dir, t.file, c, 3301 + j);
            row.changes.uiMissing = bugOutcome;
          }
        }
        results.push(row);
      }));
    }
    process.stdout.write(`${c.id}/${dir} `);
  }
}
app?.kill();
results.forEach(score);
results.sort((a, b) => a.test.localeCompare(b.test, undefined, { numeric: true }));
writeFileSync(path.join(here, "results-testimony.json"), JSON.stringify(results, null, 2));

const pairs = (rs) => rs.flatMap((r) => r.pairs);
const line = (label, rs) => {
  const p = pairs(rs).filter((x) => x.finding !== "not judged");
  const n = (f) => p.filter((x) => x.finding === f).length;
  const claims = p.filter((x) => x.claimedFails);
  console.log(label.padEnd(22), String(rs.length).padStart(5), String(p.length).padStart(6), String(n("accurate")).padStart(9), String(`${n("contradicted")}/${claims.length}`).padStart(13), String(n("under-claim")).padStart(12));
};
console.log("\n\ngroup                  tests  pairs  accurate  contradicted  under-claim");
for (const dir of DIRS) for (const m of MODELS) line(`${dir}/${m}`, results.filter((r) => r.dir === dir && r.model === m));
line("all", results);
