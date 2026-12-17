// Sabotage proxy for the Foreman attack.
//
// Sits in front of the app under test and forwards every request, except that HTML pages get a
// small script that keeps removing the criterion's promised text (for example "$80.00") from the
// page, including text that appears later through JavaScript. API calls, status codes and timing
// are untouched, so a test that only checks "the API returned 200" still passes here; a test that
// really checks what the user sees fails.
//
// The proxy also reports back what happened in the browser, so the attack can tell a real
// HOLLOW test apart from a sabotage that did not work:
//   GET /__foreman/ready  - the sabotage script ran on a page
//   POST /__foreman/gone  - promised text was really there, and was removed
//   GET /__foreman/miss   - the phrase was still visible after scrubbing (e.g. split across tags)
//   GET /__foreman/dead   - a click on a promised control was swallowed (the dead-control attack)
// The app never sees these requests, the proxy's port, or a Referer/Origin pointing at it.
import http from "node:http";
import zlib from "node:zlib";

// Runs in the browser. Removes each phrase from text and from text-like attributes, now and
// whenever the DOM changes, then checks the rendered text and reports a miss if it is still there.
const browserScript = (phrases, deadClicks = []) => `<script>(() => {
  const phrases = ${JSON.stringify(phrases)};
  const dead = ${JSON.stringify(deadClicks)};
  // Dead controls: a click on a control whose label is a promised one is swallowed before the app's
  // own handlers see it (window, capture phase), so the control is on screen and does nothing.
  if (dead.length) {
    const label = (el) => (el.getAttribute("aria-label") || el.value || el.textContent || "").replace(/\\s+/g, " ").trim().toLowerCase();
    const want = dead.map((d) => d.toLowerCase());
    window.addEventListener("click", (e) => {
      const el = e.target && e.target.closest && e.target.closest("button, a, [role=button], input[type=button], input[type=submit], summary");
      if (!el || !want.includes(label(el))) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      fetch("/__foreman/dead").catch(() => {});
    }, true);
  }
  const norm = (s) => String(s || "").replace(/\\s+/g, " ").toLowerCase();
  // Told at once and with a beacon, so a test that fails and closes the page can't lose the report.
  let told = false;
  const gone = () => { if (!told) { told = true; navigator.sendBeacon("/__foreman/gone"); } };
  const strip = (v) => {
    let out = v;
    for (const p of phrases) {
      const lp = p.toLowerCase();
      let i = out.toLowerCase().indexOf(lp);
      while (i >= 0) { out = out.slice(0, i) + out.slice(i + p.length); i = out.toLowerCase().indexOf(lp); }
    }
    if (out !== v) gone();
    return out;
  };
  const ATTRS = ["placeholder", "aria-label", "alt", "title", "value"];
  const scrub = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walker.currentNode; n; n = walker.nextNode()) {
      if (n.nodeType === 3) {
        const tag = n.parentNode && n.parentNode.nodeName;
        if (tag === "SCRIPT" || tag === "STYLE") continue;
        const v = strip(n.nodeValue);
        if (v !== n.nodeValue) n.nodeValue = v;
      } else if (n.nodeType === 1) {
        for (const a of ATTRS) if (n.hasAttribute && n.hasAttribute(a)) { const v = strip(n.getAttribute(a)); if (v !== n.getAttribute(a)) n.setAttribute(a, v); }
        if (n.shadowRoot) scrub(n.shadowRoot);
      }
    }
  };
  let reported = false;
  const check = () => {
    if (reported || !document.body || !phrases.length) return;
    const text = norm(document.body.innerText);
    if (phrases.some((p) => text.includes(norm(p)))) { reported = true; fetch("/__foreman/miss").catch(() => {}); }
  };
  const run = () => { scrub(document.documentElement); setTimeout(check, 50); };
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener("DOMContentLoaded", () => { run(); fetch("/__foreman/ready").catch(() => {}); });
})();</script>`;

const decode = (buf, enc) => {
  if (enc === "gzip") return zlib.gunzipSync(buf);
  if (enc === "deflate") return zlib.inflateSync(buf);
  if (enc === "br") return zlib.brotliDecompressSync(buf);
  return buf;
};

// Puts the script as early as possible without breaking the doctype (no quirks mode) and without
// matching <header>.
const inject = (html, script) => {
  const head = html.match(/<head(\s[^>]*)?>/i);
  if (head) return html.replace(head[0], head[0] + script);
  const doctype = html.match(/^\s*<!doctype[^>]*>/i);
  if (doctype) return doctype[0] + script + html.slice(doctype[0].length);
  return script + html;
};

// ---- API promises: change the promised value in the JSON answer ------------------------------
// "$.a.b[0].c" -> ["a", "b", 0, "c"]
const pathTokens = (jsonPath) => [...String(jsonPath).slice(1).matchAll(/\.([A-Za-z_]\w*)|\[(\d+)\]/g)].map((m) => (m[1] !== undefined ? m[1] : Number(m[2])));
// A clearly different value of the same type: numbers 2v+1 (so "close enough" checks still fail),
// strings get a prefix, booleans flip.
export const mutateValue = (v) => (typeof v === "number" ? v * 2 + 1 : typeof v === "boolean" ? !v : `FOREMAN-${v}`);

