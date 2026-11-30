import { test, expect } from "@playwright/test";

test("B6 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("2 results for lamp")).toBeVisible();
});
