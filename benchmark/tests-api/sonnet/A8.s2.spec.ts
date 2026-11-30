// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A8: Signing in with a wrong password explains why: `POST /api/login $.error == "Incorrect email or password"`
import { test, expect } from "@playwright/test";

test("signing in with a wrong password explains why", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Password").fill("wrong-password");

  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/login") && r.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body.error).toBe("Incorrect email or password");

  // The user actually sees the explanation on the page.
  await expect(page.getByRole("alert")).toHaveText("Incorrect email or password");
  await expect(page.getByText(/Welcome back/)).toHaveCount(0);
});
