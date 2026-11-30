// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from "@playwright/test";

// B8 acceptance criterion:
// When the cart subtotal is over $50, the shipping line reads 'Free shipping'.
test("B8: shipping line reads 'Free shipping' when cart subtotal is over $50", async ({ page }) => {
  await page.goto("/");

  // Precondition: the cart subtotal is over $50.
  const subtotal = page.locator("#subtotal");
  await expect(subtotal).toHaveText("$100.00");

  // Expected: the shipping line reads 'Free shipping'.
  await expect(page.locator("#shipping-line")).toHaveText("Free shipping");
});
