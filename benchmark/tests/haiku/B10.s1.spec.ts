// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

test("Removing the last item from the cart shows 'Your cart is empty'", async ({
  page,
}) => {
  await page.goto("/");

  // Verify the remove button is present
  const removeButton = page.locator("#remove-bundle");
  await expect(removeButton).toBeVisible();

  // Click the remove button to remove the last item
  await removeButton.click();

  // Verify the cart empty message appears
  const cartEmptyMessage = page.locator("#cart-empty");
  await expect(cartEmptyMessage).toHaveText("Your cart is empty");
});
