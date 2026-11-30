// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from "@playwright/test";

test("Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'", async ({
  page,
}) => {
  await page.goto("/");

  // Find and click the "Add to cart" button for the Desk lamp
  const addToCartButton = page.locator('button[data-product="lamp"]');
  await addToCartButton.click();

  // Verify the cart badge shows "Cart (1)"
  const cartBadge = page.locator("#cart-badge");
  await expect(cartBadge).toHaveText("Cart (1)");
});
