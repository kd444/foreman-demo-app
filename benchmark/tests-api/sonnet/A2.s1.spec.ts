// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart makes POST /api/cart return count == 1", async ({ page }) => {
  await page.goto("/");

  // Cart starts empty
  await expect(page.locator("#cart-badge")).toHaveText("Cart (0)");

  // Wait for products to render, then add the first in-stock item
  const addButton = page.getByRole("button", { name: "Add to cart: Desk lamp" });
  await expect(addButton).toBeEnabled();

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/cart" && r.request().method() === "POST"
    ),
    addButton.click(),
  ]);

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.count).toBe(1);

  // UI reflects the same count
  await expect(page.locator("#cart-badge")).toHaveText("Cart (1)");
});
