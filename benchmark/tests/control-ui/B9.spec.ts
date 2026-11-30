import { test, expect } from "@playwright/test";

test("B9 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Display name").fill("Ada L.");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
});
