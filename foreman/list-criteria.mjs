// Emits the GitHub Actions matrix of approved criterion tests: matrix=[{id,hash,hash12,file,fileSha256}]
import { readFileSync } from "node:fs";
import { headerProblem, listCriterionTests } from "./criteria.mjs";

// FOREMAN_ONLY (a criterion id such as C5) narrows the run to that one test.
const only = String(process.env.FOREMAN_ONLY || "").trim().toUpperCase();
const tests = listCriterionTests().filter((t) => !only || t.id === only);
if (tests.length === 0) {
  console.error(only ? `No Foreman criterion test ${only} in tests/foreman` : "No Foreman criterion tests found in tests/foreman");
  process.exit(1);
}
// Refuse a test whose header would make Foreman break something other than the criterion's promise.
const bad = tests.map((t) => ({ file: t.file, why: headerProblem(readFileSync(t.file, "utf8")) })).filter((t) => t.why);
if (bad.length) {
  for (const b of bad) console.error(`${b.file}: ${b.why}. Regenerate it with foreman/new-test.mjs.`);
  process.exit(1);
}
console.log(`matrix=${JSON.stringify(tests)}`);
