import { test, expect } from "@playwright/test";

test("B10 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});
