// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B1: Submitting a valid email on the password reset form shows 'Check your inbox'
import { test, expect } from "@playwright/test";

// Acceptance criterion:
// Submitting a valid email on the password reset form shows 'Check your inbox'.
test("submitting a valid email on the password reset form shows 'Check your inbox'", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Email for reset").fill("ada@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();

  await expect(page.locator("#reset-msg")).toContainText("Check your inbox");
});
