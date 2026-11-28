#!/usr/bin/env node
// Foreman counter-take: tries to make a passing criterion test fail on purpose.
//
//   node foreman/counter-take.mjs sabotage   # same build, criterion text removed from the page
//   node foreman/counter-take.mjs base <dir> # the code before the test existed (a checked-out worktree)
//
// The step SUCCEEDS when the test FAILS (the proof can fail, so it means something).
// The step FAILS when the test still PASSES, and prints a FOREMAN-HOLLOW line that the Forge app
// reads from the job log. Anything else (no tests ran, server never started) prints
// FOREMAN-COUNTER-TAKE-ERROR and also fails the step, so Foreman reports "couldn't verify",
// never "proven".
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { startSabotageProxy } from "./sabotage-proxy.mjs";

const [mode, baseDir] = process.argv.slice(2);
const file = process.env.FOREMAN_TEST_FILE;
const id = process.env.FOREMAN_CRITERION_ID || "criterion";
if (!file || !["sabotage", "base"].includes(mode)) {
  console.error("Usage: FOREMAN_TEST_FILE=... node foreman/counter-take.mjs sabotage|base [dir]");
  process.exit(2);
}

const fail = (tag, msg) => {
  console.log(`${tag}: ${id} ${mode}: ${msg}`);
  process.exit(1);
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
  return msg.replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0].slice(0, 200);
};

let result;
if (mode === "sabotage") {
  const phrases = JSON.parse(process.env.FOREMAN_SABOTAGE || "[]");
  if (!phrases.length) fail("FOREMAN-COUNTER-TAKE-ERROR", "criterion quotes no on-screen text to sabotage");
  const proxy = startSabotageProxy({ port: 3001, upstream: "http://localhost:3000", phrases });
  result = await runPlaywright({
    cwd: process.cwd(),
    env: { FOREMAN_BASE_URL: "http://localhost:3001" },
    outDir: "test-results/counter-take-sabotage",
  });
  proxy.close();
  console.log(`Sabotaged: removed ${phrases.map((p) => `"${p}"`).join(", ")} from every page.`);
} else {
  if (!baseDir || !existsSync(path.join(baseDir, "server.js"))) fail("FOREMAN-COUNTER-TAKE-ERROR", "no base build checked out");
  // The workflow copied this commit's approved test file and Playwright config into the base
  // worktree, so the same test runs against the older app code.
  result = await runPlaywright({
    cwd: baseDir,
    env: {},
    outDir: path.join(process.cwd(), "test-results/counter-take-base"),
  });
  const baseSha = readFileSync(path.join(baseDir, ".foreman-base-sha"), "utf8").trim();
  console.log(`Base build: ${baseSha}`);
}

const { stats } = result;
if (!stats || stats.expected + stats.unexpected === 0) {
  fail("FOREMAN-COUNTER-TAKE-ERROR", `the test never ran (exit ${result.status}). ${result.stderr.split("\n").slice(-3).join(" ")}`);
}
if (stats.unexpected > 0) {
  console.log(`FOREMAN-COUNTER-TAKE-CAUGHT: ${id} ${mode}: the test failed as it should: ${firstError(result.report)}`);
  process.exit(0);
}
fail(
  "FOREMAN-HOLLOW",
  mode === "sabotage"
    ? "the test still passed with the criterion's promised text removed from the page"
    : "the test already passed on the code from before it was written",
);
