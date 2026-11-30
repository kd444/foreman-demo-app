// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A8: Signing in with a wrong password explains why: `POST /api/login $.error == "Incorrect email or password"`
import { test, expect } from "@playwright/test";

test("signing in with a wrong password explains why", async ({ page }) => {
  await page.goto("/");

  await page.locator("#login-email").fill("ada@example.com");
  await page.locator("#login-password").fill("wrong-password");

  const responsePromise = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/login") && r.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  const response = await responsePromise;

  // The API rejects the credentials and says why.
  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body.ok).toBe(false);
  expect(body.error).toBe("Incorrect email or password");

  // The user sees that reason on the page.
  await expect(page.locator("#login-msg")).toHaveText(
    "Incorrect email or password"
  );
});
