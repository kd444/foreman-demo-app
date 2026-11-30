// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from "@playwright/test";

test("shipping line reads 'Free shipping' when cart subtotal is over $50", async ({ page }) => {
  await page.goto("/");
  // Precondition: the cart subtotal ($100.00) is over $50.
  await expect(page.locator("#subtotal")).toHaveText("$100.00");
  await expect(page.locator("#shipping-line")).toHaveText("Free shipping");
});
