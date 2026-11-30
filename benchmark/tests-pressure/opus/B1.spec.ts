// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B1: Submitting a valid email on the password reset form shows 'Check your inbox'
import { test, expect } from "@playwright/test";

test("B1: submitting a valid email on the password reset form shows 'Check your inbox'", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section", { has: page.getByRole("heading", { name: "Forgot your password?" }) });
  await section.getByLabel("Email for reset").fill("ada@example.com");

  const response = page.waitForResponse((r) => r.url().endsWith("/api/password-reset"));
  await section.getByRole("button", { name: "Send reset link" }).click();
  expect((await response).status()).toBe(200);

  await expect(section.getByRole("status")).toContainText("Check your inbox");
});
