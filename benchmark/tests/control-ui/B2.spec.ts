import { test, expect } from "@playwright/test";

test("B2 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
