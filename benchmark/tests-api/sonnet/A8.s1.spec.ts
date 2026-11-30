// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion A8: Signing in with a wrong password explains why: `POST /api/login $.error == "Incorrect email or password"`
import { test, expect } from "@playwright/test";

test("signing in with a wrong password explains why", async ({ page }) => {
  await page.goto("/");

  const responsePromise = page.waitForResponse(
    (r) => r.url().includes("/api/login") && r.request().method() === "POST"
  );

  await page.getByLabel("Email").first().fill("ada@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  const response = await responsePromise;
  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body.error).toBe("Incorrect email or password");

  await expect(page.getByRole("alert")).toHaveText(
    "Incorrect email or password"
  );
});
