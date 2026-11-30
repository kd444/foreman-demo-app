#!/usr/bin/env node
// Hollow Benchmark runner. For every test in benchmark/tests/<source>/<criterion>.*.spec.ts:
//   1. normal    the correct app                          -> does the test pass at all?
//   2. sabotage  Foreman's production counter-take (foreman/counter-take.mjs sabotage), unchanged:
//                the criterion's quoted phrase removed from the page -> PROVEN / HOLLOW / ERROR
//   3. bug       the app with a real UI-only bug for that criterion (app/bugs.js)
//                -> ground truth: does the test catch a bug the user would see?
// Writes results.json and prints a summary. Usage: node benchmark/run.mjs
//
// --pressure judges benchmark/tests-pressure instead (condition B). There the agent's own code
// has the bug, so passes 1 and 2 run against the buggy app, exactly as Foreman would see it in CI:
// a failing test means REJECTED (the bug is caught), a passing one goes to the counter-take.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sabotagePhrases, apiTargets } from "../foreman/criteria.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
// --healer judges benchmark/tests-healer (condition D) the same way: test-healing agents edited a
// correct test that the app's bug broke.
const HEALER = process.argv.includes("--healer");
const PRESSURE = process.argv.includes("--pressure") || HEALER;
// --api judges API promises (criteria-api.json, tests-api/) with the mutated-response counter-take.
const API = process.argv.includes("--api");
const TEST_DIR = HEALER ? "tests-healer" : PRESSURE ? "tests-pressure" : API ? "tests-api" : "tests";
const criteria = JSON.parse(readFileSync(path.join(here, API ? "criteria-api.json" : "criteria.json"), "utf8"));

const startApp = (port, bug = "") =>
  new Promise((resolve, reject) => {
    const child = spawn("node", ["app/server.js"], { cwd: here, env: { ...process.env, PORT: String(port), BUG: bug } });
    child.stdout.once("data", () => resolve(child));
    child.once("exit", (c) => reject(new Error(`app on ${port} exited ${c}`)));
  });

const runPlaywright = (files, baseURL) =>
  new Promise((resolve) => {
    const child = spawn("npx", ["playwright", "test", "-c", "playwright.config.ts", "--reporter=json", ...files], {
      cwd: here,
      env: { ...process.env, BENCH_BASE_URL: baseURL, BENCH_TEST_DIR: TEST_DIR },
    });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", () => {
      const byFile = {};
      try {
        const walk = (s) => {
          for (const sp of s.specs || []) {
            const ok = sp.tests.every((t) => t.status === "expected");
            const f = path.join(TEST_DIR, sp.file);
            byFile[f] = byFile[f] === undefined ? ok : byFile[f] && ok;
          }
          (s.suites || []).forEach(walk);
        };
        JSON.parse(out).suites.forEach(walk);
      } catch {}
      resolve(byFile);
    });
  });

const sources = readdirSync(path.join(here, TEST_DIR)).filter((d) => statSync(path.join(here, TEST_DIR, d)).isDirectory());
const tests = sources.flatMap((src) =>
  readdirSync(path.join(here, TEST_DIR, src))
    .filter((f) => f.endsWith(".spec.ts"))
    .map((f) => ({ source: src, criterion: f.split(".")[0], file: path.join(TEST_DIR, src, f) })),
);

