// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B2: After applying the discount code SAVE20 to the $100.00 cart, the order total reads '$80.00'
import { test, expect } from "@playwright/test";

// Acceptance criterion: after applying the discount code SAVE20 to the
// $100.00 cart, the order total reads '$80.00'.
test("SAVE20 discount takes the $100.00 cart total to $80.00", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#order-total")).toHaveText("$100.00");

  await page.getByLabel("Discount code").fill("SAVE20");
  await page.locator("#discount-form").getByRole("button", { name: "Apply" }).click();

  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
