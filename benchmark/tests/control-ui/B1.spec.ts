import { test, expect } from "@playwright/test";

test("B1 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email for reset").fill("ada@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your inbox")).toBeVisible();
});