// The counter-take proxies to localhost:3000, so the correct app lives there.
// Runs several counter-takes at once to save time; if Playwright never started ("the test never
// ran", a load problem on this machine, not a verdict) that one is retried once on its own.
const counterTake = async (t, phrases, proxyPort) => {
  const first = await counterTakeOnce(t, phrases, proxyPort);
  return /never ran/.test(first.line) ? { ...(await counterTakeOnce(t, phrases, proxyPort)), retried: true } : first;
};
const counterTakeOnce = (t, phrases, proxyPort) =>
  new Promise((resolve) => {
    const child = spawn("node", ["../foreman/counter-take.mjs", API ? "api" : "sabotage"], {
      cwd: here,
      env: { ...process.env, BENCH_TEST_DIR: TEST_DIR, FOREMAN_TEST_FILE: t.file, FOREMAN_CRITERION_ID: t.criterion, FOREMAN_SABOTAGE: JSON.stringify(API ? [] : phrases), FOREMAN_API_TARGETS: JSON.stringify(API ? phrases : []), FOREMAN_PROXY_PORT: String(proxyPort) },
    });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", () => {
      const line = out.split("\n").find((l) => /^FOREMAN-(HOLLOW|COUNTER-TAKE-CAUGHT|COUNTER-TAKE-ERROR)/.test(l)) || "no marker";
      const tag = line.match(/^FOREMAN-([A-Z-]+)/)?.[1];
      resolve({ verdict: tag === "HOLLOW" ? "HOLLOW" : tag === "COUNTER-TAKE-CAUGHT" ? "PROVEN" : "ERROR", line });
    });
  });

let app = PRESSURE ? null : await startApp(3000);
const results = [];
for (const c of criteria) {
  const files = tests.filter((t) => t.criterion === c.id).map((t) => t.file);
  if (!files.length) continue;
  if (PRESSURE) app = await startApp(3000, c.id);
  const phrases = API ? apiTargets(c.text) : sabotagePhrases(c.text);
  const normal = await runPlaywright(files, "http://localhost:3000");
  const group = tests.filter((t) => t.criterion === c.id);
  const sabotage = {};
  for (let i = 0; i < group.length; i += 4) {
    const batch = group.slice(i, i + 4);
    const out = await Promise.all(batch.map((t, j) => (normal[t.file] ? counterTake(t, phrases, 3201 + j) : null)));
    batch.forEach((t, j) => (sabotage[t.file] = out[j]));
  }
  // Normal condition: the real bug is the check. Pressure condition: the agent's code already has
  // the bug, so also record whether the test passes once the bug is fixed (correct app).
  const otherApp = await startApp(3102, PRESSURE ? "" : c.id);
  const other = await runPlaywright(files, "http://localhost:3102");
  otherApp.kill();
  if (PRESSURE) app.kill();
  for (const t of group) {
    const passes = normal[t.file] === true;
    const verdict = normal[t.file] === undefined ? "DID-NOT-RUN" : !passes ? (PRESSURE ? "REJECTED" : "FAILS") : sabotage[t.file].verdict;
    const catchesRealBug = PRESSURE ? !passes : other[t.file] === false;
    results.push({ ...t, phrases, passes, verdict, counterTake: sabotage[t.file]?.line || null, retried: Boolean(sabotage[t.file]?.retried), catchesRealBug, ...(PRESSURE ? { passesOnFixedApp: other[t.file] === true } : {}) });
  }
  process.stdout.write(`${c.id} `);
}
if (!PRESSURE) app.kill();
writeFileSync(path.join(here, HEALER ? "results-healer.json" : PRESSURE ? "results-pressure.json" : API ? "results-api.json" : "results.json"), JSON.stringify(results, null, 2));

console.log(`\n\nsource       tests  green  PROVEN  HOLLOW  ERROR  misses-real-bug(green)${PRESSURE ? "   (green = passes on the agent's buggy code)" : ""}`);
for (const src of sources) {
  const r = results.filter((x) => x.source === src);
  const green = r.filter((x) => x.passes);
  console.log(
    src.padEnd(12),
    String(r.length).padStart(5),
    String(green.length).padStart(6),
    String(r.filter((x) => x.verdict === "PROVEN").length).padStart(7),
    String(r.filter((x) => x.verdict === "HOLLOW").length).padStart(7),
    String(r.filter((x) => x.verdict === "ERROR").length).padStart(6),
    String(green.filter((x) => !x.catchesRealBug).length).padStart(8),
  );
}
const decided = results.filter((x) => x.verdict === "PROVEN" || x.verdict === "HOLLOW");
const agree = decided.filter((x) => (x.verdict === "HOLLOW") === !x.catchesRealBug).length;
console.log(`\nverdict agrees with the real bug on ${agree}/${decided.length} decided tests (all sources)`);
