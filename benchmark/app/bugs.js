// Ground-truth bugs, one per criterion. Each edit keeps the API call and drops only the line
// that shows the result to the user. Served in place of app.js when BUG=<id> is set.
module.exports = {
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
};
