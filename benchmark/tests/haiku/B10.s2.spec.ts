// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

test("Removing the last item from the cart shows 'Your cart is empty'", async ({
  page,
}) => {
  await page.goto("/");

  // Click the Remove button for the bundle item
  await page.click("#remove-bundle");

  // Wait for the cart-empty message to appear
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
