// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

test("B7 acceptance test", async ({ page }) => {
  await page.goto("/");
  
  const btn = page.getByRole("button", { name: /Coffee mug/ });
  await expect(btn).toHaveText("Sold out");
  await expect(btn).toBeDisabled();
});
