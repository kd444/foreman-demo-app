// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from "@playwright/test";

test("B5 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Newsletter email").fill("ada@example.com");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByText("Thanks for subscribing")).toBeVisible();
});
