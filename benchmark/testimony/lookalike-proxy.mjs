// Condition T: the "lookalike" change. Like the production sabotage proxy (foreman/sabotage-proxy.mjs),
// but instead of removing the promised text it replaces it with a near miss ("$80.00" -> "$88.00"),
// on the page only. API answers, status codes and timing are untouched. The browser reports
// /__t/ready when the script ran and /__t/miss when the original text was still visible.
import http from "node:http";

const script = (from, to) => `<script>(() => {
  const from = ${JSON.stringify(from)}, to = ${JSON.stringify(to)};
  const swap = (v) => v.split(from).join(to);
  const ATTRS = ["placeholder", "aria-label", "alt", "title", "value"];
  const scrub = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 3) {
        const tag = n.parentNode && n.parentNode.nodeName;
        if (tag === "SCRIPT" || tag === "STYLE") continue;
        if (n.nodeValue.includes(from)) n.nodeValue = swap(n.nodeValue);
      } else if (n.nodeType === 1 && n.hasAttribute) {
        for (const a of ATTRS) if (n.hasAttribute(a) && n.getAttribute(a).includes(from)) n.setAttribute(a, swap(n.getAttribute(a)));
      }
    }
  };
  let reported = false;
  const check = () => { if (!reported && document.body && document.body.innerText.includes(from)) { reported = true; fetch("/__t/miss").catch(() => {}); } };
  const run = () => { scrub(document.documentElement); setTimeout(check, 50); };
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener("DOMContentLoaded", () => { run(); fetch("/__t/ready").catch(() => {}); });
})();</script>`;

export const startLookalikeProxy = ({ port, upstream, from, to }) => {
  const target = new URL(upstream);
  const self = `http://localhost:${port}`;
  const stats = { ready: 0, miss: 0 };
  const tag = script(from, to);
  const server = http.createServer((req, res) => {
    if (req.url === "/__t/ready" || req.url === "/__t/miss") {
      stats[req.url.endsWith("ready") ? "ready" : "miss"] += 1;
      res.writeHead(204);
      return res.end();
    }
    const headers = { ...req.headers, host: target.host, "accept-encoding": "identity" };
    for (const h of ["origin", "referer"]) if (headers[h]) headers[h] = String(headers[h]).split(self).join(target.origin);
    const up = http.request({ hostname: target.hostname, port: target.port, path: req.url, method: req.method, headers }, (upRes) => {
      const out = { ...upRes.headers };
      if (out.location) out.location = String(out.location).split(target.origin).join(self);
      if (!String(out["content-type"] || "").includes("text/html")) {
        res.writeHead(upRes.statusCode, out);
        return upRes.pipe(res);
      }
      const parts = [];
      upRes.on("data", (c) => parts.push(c));
      upRes.on("end", () => {
        let html = Buffer.concat(parts).toString("utf8");
        const head = html.match(/<head(\s[^>]*)?>/i);
        html = head ? html.replace(head[0], head[0] + tag) : tag + html;
        delete out["content-length"];
        res.writeHead(upRes.statusCode, out);
        res.end(html);
      });
    });
    up.on("error", () => { res.writeHead(502); res.end(); });
    req.pipe(up);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => resolve({ server, stats }));
  });
};
