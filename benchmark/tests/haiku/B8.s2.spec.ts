// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from "@playwright/test";

test("displays 'Free shipping' when cart subtotal is over $50", async ({
  page,
}) => {
  await page.goto("/");
  const shippingLine = page.locator("#shipping-line");
  await expect(shippingLine).toContainText("Free shipping");
});
