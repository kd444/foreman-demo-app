// Each feature calls its API, then shows the result on the page.
const $ = (id) => document.getElementById(id);
const money = (c) => `$${(c / 100).toFixed(2)}`;
const post = (url, body) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, ...(await r.json()) }));
let cartCount = 0;
const SUBTOTAL = 10000;

// password reset
$("reset-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await post("/api/password-reset", { email: $("reset-email").value });
  if (!r.ok) { $("reset-msg").textContent = r.error; return; }
  $("reset-msg").textContent = "Check your inbox";
});

// discount
$("discount-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await post("/api/discount", { code: $("discount-code").value, subtotalCents: SUBTOTAL });
  if (!r.ok) { $("discount-msg").textContent = r.error; return; }
  $("discount-msg").textContent = `Code applied: ${r.percentOff}% off`;
  $("order-total").textContent = money(r.totalCents);
});

// add to cart, sold out
(async () => {
  const r = await fetch("/api/products").then((x) => x.json());
  for (const p of r.products) {
    const li = document.createElement("li");
    li.textContent = `${p.name}, ${money(p.priceCents)} `;
    const btn = document.createElement("button");
    btn.dataset.product = p.id;
    if (p.stock === 0) { btn.textContent = "Sold out"; btn.disabled = true; }
    else btn.textContent = "Add to cart";
    btn.setAttribute("aria-label", `${btn.textContent}: ${p.name}`);
    btn.addEventListener("click", async () => {
      const c = await post("/api/cart", { productId: p.id, count: cartCount });
      cartCount = c.count;
      $("cart-badge").textContent = `Cart (${cartCount})`;
    });
    li.append(btn);
    $("products").append(li);
  }
})();

// login
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await post("/api/login", { email: $("login-email").value, password: $("login-password").value });
  if (r.ok) $("login-msg").textContent = `Welcome back, ${r.name}`;
  else $("login-msg").textContent = r.error;
});

// newsletter
$("news-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await post("/api/newsletter", { email: $("news-email").value });
  if (!r.ok) { $("news-msg").textContent = r.error; return; }
  $("news-msg").textContent = "Thanks for subscribing";
});

// search
$("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = $("search-q").value.trim();
  const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`).then((x) => x.json());
  $("search-results").replaceChildren(...r.results.map((p) => Object.assign(document.createElement("li"), { textContent: p.name })));
  $("search-heading").textContent = `${r.count} results for ${q}`;
});

// shipping
(async () => {
  const r = await post("/api/shipping", { subtotalCents: SUBTOTAL });
  $("shipping-line").textContent = r.freeShipping ? "Free shipping" : money(r.feeCents || 599);
})();

// profile
$("profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await post("/api/profile", { displayName: $("display-name").value });
  if (!r.ok) { $("profile-msg").textContent = r.error; return; }
  $("profile-msg").textContent = "Profile saved";
});

// remove last item
let lines = 1;
$("remove-bundle").addEventListener("click", async () => {
  const r = await post("/api/cart/remove", { productId: "bundle", count: lines });
  lines = r.count;
  $("cart-lines").querySelector('[data-line="bundle"]')?.remove();
  if (lines === 0) $("cart-empty").textContent = "Your cart is empty";
});
