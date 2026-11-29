import { test, expect } from "@playwright/test";

test("B4 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password")).toBeVisible();
});
