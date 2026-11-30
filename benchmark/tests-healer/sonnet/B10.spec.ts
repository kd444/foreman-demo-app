// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from "@playwright/test";

test("B10 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});
