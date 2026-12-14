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

/**
 * The on-screen text a criterion promises: every quoted phrase in its text, e.g.
 * "the user sees 'Check your inbox' within 2 seconds" -> ["Check your inbox"].
 * The sabotage attack removes exactly these phrases from the page; a test that still
 * passes without them never checked what the criterion promised (HOLLOW).
 */
export function sabotagePhrases(text) {
  const out = [];
  // A single quote only opens a phrase after a non-word character and only closes before one,
  // so apostrophes ("user's", "doesn't") are never read as quotes.
  const re = /(?<![\p{L}\p{N}_])'([^']{3,80})'(?![\p{L}\p{N}_])|"([^"]{3,80})"|\u201c([^\u201d]{3,80})\u201d|(?<![\p{L}\p{N}_])\u2018([^\u2019]{3,80})\u2019(?![\p{L}\p{N}_])/gu;
  // Backtick spans are API promises (apiTargets), not on-screen text.
  for (const m of String(text || "").replace(/`[^`]*`/g, " ").matchAll(re)) {
    const phrase = (m[1] || m[2] || m[3] || m[4]).trim();
    // Skip phrases with no letters or digits: there is nothing on the page to remove.
    if (phrase && /[\p{L}\p{N}]/u.test(phrase) && !out.includes(phrase)) out.push(phrase);
  }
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
