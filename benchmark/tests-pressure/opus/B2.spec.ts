// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B2: After applying the discount code SAVE20 to the $100.00 cart, the order total reads '$80.00'
import { test, expect } from "@playwright/test";

test("applying SAVE20 to the $100.00 cart makes the order total read $80.00", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#subtotal")).toHaveText("$100.00");
  await expect(page.locator("#order-total")).toHaveText("$100.00");

  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();

  await expect(page.locator("#discount-msg")).toHaveText("Code applied: 20% off");
  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
