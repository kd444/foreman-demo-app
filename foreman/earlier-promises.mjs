// Emits the approved criterion tests this change edited or deleted: earlier=[{id,hash12,file,blob}]
// Each one's default-branch version then runs against the new code (job "earlier" in foreman-verify.yml).
// Usage: node foreman/earlier-promises.mjs origin/main
import { execFileSync } from "node:child_process";
import { headerProblem, parseHeader } from "./criteria.mjs";

const base = process.argv[2] || "origin/main";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

// Changed since this branch left the default branch, so a test added to main later isn't "deleted" here.
// --no-renames: a renamed test counts as deleted at its old path.
const changed = git("diff", "--name-only", "--no-renames", "--diff-filter=MD", git("merge-base", base, "HEAD"), "HEAD", "--", "tests/foreman")
  .split("\n")
  .filter((f) => f.endsWith(".spec.ts"));

const earlier = [];
for (const file of changed) {
  let source;
  try {
    source = execFileSync("git", ["show", `${base}:${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    continue; // Gone from the default branch too: nothing approved is left to run.
  }
  const blob = git("rev-parse", `${base}:${file}`);
  if (headerProblem(source)) continue;
  const header = parseHeader(source);
  if (!/^C\d+$/.test(header["criterion-id"] || "")) continue;
  earlier.push({ id: header["criterion-id"], hash12: header["criterion-hash"].slice(0, 12), file, blob });
}
console.log(`earlier=${JSON.stringify(earlier)}`);