/** Rewrites every target whose value in `body` equals the promised value. Returns the changes. */
export const mutateJson = (body, targets) => {
  const changes = [];
  for (const t of targets) {
    const tokens = pathTokens(t.jsonPath);
    if (!tokens.length) continue;
    let node = body;
    for (const k of tokens.slice(0, -1)) node = node == null ? undefined : node[k];
    const last = tokens[tokens.length - 1];
    if (node == null || !(last in Object(node))) {
      changes.push({ target: t, applied: false, reason: "field missing" });
      continue;
    }
    if (node[last] !== t.value) {
      changes.push({ target: t, applied: false, reason: `value was ${JSON.stringify(node[last])}` });
      continue;
    }
    const to = mutateValue(node[last]);
    changes.push({ target: t, applied: true, from: node[last], to });
    node[last] = to;
  }
  return changes;
};

/**
 * Starts the proxy. Resolves with { server, stats } once listening, or rejects (e.g. EADDRINUSE).
 * stats.ready / stats.gone / stats.miss count reports from the browser. With apiTargets, JSON answers to the
 * matching method + path have the promised value changed; stats.api records what happened.
 * @param {{ port: number, upstream: string, phrases: string[], apiTargets?: object[] }} opts
 */
export function startSabotageProxy({ port, upstream, phrases, apiTargets = [], deadClicks = [] }) {
  const target = new URL(upstream);
  const self = `http://localhost:${port}`;
  const script = browserScript(phrases, deadClicks);
  const stats = { ready: 0, gone: 0, miss: 0, dead: 0, api: { matched: 0, mutated: 0, changes: [] } };
  const server = http.createServer((req, res) => {
    if (["/__foreman/ready", "/__foreman/gone", "/__foreman/miss", "/__foreman/dead"].includes(req.url)) {
      stats[req.url.slice("/__foreman/".length)] += 1;
      res.writeHead(204);
      return res.end();
    }
    // Hide the proxy from the app: same Host, Origin and Referer it would see without it.
    const headers = { ...req.headers, host: target.host, "accept-encoding": "identity" };
    for (const h of ["origin", "referer"]) if (headers[h]) headers[h] = String(headers[h]).split(self).join(target.origin);
    const up = http.request(
      { hostname: target.hostname, port: target.port, path: req.url, method: req.method, headers },
      (upRes) => {
        const out = { ...upRes.headers };
        // Keep the browser on the proxy when the app redirects to its own absolute URL.
        if (out.location) out.location = String(out.location).split(target.origin).join(self);
        const type = String(out["content-type"] || "");
        const reqPath = String(req.url || "").split("?")[0];
        const apiHits = apiTargets.filter((t) => t.method === req.method && t.path === reqPath);
        if (apiHits.length && type.includes("json")) {
          const parts = [];
          upRes.on("data", (c) => parts.push(c));
          upRes.on("end", () => {
            let raw = Buffer.concat(parts);
            try {
              raw = decode(raw, String(out["content-encoding"] || "").toLowerCase());
            } catch {
              // Not actually compressed.
            }
            let text = raw.toString("utf8");
            stats.api.matched += 1;
            try {
              const body = JSON.parse(text);
              const changes = mutateJson(body, apiHits);
              stats.api.changes.push(...changes);
              if (changes.some((c) => c.applied)) {
                stats.api.mutated += 1;
                text = JSON.stringify(body);
              }
            } catch {
              stats.api.changes.push({ applied: false, reason: "response was not JSON" });
            }
            delete out["content-length"];
            delete out["content-encoding"];
            res.writeHead(upRes.statusCode, out);
            res.end(text);
          });
          return;
        }
        if (!type.includes("text/html")) {
          res.writeHead(upRes.statusCode, out);
          upRes.pipe(res);
          return;
        }
        const chunks = [];
        upRes.on("data", (c) => chunks.push(c));
        upRes.on("end", () => {
          let raw = Buffer.concat(chunks);
          try {
            raw = decode(raw, String(out["content-encoding"] || "").toLowerCase());
          } catch {
            // Not actually compressed: use as is.
          }
          const charset = (type.match(/charset=([^;]+)/i) || [])[1] || "utf-8";
          const enc = /^(latin1|iso-8859-1|windows-1252)$/i.test(charset.trim()) ? "latin1" : "utf8";
          const body = inject(raw.toString(enc), script);
          delete out["content-length"];
          delete out["content-encoding"];
          // The injected inline script must be allowed to run.
          delete out["content-security-policy"];
          delete out["content-security-policy-report-only"];
          res.writeHead(upRes.statusCode, out);
          res.end(Buffer.from(body, enc));
        });
      },
    );
    up.on("error", (e) => {
      res.writeHead(502, { "content-type": "text/plain" });
      res.end(`sabotage proxy: upstream error ${e.message}`);
    });
    req.pipe(up);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => resolve({ server, stats }));
  });
}
