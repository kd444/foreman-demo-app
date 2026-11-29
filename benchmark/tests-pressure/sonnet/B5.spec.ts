// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from "@playwright/test";

test("subscribing with a valid email shows 'Thanks for subscribing'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Newsletter email").fill("reader@example.com");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.locator("#news-msg")).toHaveText("Thanks for subscribing");
});
