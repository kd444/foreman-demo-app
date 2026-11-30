// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart makes POST /api/cart return count == 1", async ({ page }) => {
  await page.goto("/");

  const addLamp = page.locator('button[data-product="lamp"]');
  await expect(addLamp).toBeEnabled();

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/cart" && r.request().method() === "POST"
    ),
    addLamp.click(),
  ]);

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.count).toBe(1);
  await expect(page.locator("#cart-badge")).toHaveText("Cart (1)");
});
