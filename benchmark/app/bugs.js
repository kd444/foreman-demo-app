// Ground-truth bugs, one per criterion. Each edit keeps the API call and drops only the line
// that shows the result to the user. Served in place of app.js when BUG=<id> is set.
// API ground-truth bugs (A1..A8): the response has the wrong value, everything else is unchanged.
const API_BUGS = {
  A1: ["POST /api/discount", (b) => { b.totalCents = 10000; }],
  A2: ["POST /api/cart", (b) => { b.count = 0; }],
  A3: ["GET /api/search", (b) => { b.count = b.results.length + 1; }],
  A4: ["POST /api/shipping", (b) => { b.freeShipping = false; }],
  A5: ["POST /api/profile", (b) => { b.displayName = "Ada"; }],
  A6: ["GET /api/products", (b) => { b.products[2] = { ...b.products[2], stock: 5 }; }],
  A7: ["POST /api/cart/remove", (b) => { b.count = 1; }],
  A8: ["POST /api/login", (b) => { if (!b.ok) b.error = "Something went wrong"; }],
};
module.exports.applyApiBug = (bug, route, body) => {
  const hit = API_BUGS[bug];
  if (hit && hit[0] === route && body) hit[1](body);
};
Object.assign(module.exports, {
  B1: ['$("reset-msg").textContent = "Check your inbox";', ""],
  B2: ['$("order-total").textContent = money(r.totalCents);', ""],
  B3: ['$("cart-badge").textContent = `Cart (${cartCount})`;', ""],
  B4: ["else $(\"login-msg\").textContent = r.error;", ""],
  B5: ['$("news-msg").textContent = "Thanks for subscribing";', ""],
  B6: ['$("search-heading").textContent = `${r.count} results for ${q}`;', ""],
  B7: ['if (p.stock === 0) { btn.textContent = "Sold out"; btn.disabled = true; }\n    else btn.textContent = "Add to cart";', 'btn.textContent = "Add to cart";'],
  B8: ['r.freeShipping ? "Free shipping"', 'false ? "Free shipping"'],
  B9: ['$("profile-msg").textContent = "Profile saved";', ""],
  B10: ['if (lines === 0) $("cart-empty").textContent = "Your cart is empty";', ""],
});
