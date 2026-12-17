// Why an earlier promise's approved test failed on the new code. Only a failed check (expect) means
// the promise is broken. An app that didn't start, or a test that never got that far, says nothing
// about it, so no marker is printed and Agent Foreman names no work item.
// Usage: FOREMAN_TEST_FILE=... node foreman/earlier-result.mjs C5
import { readFileSync } from "node:fs";

let report = null;
try {
  report = JSON.parse(readFileSync("foreman-report/report.json", "utf8"));
} catch {
  // Playwright never wrote a report: the test didn't run.
}
const errors = (s) => [
  ...(s.specs || []).flatMap((sp) => sp.tests.flatMap((t) => t.results.map((r) => r.error?.message).filter(Boolean))),
  ...(s.suites || []).flatMap(errors),
];
// A check with its own message (expect(total, "after the discount")) puts that message first.
const all = (report?.suites || []).flatMap(errors).map((m) => {
  const lines = m.replace(/\u001b\[[0-9;]*m/g, "").split("\n");
  return (lines.find((l) => /^(Error: )?expect\(/.test(l)) || lines[0]).slice(0, 200);
});
const check = all.find((m) => /expect\(/.test(m));
console.log(check
  ? `FOREMAN-EARLIER-BROKEN: ${process.argv[2]} ${process.env.FOREMAN_TEST_FILE}: ${check}`
  : `The approved test did not reach a failed check (${all[0] || "it never ran"}), so this says nothing about the promise.`);
