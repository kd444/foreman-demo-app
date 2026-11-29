// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B4: Signing in with a wrong password shows 'Incorrect email or password'
import { test, expect } from "@playwright/test";

// Acceptance criterion: signing in with a wrong password shows
// "Incorrect email or password".
test("B4: wrong password shows 'Incorrect email or password'", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.locator("#login-form").getByRole("button", { name: "Sign in" }).click();

  await expect(page.locator("#login-msg")).toHaveText("Incorrect email or password");
});
