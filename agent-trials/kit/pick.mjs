// Foreman reads the promise and picks how to break the app where that promise lives.
// Each rule names the words it keys on, so the choice is explainable on the ticket.
const RULES = [
  { layer: "page", words: /\b(click|clicking|press|tap)\b/i, kind: "dead-click", says: (t) => `${t.label} does nothing` },
  { layer: "page", words: /'([^']+)'/, kind: "erase", says: (t, m) => `"${m[1]}" is erased from the page` },
  { layer: "api", words: /\b(saves?|stored?|persists?|becomes)\b/i, kind: "drop-write", says: (t) => `${t.method} ${t.path} answers ${t.fakeStatus} OK but saves nothing` },
  { layer: "terraform", words: /\bblocks? (all )?public access\b/i, kind: "open-up", says: (t) => `${t.resource} is set to allow public access` },
];

export function pickBreak(p) {
  for (const r of RULES) {
    if (r.layer !== p.layer) continue;
    const m = p.promise.match(r.words);
    if (m) return { kind: r.kind, because: m[0], says: r.says(p.target, m) };
  }
  return null;
}
