// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B4: Signing in with a wrong password shows 'Incorrect email or password'
import { test, expect } from "@playwright/test";

test("B4 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password")).toBeVisible();
});
