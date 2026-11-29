import { test, expect } from "@playwright/test";

test("B3 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add to cart: Desk lamp" }).click();
  await expect(page.getByText("Cart (1)")).toBeVisible();
});
