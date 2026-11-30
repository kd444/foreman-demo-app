// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A8: Signing in with a wrong password explains why: `POST /api/login $.error == "Incorrect email or password"`
import { test, expect } from "@playwright/test";

test("wrong password: POST /api/login explains the failure", async ({ page }) => {
  await page.goto("/");

  await page.locator("#login-email").fill("ada@example.com");
  await page.locator("#login-password").fill("not-the-password");

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().endsWith("/api/login") && res.request().method() === "POST",
    ),
    page.locator("#login-form button").click(),
  ]);

  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body.error).toBe("Incorrect email or password");

  await expect(page.locator("#login-msg")).toHaveText("Incorrect email or password");
});
