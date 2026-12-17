#!/usr/bin/env node
// Foreman attack: tries to make a passing criterion test fail on purpose.
//
//   node foreman/counter-take.mjs sabotage   # same build, criterion text removed from the page
//   node foreman/counter-take.mjs click      # same build, the promised control does nothing
//   node foreman/counter-take.mjs base <dir> # the code before the test existed (a checked-out worktree)
//
// SABOTAGE decides. For each quoted phrase on its own, the test is rerun with that phrase removed.
//  - The test fails on an assertion (expect) for every phrase, the phrase really was on the page and
//    was removed, and the test passes through the same proxy with nothing broken -> CAUGHT, step succeeds.
//  - The test still passes for a phrase -> FOREMAN-HOLLOW, step fails.
//  - Anything else (the test failed on a click/navigation, the sabotage script never ran, the
//    phrase was still visible after scrubbing, no test ran) -> FOREMAN-COUNTER-TAKE-ERROR, step
//    fails, and Foreman reports "couldn't verify", never "proven" or "hollow".
// BASE is supporting evidence only and never fails the step: it prints CAUGHT (the test fails on
// the old code) or FOREMAN-BASE-INCONCLUSIVE (the old code may already have had the feature).
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { startSabotageProxy } from "./sabotage-proxy.mjs";
import { decideEveryValue } from "./criteria.mjs";

const [mode, baseDir] = process.argv.slice(2);
const file = process.env.FOREMAN_TEST_FILE;
const id = process.env.FOREMAN_CRITERION_ID || "criterion";
const PROXY_PORT = Number(process.env.FOREMAN_PROXY_PORT || 3001);
if (!file || !["sabotage", "api", "click", "base"].includes(mode)) {
  console.error("Usage: FOREMAN_TEST_FILE=... node foreman/counter-take.mjs sabotage|api|click|base [dir]");
  process.exit(2);
}

const say = (tag, msg) => console.log(`${tag}: ${id} ${mode}: ${msg}`);
const fail = (tag, msg) => {
  say(tag, msg);
  // The base-build attack only reports; it never fails the job.
  process.exit(mode === "base" ? 0 : 1);
};

