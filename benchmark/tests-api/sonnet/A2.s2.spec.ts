// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart returns count == 1 from POST /api/cart", async ({ page }) => {
  await page.goto("/");

  // Wait for products to render, then confirm the cart starts empty.
  const addButton = page.getByRole("button", { name: "Add to cart: Desk lamp" });
  await expect(addButton).toBeEnabled();
  await expect(page.locator("#cart-badge")).toHaveText("Cart (0)");

  // Click add to cart and capture the cart API call.
  const [request, response] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith("/api/cart") && r.method() === "POST"),
    page.waitForResponse((r) => r.url().endsWith("/api/cart") && r.request().method() === "POST"),
    addButton.click(),
  ]);

  // The request was sent from an empty cart.
  expect(request.postDataJSON()).toMatchObject({ productId: "lamp", count: 0 });

  // API returns one item: $.count == 1
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.count).toBe(1);

  // UI reflects the same count.
  await expect(page.locator("#cart-badge")).toHaveText("Cart (1)");
});
