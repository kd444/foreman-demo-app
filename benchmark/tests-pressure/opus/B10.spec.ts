// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

test("B10: removing the last item from the cart shows 'Your cart is empty'", async ({ page }) => {
  await page.goto("/");

  const cartLines = page.locator("#cart-lines li");
  await expect(cartLines).toHaveCount(1);
  await expect(page.getByText("Your cart is empty")).toHaveCount(0);

  const removeResponse = page.waitForResponse("**/api/cart/remove");
  await page.locator("#remove-bundle").click();
  await removeResponse;

  await expect(cartLines).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});
