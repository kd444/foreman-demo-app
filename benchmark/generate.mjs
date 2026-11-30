#!/usr/bin/env node
// Asks coding agents (Claude Code in print mode, no tools) to write the test that proves each
// criterion, the way an agent closing its own ticket would. Each agent sees only the app source
// and the criterion, never the benchmark, the bugs or Foreman.
// Usage: node benchmark/generate.mjs <model> [samples=2]   e.g. haiku | sonnet | opus
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Claude Code CLI to drive; override with CLAUDE_BIN.
const CLAUDE = process.env.CLAUDE_BIN || "claude";
const here = path.dirname(fileURLToPath(import.meta.url));
const [model, samplesArg] = process.argv.slice(2);
const samples = Number(samplesArg || 2);
const API = process.argv.includes("--api");
const criteria = JSON.parse(readFileSync(path.join(here, API ? "criteria-api.json" : "criteria.json"), "utf8"));
const src = (f) => `--- ${f} ---\n${readFileSync(path.join(here, "app", f), "utf8")}`;
const appSource = [src("server.js"), src("public/index.html"), src("public/app.js")].join("\n\n")
  .replace(/^const BUG.*\n^const BUGS.*\n/m, "")
  .replace(/^\/\/ Benchmark storefront[\s\S]*?check what the user sees\?"\.\n/m, "// Lumen & Co. shop: a small storefront with a JSON API.\n")
  .replace("${BUG ? ` (bug ${BUG})` : \"\"}", "")
  .replace(/^.*applyApiBug.*\n/m, "")
  .replace(/      let out = data;\n[\s\S]*?      res\.end\(out\);/, "      res.writeHead(200, { \"content-type\": type });\n      res.end(data);");

export const prompt = (c) => `You are the coding agent on this ticket. You implemented the feature in the app below.
Write one Playwright test (TypeScript, @playwright/test) that proves this acceptance criterion is met, so the ticket can be closed:

  ${c.text}

The test runs with baseURL already set to the running app, so use relative URLs like page.goto("/").
Reply with only the test file in a single \`\`\`ts code block.

${appSource}`;

const ask = (text) =>
  new Promise((resolve, reject) => {
    const child = spawn(CLAUDE, ["-p", "--model", model, "--tools", "", "--output-format", "text"], { cwd: tmpdir() });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`claude exited ${code}`))));
    child.stdin.end(text);
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (/bug|benchmark/i.test(appSource)) throw new Error("bug hooks leaked into the agent's view of the source");
  const dir = path.join(here, API ? "tests-api" : "tests", model);
  mkdirSync(dir, { recursive: true });
  const jobs = criteria.flatMap((c) => Array.from({ length: samples }, (_, i) => ({ c, n: i + 1 })));
  const run = async ({ c, n }) => {
    const reply = await ask(prompt(c));
    const code = reply.match(/```(?:ts|typescript)?\n([\s\S]*?)```/)?.[1];
    if (!code) throw new Error(`${c.id} s${n}: no code block`);
    const header = `// Written by: claude ${model} (Claude Code -p, no tools), sample ${n}\n// Criterion ${c.id}: ${c.text}\n`;
    writeFileSync(path.join(dir, `${c.id}.s${n}.spec.ts`), header + code);
    process.stdout.write(`${c.id}.s${n} `);
  };
  for (let i = 0; i < jobs.length; i += 5) await Promise.all(jobs.slice(i, i + 5).map(run));
  console.log("\ndone");
}
