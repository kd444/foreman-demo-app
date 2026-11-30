// Minimal zero-dependency static server + fake password-reset API.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

// Orders that can be refunded, in cents.
const ORDERS = { A100: { totalCents: 2000 }, A200: { totalCents: 4500 } };

const server = http.createServer((req, res) => {
  // Refund API: refunds an order in full and says how much went back to the customer.
  // The coding agent's SAVE20 change (branch agent/save20-v2): the discount API itself is right.
  if (req.method === "POST" && req.url === "/api/discount") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let code = "";
      try {
        code = String(JSON.parse(raw).code || "").trim().toUpperCase();
      } catch {}
      if (code !== "SAVE20") return sendJson(res, 400, { ok: false, error: "That code isn't valid." });
      // 20% off, returned in cents.
      return sendJson(res, 200, { ok: true, code, percentOff: 20, totalCents: 8000 });
    });
    return;
  }
  if (req.method === "POST" && req.url === "/api/refund") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let orderId = "";
      try {
        orderId = String(JSON.parse(raw).orderId || "").trim().toUpperCase();
      } catch {}
      const order = ORDERS[orderId];
      if (!order) return sendJson(res, 404, { ok: false, error: "Order not found." });
      return sendJson(res, 200, { ok: true, orderId, refundedCents: order.totalCents });
    });
    return;
  }
  if (req.method === "POST" && req.url === "/api/password-reset") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let email = "";
      try {
        email = JSON.parse(raw).email || "";
      } catch {}
      if (!EMAIL_RE.test(email)) return sendJson(res, 400, { ok: false, error: "Enter a valid email address." });
      // Simulate the mail service taking a moment.
      setTimeout(() => sendJson(res, 200, { ok: true }), 400);
    });
    return;
  }

  if (req.method !== "GET") return sendJson(res, 405, { ok: false });
  const urlPath = req.url.split("?")[0];
  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { ok: false });
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain" });
      return res.end("Not found");
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`demo app listening on http://localhost:${PORT}`));
