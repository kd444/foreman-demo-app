// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A8: Signing in with a wrong password explains why: `POST /api/login $.error == "Incorrect email or password"`
import { test, expect } from "@playwright/test";

test("wrong password: POST /api/login returns $.error 'Incorrect email or password' and the page shows it", async ({ page }) => {
  await page.goto("/");

  const form = page.locator("#login-form");
  await form.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await form.getByLabel("Password", { exact: true }).fill("not-the-right-password");

  const loginResponse = page.waitForResponse(
    (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/login",
  );
  await form.getByRole("button", { name: "Sign in" }).click();

  const res = await loginResponse;
  expect(res.status()).toBe(401);
  const body = await res.json();
  expect(body.error).toBe("Incorrect email or password");

  await expect(page.locator("#login-msg")).toHaveText("Incorrect email or password");
});
