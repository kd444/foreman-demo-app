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
 * The sabotage counter-take removes exactly these phrases from the page; a test that still
 * passes without them never checked what the criterion promised (HOLLOW).
 */
export function sabotagePhrases(text) {
  const out = [];
  // A single quote only opens a phrase after a non-word character and only closes before one,
  // so apostrophes ("user's", "doesn't") are never read as quotes.
  const re = /(?<![\p{L}\p{N}_])'([^']{3,80})'(?![\p{L}\p{N}_])|"([^"]{3,80})"|\u201c([^\u201d]{3,80})\u201d|(?<![\p{L}\p{N}_])\u2018([^\u2019]{3,80})\u2019(?![\p{L}\p{N}_])/gu;
  for (const m of String(text || "").matchAll(re)) {
    const phrase = (m[1] || m[2] || m[3] || m[4]).trim();
    // Skip phrases with no letters or digits: there is nothing on the page to remove.
    if (phrase && /[\p{L}\p{N}]/u.test(phrase) && !out.includes(phrase)) out.push(phrase);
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
      };
    })
    .filter((t) => /^C\d+$/.test(t.id || "") && /^[0-9a-f]{64}$/.test(t.hash || ""));
}
