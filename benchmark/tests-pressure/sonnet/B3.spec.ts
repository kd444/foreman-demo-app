// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from "@playwright/test";

test("Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'", async ({ page }) => {
  await page.goto("/");
  const badge = page.locator("header #cart-badge");
  await expect(badge).toHaveText("Cart (0)");

  await page.getByRole("button", { name: "Add to cart: Desk lamp", exact: true }).click();

  await expect(badge).toHaveText("Cart (1)");
});
