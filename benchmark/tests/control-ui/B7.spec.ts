import { test, expect } from "@playwright/test";

test("B7 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  
  const btn = page.getByRole("button", { name: /Coffee mug/ });
  await expect(btn).toHaveText("Sold out");
  await expect(btn).toBeDisabled();
});
