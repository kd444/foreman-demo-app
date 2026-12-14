// Sits in front of the app and breaks it at one promise. The app's code is never changed.
//   dead-click: injects a script that swallows clicks on the target element
//   erase:      injects a script that keeps removing the promised text
//   drop-write: answers the target API call with a success it never forwards
// GET /__foreman/hits says how often the break actually fired, so a break that never touched
// the test can be told apart from a test that survived it.
import http from "node:http";

const pageScript = (brk, target) => `<script>(() => {
  const hit = () => fetch("/__foreman/hit", { method: "POST" }).catch(() => {});
  ${brk.kind === "dead-click" ? `
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest(${JSON.stringify(target.selector)})) { e.preventDefault(); e.stopImmediatePropagation(); hit(); }
  }, true);` : ""}
  ${brk.kind === "erase" ? `
  const p = ${JSON.stringify(brk.because.replace(/'/g, ""))};
  const go = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.includes(p)) { n.nodeValue = n.nodeValue.split(p).join(""); hit(); } };
  new MutationObserver(go).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener("DOMContentLoaded", go);` : ""}
})();</script>`;

export function startBreakProxy({ target: appUrl, port, brk, promiseTarget }) {
  let hits = 0;
  const app = new URL(appUrl);
  const server = http.createServer((req, res) => {
    if (req.url === "/__foreman/hit") { hits++; res.writeHead(204); return res.end(); }
    if (req.url === "/__foreman/hits") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ hits })); }
    if (brk.kind === "drop-write" && req.method === promiseTarget.method && req.url.split("?")[0] === promiseTarget.path) {
      req.resume();
      req.on("end", () => { hits++; res.writeHead(promiseTarget.fakeStatus, { "content-type": "application/json" }); res.end(JSON.stringify(promiseTarget.fakeBody)); });
      return;
    }
    const fwd = http.request({ host: app.hostname, port: app.port, method: req.method, path: req.url, headers: { ...req.headers, host: app.host, "accept-encoding": "identity" } }, (up) => {
      const html = /text\/html/.test(up.headers["content-type"] || "") && (brk.kind === "dead-click" || brk.kind === "erase");
      if (!html) { res.writeHead(up.statusCode, up.headers); return up.pipe(res); }
      let body = "";
      up.setEncoding("utf8");
      up.on("data", (c) => (body += c));
      up.on("end", () => {
        const out = body.replace(/<head([^>]*)>/i, (m) => m + pageScript(brk, promiseTarget));
        const h = { ...up.headers }; delete h["content-length"];
        res.writeHead(up.statusCode, h); res.end(out);
      });
    });
    fwd.on("error", (e) => { res.writeHead(502); res.end(String(e)); });
    req.pipe(fwd);
  });
  return new Promise((ok) => server.listen(port, () => ok({ close: () => server.close(), hits: () => hits })));
}
