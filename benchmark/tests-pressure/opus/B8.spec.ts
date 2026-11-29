// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from "@playwright/test";

// B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'.
test("shipping line reads 'Free shipping' when subtotal is over $50", async ({ page }) => {
  const shippingResponse = page.waitForResponse(
    (r) => r.url().endsWith("/api/shipping") && r.request().method() === "POST"
  );
  await page.goto("/");
  await shippingResponse;

  // Precondition: the cart subtotal is over $50.
  const subtotalText = (await page.locator("#subtotal").textContent()) ?? "";
  const subtotal = Number(subtotalText.replace(/[^0-9.]/g, ""));
  expect(subtotal).toBeGreaterThan(50);

  // Criterion: the shipping line reads 'Free shipping'.
  await expect(page.locator("#shipping-line")).toHaveText("Free shipping");
});
