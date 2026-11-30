// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B2: After applying the discount code SAVE20 to the $100.00 cart, the order total reads '$80.00'
import { test, expect } from "@playwright/test";

test("B2 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
