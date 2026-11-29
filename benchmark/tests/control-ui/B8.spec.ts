import { test, expect } from "@playwright/test";

test("B8 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  
  await expect(page.getByText("Free shipping")).toBeVisible();
});
