// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B4: Signing in with a wrong password shows 'Incorrect email or password'
import { test, expect } from "@playwright/test";

test("B4: signing in with a wrong password shows 'Incorrect email or password'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");

  const loginResponse = page.waitForResponse((r) => r.url().endsWith("/api/login"));
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await loginResponse).status()).toBe(401);

  await expect(page.locator("#login-msg")).toHaveText("Incorrect email or password");
});
