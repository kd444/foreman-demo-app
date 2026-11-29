// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

test("removing the last item from the cart shows 'Your cart is empty'", async ({ page }) => {
  await page.goto("/");
  const lines = page.locator("#cart-lines li");
  await expect(lines).toHaveCount(1);
  await expect(page.getByText("Your cart is empty")).toBeHidden();

  await page.getByRole("button", { name: "Remove" }).click();

  await expect(lines).toHaveCount(0);
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});
