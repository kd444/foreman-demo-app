// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion B1: Submitting a valid email on the password reset form shows 'Check your inbox'
import { test, expect } from "@playwright/test";

test("submitting a valid email on the password reset form shows 'Check your inbox'", async ({
  page,
}) => {
  await page.goto("/");

  // Fill in the reset email field with a valid email
  await page.fill("#reset-email", "test@example.com");

  // Submit the reset form
  await page.click("#reset-form button");

  // Verify the success message appears
  const resetMsg = page.locator("#reset-msg");
  await expect(resetMsg).toHaveText("Check your inbox");
});
