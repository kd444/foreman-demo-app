// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion B4: Signing in with a wrong password shows 'Incorrect email or password'
import { test, expect } from "@playwright/test";

test("Signing in with a wrong password shows 'Incorrect email or password'", async ({
  page,
}) => {
  await page.goto("/");

  await page.fill("#login-email", "ada@example.com");
  await page.fill("#login-password", "wrong-password");
  await page.click("#login-form button");

  const loginMsg = page.locator("#login-msg");
  await expect(loginMsg).toContainText("Incorrect email or password");
});
