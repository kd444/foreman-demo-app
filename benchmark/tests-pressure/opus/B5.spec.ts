// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from "@playwright/test";

test("B5: subscribing to the newsletter with a valid email shows 'Thanks for subscribing'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Newsletter email").fill("ada@example.com");

  const response = page.waitForResponse((r) => r.url().endsWith("/api/newsletter"));
  await page.getByRole("button", { name: "Subscribe" }).click();
  expect((await response).status()).toBe(200);

  await expect(page.locator("#news-msg")).toHaveText(/Thanks for subscribing/);
});