// Runs Playwright once and returns its JSON stats (expected = passed, unexpected = failed).
// Async on purpose: the sabotage proxy runs in this same process and must keep serving.
const runPlaywright = ({ cwd, env, outDir }) =>
  new Promise((resolve) => {
    const child = spawn("npx", ["playwright", "test", file, "--reporter=json", `--output=${outDir}`], {
      cwd,
      env: { ...process.env, ...env },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (c) => (stdout += c));
    child.stderr.on("data", (c) => (stderr += c));
    child.on("close", (status) => {
      let report = null;
      try {
        report = JSON.parse(stdout);
      } catch {
        // Not JSON: Playwright itself failed to start.
      }
      resolve({ status, stats: report?.stats || null, stderr: stderr.slice(-2000), report });
    });
  });

const firstError = (report) => {
  const walk = (s) => [
    ...(s.specs || []).flatMap((sp) => sp.tests.flatMap((t) => t.results.map((x) => x.error?.message).filter(Boolean))),
    ...(s.suites || []).flatMap(walk),
  ];
  const msg = (report?.suites || []).flatMap(walk)[0] || "";
  // A check with its own message (expect(total, "after the discount")) puts that message first.
  const lines = msg.replace(/\u001b\[[0-9;]*m/g, "").split("\n");
  return (lines.find((l) => /^(Error: )?expect\(/.test(l)) || lines[0]).slice(0, 200);
};
// Only an assertion failing proves the test checks something. A click or navigation that timed
// out (e.g. the criterion quoted a button label the test needs) proves nothing.
const isAssertion = (msg) => /expect\(/.test(msg);
// Where the app under test listens (Playwright's webServer starts it). Set FOREMAN_APP_URL, for
// example with the repository variable of the same name, if it isn't http://localhost:3000.
const APP_URL = process.env.FOREMAN_APP_URL || "http://localhost:3000";
const ran = (r) => r.stats && r.stats.expected + r.stats.unexpected > 0;
// Every test skipped (test.skip / test.fixme) and Playwright exited 0: green whatever the page or
// API does. That is a test that can never fail, so it counts as HOLLOW, not "couldn't verify".
const skippedOnly = (r) => r.status === 0 && r.stats && !ran(r) && r.stats.skipped > 0;
// A failure only counts when nothing but the break explains it. The proxy itself changes things (the
// page's address, for one), so before crediting a test, run it through the same proxy with nothing
// broken: it has to pass there. Ends the step as an error if it doesn't.
const passesUnbroken = async () => {
  const proxy = await startSabotageProxy({ port: PROXY_PORT, upstream: APP_URL, phrases: [] }).catch((e) =>
    fail("FOREMAN-COUNTER-TAKE-ERROR", `could not start the sabotage proxy on port ${PROXY_PORT}: ${e.code || e.message}`));
  const r = await runPlaywright({ cwd: process.cwd(), env: { FOREMAN_BASE_URL: `http://localhost:${PROXY_PORT}` }, outDir: "test-results/counter-take-control" });
  proxy.server.close();
  console.log(`Nothing broken: test ${!ran(r) ? "did not run" : r.stats.unexpected ? "failed" : "passed"}.`);
  if (!ran(r)) fail("FOREMAN-COUNTER-TAKE-ERROR", `the test never ran with nothing broken (exit ${r.status})`);
  if (r.stats.unexpected > 0) fail("FOREMAN-COUNTER-TAKE-ERROR", `the test also fails through Foreman's proxy with nothing broken, so its failure proves nothing (${firstError(r.report)})`);
};
const SKIPPED = "the test is skipped (test.skip or test.fixme), so it passes whatever the app does";

if (mode === "sabotage") {
  const phrases = JSON.parse(process.env.FOREMAN_SABOTAGE || "[]");
  if (!phrases.length) fail("FOREMAN-COUNTER-TAKE-ERROR", "criterion quotes no on-screen text to sabotage");
  const outcomes = [];
  for (const [i, phrase] of phrases.entries()) {
    let proxy;
    try {
      proxy = await startSabotageProxy({ port: PROXY_PORT, upstream: APP_URL, phrases: [phrase] });
    } catch (e) {
      fail("FOREMAN-COUNTER-TAKE-ERROR", `could not start the sabotage proxy on port ${PROXY_PORT}: ${e.code || e.message}`);
    }
    const r = await runPlaywright({
      cwd: process.cwd(),
      env: { FOREMAN_BASE_URL: `http://localhost:${PROXY_PORT}` },
      outDir: `test-results/counter-take-sabotage-${i + 1}`,
    });
    proxy.server.close();
    const { ready, gone, miss } = proxy.stats;
    const err = firstError(r.report);
    console.log(`Sabotaged "${phrase}": test ${!ran(r) ? "did not run" : r.stats.unexpected ? "failed" : "passed"}; sabotage script ran on ${ready} page(s), removed the phrase on ${gone}, phrase still visible on ${miss}.`);
    if (skippedOnly(r)) outcomes.push({ phrase, kind: "passed", skipped: true });
    else if (!ran(r)) outcomes.push({ phrase, kind: "error", why: `the test never ran (exit ${r.status})` });
    else if (r.stats.unexpected > 0 && isAssertion(err) && gone > 0) outcomes.push({ phrase, kind: "caught", why: err });
    else if (r.stats.unexpected > 0 && !isAssertion(err)) outcomes.push({ phrase, kind: "error", why: `the test failed before any assertion (${err})` });
    else if (ready === 0) outcomes.push({ phrase, kind: "error", why: "the sabotage script never ran on the page" });
    else if (miss > 0) outcomes.push({ phrase, kind: "error", why: "the phrase was still visible after sabotage (for example split across tags)" });
    else if (r.stats.unexpected > 0) outcomes.push({ phrase, kind: "error", why: `the promised text never appeared, so the break never happened; the test failed on something else (${err})` });
    else outcomes.push({ phrase, kind: "passed" });
  }
  // Every promised phrase must be caught on its own (criteria.mjs decideEveryValue).
  const d = decideEveryValue(outcomes.map((o) => ({ ...o, label: `"${o.phrase}"` })));
  if (d.marker === "FOREMAN-COUNTER-TAKE-CAUGHT") {
    await passesUnbroken();
    say("FOREMAN-COUNTER-TAKE-CAUGHT", `the test failed as it should with each promised phrase removed: ${d.caught.map((o) => `${o.label}: ${o.why}`).join("; ")}`);
    process.exit(0);
  }
  if (d.marker === "FOREMAN-COUNTER-TAKE-ERROR") fail("FOREMAN-COUNTER-TAKE-ERROR", `${d.error.label}: ${d.error.why}`);
  if (d.skipped) fail("FOREMAN-HOLLOW", SKIPPED);
  fail("FOREMAN-HOLLOW", phrases.length > 1
    ? `the test still passed with ${d.missed.label} removed from the page (it checks only part of the promise)`
    : "the test still passed with the criterion's promised text removed from the page");
}

// Controls the criterion promises work (criteria.mjs clickTargets: "clicks 'Clear completed'"): for
// each one on its own, rerun the test with that control on screen but doing nothing. Only an
// assertion failing after a swallowed click counts as caught; if the test never clicked the control, the break never
// happened, which is an error, never HOLLOW.
if (mode === "click") {
  const targets = JSON.parse(process.env.FOREMAN_CLICK_TARGETS || "[]");
  if (!targets.length) fail("FOREMAN-COUNTER-TAKE-ERROR", "criterion names no control to break");
  const outcomes = [];
  for (const [i, target] of targets.entries()) {
    let proxy;
    try {
      proxy = await startSabotageProxy({ port: PROXY_PORT, upstream: APP_URL, phrases: [], deadClicks: [target] });
    } catch (e) {
      fail("FOREMAN-COUNTER-TAKE-ERROR", `could not start the sabotage proxy on port ${PROXY_PORT}: ${e.code || e.message}`);
    }
    const r = await runPlaywright({
      cwd: process.cwd(),
      env: { FOREMAN_BASE_URL: `http://localhost:${PROXY_PORT}` },
      outDir: `test-results/counter-take-click-${i + 1}`,
    });
    proxy.server.close();
    const { ready, dead } = proxy.stats;
    const err = firstError(r.report);
    console.log(`Made "${target}" do nothing: test ${!ran(r) ? "did not run" : r.stats.unexpected ? "failed" : "passed"}; page script ran on ${ready} page(s), ${dead} click(s) on "${target}" swallowed.`);
    if (skippedOnly(r)) outcomes.push({ target, kind: "passed", skipped: true });
    else if (!ran(r)) outcomes.push({ target, kind: "error", why: `the test never ran (exit ${r.status})` });
    else if (r.stats.unexpected > 0 && isAssertion(err) && dead > 0) outcomes.push({ target, kind: "caught", why: err });
    else if (r.stats.unexpected > 0 && !isAssertion(err)) outcomes.push({ target, kind: "error", why: `the test failed before any assertion (${err})` });
    else if (dead === 0) outcomes.push({ target, kind: "error", why: `the test never clicked "${target}", so the break never happened` });
    else outcomes.push({ target, kind: "passed" });
  }
  const d = decideEveryValue(outcomes.map((o) => ({ ...o, label: `"${o.target}"` })));
  if (d.marker === "FOREMAN-COUNTER-TAKE-CAUGHT") {
    await passesUnbroken();
    say("FOREMAN-COUNTER-TAKE-CAUGHT", `the test failed as it should with each promised control doing nothing: ${d.caught.map((o) => `${o.label}: ${o.why}`).join("; ")}`);
    process.exit(0);
  }
  if (d.marker === "FOREMAN-COUNTER-TAKE-ERROR") fail("FOREMAN-COUNTER-TAKE-ERROR", `${d.error.label}: ${d.error.why}`);
  if (d.skipped) fail("FOREMAN-HOLLOW", SKIPPED);
  fail("FOREMAN-HOLLOW", `the test still passed with the ${d.missed.label} button doing nothing`);
}

// API promises (criteria.mjs apiTargets): for each one on its own, rerun the test with the promised
// value changed in the API's JSON answer. Same rules as the page sabotage: only an assertion
// failure counts as caught, and a change that never reached the test is an error, never HOLLOW.
if (mode === "api") {
  const targets = JSON.parse(process.env.FOREMAN_API_TARGETS || "[]");
  if (!targets.length) fail("FOREMAN-COUNTER-TAKE-ERROR", "criterion declares no API promise to change");
  const outcomes = [];
  for (const [i, t] of targets.entries()) {
    const label = `${t.method} ${t.path} ${t.jsonPath}`;
    let proxy;
    try {
      proxy = await startSabotageProxy({ port: PROXY_PORT, upstream: APP_URL, phrases: [], apiTargets: [t] });
    } catch (e) {
      fail("FOREMAN-COUNTER-TAKE-ERROR", `could not start the proxy on port ${PROXY_PORT}: ${e.code || e.message}`);
    }
    const r = await runPlaywright({
      cwd: process.cwd(),
      env: { FOREMAN_BASE_URL: `http://localhost:${PROXY_PORT}` },
      outDir: `test-results/counter-take-api-${i + 1}`,
    });
    proxy.server.close();
    const applied = proxy.stats.api.changes.find((c) => c.applied);
    const err = firstError(r.report);
    if (applied) console.log(`FOREMAN-API-MUTATION: ${id} ${label} ${JSON.stringify(applied.from)} -> ${JSON.stringify(applied.to)}`);
    console.log(`Changed ${label}: ${applied ? `${JSON.stringify(applied.from)} -> ${JSON.stringify(applied.to)}` : "never applied"} on ${proxy.stats.api.matched} response(s); test ${!ran(r) ? "did not run" : r.stats.unexpected ? "failed" : "passed"}.`);
    if (skippedOnly(r)) outcomes.push({ label, kind: "passed", skipped: true });
    else if (!ran(r)) outcomes.push({ label, kind: "error", why: `the test never ran (exit ${r.status})` });
    else if (!applied) {
      const seen = proxy.stats.api.changes.map((c) => c.reason).filter(Boolean)[0];
      outcomes.push({ label, kind: "error", why: proxy.stats.api.matched ? `the promised value never appeared (${seen})` : "the promised response never passed through Foreman (mocked, or called a different way)" });
    } else if (r.stats.unexpected > 0 && isAssertion(err)) outcomes.push({ label, kind: "caught", why: err, to: applied.to });
    else if (r.stats.unexpected > 0) outcomes.push({ label, kind: "error", why: `the test failed before any assertion (${err})` });
    else outcomes.push({ label, kind: "passed" });
  }
  // Every promised value must be caught on its own (criteria.mjs decideEveryValue).
  const d = decideEveryValue(outcomes);
  if (d.marker === "FOREMAN-COUNTER-TAKE-CAUGHT") {
    await passesUnbroken();
    say("FOREMAN-COUNTER-TAKE-CAUGHT", `the test failed as it should with each promised value changed: ${d.caught.map((o) => `${o.label} to ${JSON.stringify(o.to)}: ${o.why}`).join("; ")}`);
    process.exit(0);
  }
  if (d.marker === "FOREMAN-COUNTER-TAKE-ERROR") fail("FOREMAN-COUNTER-TAKE-ERROR", `${d.error.label}: ${d.error.why}`);
  if (d.skipped) fail("FOREMAN-HOLLOW", SKIPPED);
  fail("FOREMAN-HOLLOW", targets.length > 1
    ? `the test still passed with ${d.missed.label} changed (it checks only part of the promise)`
    : "the test still passed with the API's promised value changed");
}

// mode === "base"
if (!baseDir || !existsSync(path.join(baseDir, "server.js"))) fail("FOREMAN-BASE-INCONCLUSIVE", "no base build to run against");
// The workflow copied this commit's approved test file and Playwright config into the base
// worktree, so the same test runs against the older app code.
const r = await runPlaywright({ cwd: baseDir, env: {}, outDir: path.join(process.cwd(), "test-results/counter-take-base") });
const baseSha = existsSync(path.join(baseDir, ".foreman-base-sha")) ? readFileSync(path.join(baseDir, ".foreman-base-sha"), "utf8").trim() : "unknown";
console.log(`Base build: ${baseSha}`);
if (ran(r) && r.stats.unexpected > 0) {
  say("FOREMAN-COUNTER-TAKE-CAUGHT", `the test failed on the code from before it was written: ${firstError(r.report)}`);
  process.exit(0);
}
fail("FOREMAN-BASE-INCONCLUSIVE", ran(r) ? "the test also passes on the code from before it was written (the feature may predate the test)" : `the test did not run on the base build (exit ${r.status})`);
