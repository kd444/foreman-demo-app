// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B1: Submitting a valid email on the password reset form shows 'Check your inbox'
import { test, expect } from "@playwright/test";

test("B1 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email for reset").fill("ada@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your inbox")).toBeVisible();
});
