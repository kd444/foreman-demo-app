// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart makes POST /api/cart return count == 1", async ({ page }) => {
  await page.goto("/");

  const addLamp = page.locator('button[data-product="lamp"]');
  await expect(addLamp).toBeEnabled();

  // Register the response wait before clicking so the request can't be missed.
  const cartResponse = page.waitForResponse(
    (res) =>
      res.request().method() === "POST" &&
      new URL(res.url()).pathname === "/api/cart"
  );

  await addLamp.click();
  const response = await cartResponse;

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.count).toBe(1);
});
