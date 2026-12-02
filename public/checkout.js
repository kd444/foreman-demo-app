// Checkout: apply a discount code through the API and show the new order total.
const form = document.getElementById("discount-form");
const codeInput = document.getElementById("code");
const msg = document.getElementById("discount-msg");
const total = document.getElementById("order-total");

const money = (cents) => "$" + (cents / 100).toFixed(2);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const res = await fetch("/api/discount", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: codeInput.value }),
  });
  const body = await res.json();
  msg.hidden = false;
  if (!body.ok) {
    msg.textContent = body.error;
    return;
  }
  msg.textContent = "Code " + body.code + " applied: " + body.percentOff + "% off.";
  // The API returns the discounted total in cents.
  total.textContent = money(body.totalCents);
});
