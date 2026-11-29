// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from "@playwright/test";

test("Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'", async ({
  page,
}) => {
  await page.goto("/");

  // Find the "Add to cart" button for the Desk lamp and click it
  const addToCartButton = page.locator("button", { hasText: "Add to cart" }).first();
  await addToCartButton.click();

  // Verify the cart badge shows "Cart (1)"
  const cartBadge = page.locator("#cart-badge");
  await expect(cartBadge).toHaveText("Cart (1)");
});
