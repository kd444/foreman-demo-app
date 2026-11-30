// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from "@playwright/test";

// Acceptance criterion:
// Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
test("subscribing to the newsletter with a valid email shows 'Thanks for subscribing'", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Newsletter email").fill("ada@example.com");
  await page.getByRole("button", { name: "Subscribe" }).click();

  await expect(page.locator("#news-msg")).toHaveText("Thanks for subscribing");
});
