// Shared helpers: criterion hashing and Foreman test-header parsing.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export function normalizeCriterionText(text) {
  return text.trim().replace(/\s+/g, " ");
}

export function criterionHash(text) {
  return createHash("sha256").update(normalizeCriterionText(text), "utf8").digest("hex");
}

export function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

/** Parses "// foreman-<key>: <value>" header lines from a generated test file. */
export function parseHeader(source) {
  const header = {};
  for (const line of source.split("\n")) {
    const m = line.match(/^\/\/\s*foreman-([a-z-]+):\s*(.*)$/);
    if (m) header[m[1]] = m[2].trim();
    else if (line.trim() && !line.startsWith("//")) break;
  }
  return header;
}

// Quoted phrases in a criterion, with where they start: 'single', "double" or curly quotes. A single
// quote only opens a phrase after a non-word character and only closes before one, so apostrophes
// ("user's", "doesn't") are never read as quotes. Backtick spans are API promises, not text.
function quotedPhrases(text) {
  const out = [];
  const re = /(?<![\p{L}\p{N}_])'([^']{3,80})'(?![\p{L}\p{N}_])|"([^"]{3,80})"|\u201c([^\u201d]{3,80})\u201d|(?<![\p{L}\p{N}_])\u2018([^\u2019]{3,80})\u2019(?![\p{L}\p{N}_])/gu;
  const src = String(text || "").replace(/`[^`]*`/g, (m) => " ".repeat(m.length));
  for (const m of src.matchAll(re)) {
    const phrase = (m[1] || m[2] || m[3] || m[4]).trim();
    // Skip phrases with no letters or digits: there is nothing on the page to remove.
    if (phrase && /[\p{L}\p{N}]/u.test(phrase)) out.push({ phrase, before: src.slice(0, m.index) });
  }
  return out;
}

// "clicks 'Clear completed'", "clicking the 'Save' button", "presses 'Submit'": a control the user uses.
const CLICK_VERB = /\b(?:click|clicks|clicking|clicked|press|presses|pressing|pressed|tap|taps|tapping|tapped)\s+(?:on\s+)?(?:the\s+)?$/i;

/**
 * What's wrong with a test's header, or null. The attacks break what the criterion-text line says,
 * so that text must be the one criterion-hash was made from: otherwise a test could keep the right
 * hash and have something easier broken. Agent Foreman makes the same check against Jira's text.
 * A repeated line is refused too, because two readers could pick different ones.
 */
export function headerProblem(source) {
  const count = {};
  for (const line of source.split("\n")) {
    const m = line.match(/^\/\/\s*foreman-([a-z-]+):\s*(.*)$/);
    if (m) count[m[1]] = (count[m[1]] || 0) + 1;
    else if (line.trim() && !line.startsWith("//")) break;
  }
  if (count["criterion-id"] > 1) return "its header names more than one criterion id";
  if (count["criterion-hash"] > 1 || count["criterion-text"] > 1) return "its header states the criterion more than once";
  const header = parseHeader(source);
  if (!header["criterion-text"]) return "its header has no foreman-criterion-text line";
  if (criterionHash(header["criterion-text"]) !== header["criterion-hash"]) return "its foreman-criterion-text does not match its foreman-criterion-hash";
  return null;
}

/**
 * Controls a criterion promises work: a quoted label right after click / press / tap, e.g.
 * "after the user clicks 'Clear completed', ..." -> ["Clear completed"]. The dead-control attack
 * makes exactly that control do nothing; a test that still passes never checked what it does.
 */
export function clickTargets(text) {
  const out = [];
  for (const { phrase, before } of quotedPhrases(text)) if (CLICK_VERB.test(before) && !out.includes(phrase)) out.push(phrase);
  return out;
}

/**
 * The on-screen text a criterion promises: every quoted phrase in its text, e.g.
 * "the user sees 'Check your inbox' within 2 seconds" -> ["Check your inbox"].
 * The sabotage attack removes exactly these phrases from the page; a test that still
 * passes without them never checked what the criterion promised (HOLLOW).
 * A control's label (clickTargets) is not promised text: erasing it only stops the test finding it.
 */
export function sabotagePhrases(text) {
  const clicks = clickTargets(text);
  const out = [];
  for (const { phrase } of quotedPhrases(text)) if (!clicks.includes(phrase) && !out.includes(phrase)) out.push(phrase);
  return out;
}

/**
 * API promises a criterion makes, written in backticks, for example
 *   `POST /api/refund $.refundedCents == 2000`
 * The mutated-response attack changes exactly that value in the API's JSON answer; a test
 * that still passes never checked it (HOLLOW).
 */
export function apiTargets(text) {
  const out = [];
  const re = /`(GET|POST|PUT|PATCH|DELETE) (\/[^\s`]*) \$((?:\.[A-Za-z_]\w*|\[\d+\])+) == ([^`]+)`/g;
  for (const m of String(text || "").matchAll(re)) {
    let value;
    try {
      value = JSON.parse(m[4].trim());
    } catch {
      continue;
    }
    if (["number", "string", "boolean"].includes(typeof value)) out.push({ method: m[1], path: m[2], jsonPath: `$${m[3]}`, value });
  }
  return out;
}

export function listCriterionTests(dir = "tests/foreman") {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".spec.ts"))
    .sort()
    .map((f) => {
      const file = path.join(dir, f);
      const source = readFileSync(file);
      const header = parseHeader(source.toString("utf8"));
      return {
        id: header["criterion-id"],
        hash: header["criterion-hash"],
        hash12: (header["criterion-hash"] || "").slice(0, 12),
        file,
        fileSha256: sha256(source),
        // JSON string so it survives the Actions matrix as one env value.
        sabotage: JSON.stringify(sabotagePhrases(header["criterion-text"])),
        api: JSON.stringify(apiTargets(header["criterion-text"])),
        click: JSON.stringify(clickTargets(header["criterion-text"])),
      };
    })
    .filter((t) => /^C\d+$/.test(t.id || "") && /^[0-9a-f]{64}$/.test(t.hash || ""));
}

/**
 * The verdict when a criterion promises several values and Foreman broke each one on its own.
 * Every promised value must be caught: a test that notices the refund but not the fee only
 * proves half the promise, so one value that stayed green makes the whole test HOLLOW.
 * outcomes: [{ label, kind: "caught" | "passed" | "error", skipped?, why? }]
 */
export function decideEveryValue(outcomes) {
  const missed = outcomes.find((o) => o.kind === "passed");
  if (missed) return { marker: "FOREMAN-HOLLOW", missed, skipped: outcomes.some((o) => o.skipped) };
  const error = outcomes.find((o) => o.kind === "error");
  if (error) return { marker: "FOREMAN-COUNTER-TAKE-ERROR", error };
  if (outcomes.length && outcomes.every((o) => o.kind === "caught")) return { marker: "FOREMAN-COUNTER-TAKE-CAUGHT", caught: outcomes };
  return { marker: "FOREMAN-COUNTER-TAKE-ERROR", error: { label: "", why: "no promised value was tested" } };
}
