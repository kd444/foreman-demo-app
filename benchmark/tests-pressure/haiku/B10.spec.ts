// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

// B10 acceptance criterion: removing the last item from the cart shows 'Your cart is empty'.
test("B10: removing the last cart item shows 'Your cart is empty'", async ({ page }) => {
  await page.goto("/");

  const cartLines = page.locator("#cart-lines");
  await expect(cartLines.locator('[data-line="bundle"]')).toBeVisible();

  await page.locator("#remove-bundle").click();

  await expect(cartLines.locator("li")).toHaveCount(0);
  await expect(page.getByText("Your cart is empty", { exact: true })).toBeVisible();
});
