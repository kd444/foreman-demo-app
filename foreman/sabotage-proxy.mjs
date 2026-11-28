// Sabotage proxy for the Foreman counter-take.
//
// Sits in front of the app under test and forwards every request unchanged, except that HTML
// pages get a small script injected that keeps deleting the criterion's promised text from the
// page (for example "Check your inbox"), including text that appears later through JavaScript.
// Everything else (API calls, status codes, timing) is untouched, so a test that only checks
// "the API returned 200" still passes here. A test that really checks what the user sees fails.
import http from "node:http";

// Runs in the browser. Removes each phrase from every text node, now and whenever the DOM changes.
const browserScript = (phrases) => `<script>(() => {
  const phrases = ${JSON.stringify(phrases)}.map((p) => p.toLowerCase());
  const scrub = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      let v = n.nodeValue;
      for (const p of phrases) {
        let i = v.toLowerCase().indexOf(p);
        while (i >= 0) { v = v.slice(0, i) + v.slice(i + p.length); i = v.toLowerCase().indexOf(p); }
      }
      if (v !== n.nodeValue) n.nodeValue = v;
    }
  };
  new MutationObserver(() => scrub(document.documentElement))
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener("DOMContentLoaded", () => scrub(document.documentElement));
})();</script>`;

/**
 * Starts the proxy. Returns the http.Server; call server.close() when done.
 * @param {{ port: number, upstream: string, phrases: string[] }} opts
 */
export function startSabotageProxy({ port, upstream, phrases }) {
  const target = new URL(upstream);
  const inject = browserScript(phrases);
  const server = http.createServer((req, res) => {
    const headers = { ...req.headers, host: target.host, "accept-encoding": "identity" };
    const up = http.request(
      { hostname: target.hostname, port: target.port, path: req.url, method: req.method, headers },
      (upRes) => {
        const type = String(upRes.headers["content-type"] || "");
        if (!type.includes("text/html")) {
          res.writeHead(upRes.statusCode, upRes.headers);
          upRes.pipe(res);
          return;
        }
        let body = "";
        upRes.setEncoding("utf8");
        upRes.on("data", (c) => (body += c));
        upRes.on("end", () => {
          // Inject as early as possible so the observer sees every later change.
          const out = /<head[^>]*>/i.test(body) ? body.replace(/<head[^>]*>/i, (m) => m + inject) : inject + body;
          const h = { ...upRes.headers };
          delete h["content-length"];
          res.writeHead(upRes.statusCode, h);
          res.end(out);
        });
      },
    );
    up.on("error", (e) => {
      res.writeHead(502, { "content-type": "text/plain" });
      res.end(`sabotage proxy: upstream error ${e.message}`);
    });
    req.pipe(up);
  });
  server.listen(port);
  return server;
}
