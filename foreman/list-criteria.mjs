// Emits the GitHub Actions matrix of approved criterion tests: matrix=[{id,hash,hash12,file,fileSha256}]
import { listCriterionTests } from "./criteria.mjs";

// FOREMAN_ONLY (a criterion id such as C5) narrows the run to that one test.
const only = String(process.env.FOREMAN_ONLY || "").trim().toUpperCase();
const tests = listCriterionTests().filter((t) => !only || t.id === only);
if (tests.length === 0) {
  console.error(only ? `No Foreman criterion test ${only} in tests/foreman` : "No Foreman criterion tests found in tests/foreman");
  process.exit(1);
}
console.log(`matrix=${JSON.stringify(tests)}`);
