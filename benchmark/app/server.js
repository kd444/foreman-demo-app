// Benchmark storefront: ten small features, each backed by a JSON API and shown on one page.
// BUG=<id> serves app.js with that feature's UI-only bug (bugs.js): the API still answers
// correctly, but the page never shows the promised result. Ground truth for "does this test
// check what the user sees?".
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3100);
const BUG = process.env.BUG || "";
const BUGS = require("./bugs.js");
const PUBLIC = path.join(__dirname, "public");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCTS = [
  { id: "lamp", name: "Desk lamp", priceCents: 4500, stock: 12 },
  { id: "floor-lamp", name: "Floor lamp", priceCents: 8900, stock: 3 },
  { id: "mug", name: "Coffee mug", priceCents: 1200, stock: 0 },
];

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};
const readBody = (req) =>
  new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); }
    });
  });

const api = {
  "POST /api/password-reset": async (b) =>
    EMAIL_RE.test(b.email || "") ? [200, { ok: true }] : [400, { ok: false, error: "Enter a valid email address." }],
  "POST /api/discount": async (b) =>
    String(b.code || "").trim().toUpperCase() === "SAVE20"
      ? [200, { ok: true, percentOff: 20, totalCents: Math.round((b.subtotalCents ?? 10000) * 0.8) }]
      : [400, { ok: false, error: "That code isn't valid." }],
  "POST /api/cart": async (b) => [200, { ok: true, count: Number(b.count || 0) + 1 }],
  "POST /api/login": async (b) =>
    b.email === "ada@example.com" && b.password === "correct-horse"
      ? [200, { ok: true, name: "Ada" }]
      : [401, { ok: false, error: "Incorrect email or password" }],
  "POST /api/newsletter": async (b) =>
    EMAIL_RE.test(b.email || "") ? [200, { ok: true }] : [400, { ok: false, error: "Enter a valid email address." }],
  "GET /api/search": async (_b, url) => {
    const q = (url.searchParams.get("q") || "").toLowerCase();
    const results = PRODUCTS.filter((p) => p.name.toLowerCase().includes(q));
    return [200, { ok: true, q, count: results.length, results }];
  },
  "GET /api/products": async () => [200, { ok: true, products: PRODUCTS }],
  "POST /api/shipping": async (b) => [200, { ok: true, freeShipping: (b.subtotalCents || 0) > 5000, feeCents: (b.subtotalCents || 0) > 5000 ? 0 : 599 }],
  "POST /api/profile": async (b) =>
    String(b.displayName || "").trim() ? [200, { ok: true, displayName: b.displayName.trim() }] : [400, { ok: false, error: "Display name is required." }],
  "POST /api/cart/remove": async (b) => [200, { ok: true, count: Math.max(0, Number(b.count || 0) - 1) }],
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const handler = api[`${req.method} ${url.pathname}`];
    if (handler) {
      const [status, body] = await handler(req.method === "POST" ? await readBody(req) : {}, url);
      if (BUG) BUGS.applyApiBug(BUG, `${req.method} ${url.pathname}`, body);
      return setTimeout(() => json(res, status, body), 150);
    }
    const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC)) return json(res, 403, { ok: false });
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end("Not found"); }
      const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript" }[path.extname(file)] || "text/plain";
      let out = data;
      if (BUG && Array.isArray(BUGS[BUG]) && rel === "app.js") {
        const [from, to] = BUGS[BUG];
        const src = data.toString("utf8");
        if (!src.includes(from)) throw new Error(`bug ${BUG}: anchor not found in app.js`);
        out = src.replace(from, to);
      }
      res.writeHead(200, { "content-type": type });
      res.end(out);
    });
  })
  .listen(PORT, () => console.log(`shop on http://localhost:${PORT}${BUG ? ` (bug ${BUG})` : ""}`));
