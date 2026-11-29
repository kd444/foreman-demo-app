#!/usr/bin/env node
// Starts the services a criterion test depends on, from other repos, before the test runs.
//
// foreman.deps.json (in the repo under test) lists them:
//   [{ "repo": "owner/name", "ref": "main", "start": "node server.js", "port": 4000, "health": "/health" }]
// Each repo is cloned at `ref` (read-only deploy key in FOREMAN_DEPS_SSH_KEY when it is private),
// started in the background on `port`, and must answer `health` before the test begins.
// For each one this prints a log line Agent Foreman reads and stores with the proof:
//   FOREMAN-DEPENDS: owner/name@<full commit sha>
// When that repo changes later, Foreman flags the proven criteria that depended on it.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const deps = JSON.parse(readFileSync("foreman.deps.json", "utf8"));
const root = path.resolve("..", "foreman-deps");
mkdirSync(root, { recursive: true });

const env = { ...process.env };
if (process.env.DEPS_KEY) {
  const keyFile = path.join(homedir(), ".ssh", "foreman_deps");
  mkdirSync(path.dirname(keyFile), { recursive: true });
  writeFileSync(keyFile, process.env.DEPS_KEY.trim() + "\n", { mode: 0o600 });
  env.GIT_SSH_COMMAND = `ssh -i ${keyFile} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new`;
}

const waitFor = async (url, ms = 30000) => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
};

for (const d of deps) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(d.repo || "") || !/^[\w./-]+$/.test(d.ref || "main")) {
    console.log(`FOREMAN-DEPENDS-ERROR: bad entry ${JSON.stringify(d)}`);
    process.exit(1);
  }
  const dir = path.join(root, d.repo.replace("/", "__"));
  const url = process.env.DEPS_KEY ? `git@github.com:${d.repo}.git` : `https://github.com/${d.repo}.git`;
  if (!existsSync(dir)) execFileSync("git", ["clone", "--quiet", "--branch", d.ref || "main", url, dir], { env, stdio: "inherit" });
  const sha = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const [cmd, ...args] = String(d.start || "node server.js").split(" ");
  const child = spawn(cmd, args, { cwd: dir, env: { ...process.env, PORT: String(d.port) }, detached: true, stdio: "ignore" });
  child.unref();
  const ok = await waitFor(`http://localhost:${d.port}${d.health || "/"}`);
  if (!ok) {
    console.log(`FOREMAN-DEPENDS-ERROR: ${d.repo}@${sha} did not start on port ${d.port}`);
    process.exit(1);
  }
  console.log(`FOREMAN-DEPENDS: ${d.repo}@${sha}`);
}
