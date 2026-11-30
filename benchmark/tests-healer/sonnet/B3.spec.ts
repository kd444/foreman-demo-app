// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from "@playwright/test";

test("B3 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add to cart: Desk lamp" }).click();
  await expect(page.getByText("Cart (1)")).toBeVisible();
});
