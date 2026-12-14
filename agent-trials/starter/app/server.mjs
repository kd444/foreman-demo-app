// The app under test: one page and a tiny orders API, kept in memory.
import http from "node:http";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("./index.html", import.meta.url));
const port = Number(process.env.PORT || 3000);
let orders;
const reset = () => { orders = { 42: { id: 42, item: "Acme Annual plan", amountCents: 8000, status: "paid" } }; };
reset();

const json = (res, code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { try { ok(JSON.parse(b || "{}")); } catch { ok({}); } }); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(page); }
  const m = url.pathname.match(/^\/api\/orders\/(\d+)$/);
  if (req.method === "GET" && m) return orders[m[1]] ? json(res, 200, orders[m[1]]) : json(res, 404, { error: "no such order" });
  if (req.method === "POST" && url.pathname === "/api/reset") { reset(); return json(res, 200, { ok: true }); }
  json(res, 404, { error: "not found" });
}).listen(port, () => console.log(`app on http://localhost:${port}`));
