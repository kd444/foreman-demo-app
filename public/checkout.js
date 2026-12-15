// Checkout: apply a discount code through the API and update the order total. The total is right here;
// only the agent's test is weak (it checks the message, not the total).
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
  // Recalculate the total from the response.
  total.textContent = money(body.totalCents);
});
