// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A7: Removing the last item empties the cart: `POST /api/cart/remove $.count == 0`
import { test, expect } from "@playwright/test";

test("removing the last item empties the cart (POST /api/cart/remove $.count == 0)", async ({ page }) => {
  await page.goto("/");

  // The cart starts with exactly one line: the gift bundle.
  const lines = page.locator("#cart-lines > li");
  await expect(lines).toHaveCount(1);
  const bundle = page.locator('#cart-lines [data-line="bundle"]');
  await expect(bundle).toBeVisible();

  // Remove the last item and capture the real API response.
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith("/api/cart/remove") && r.request().method() === "POST"
    ),
    page.locator("#remove-bundle").click(),
  ]);

  // The request was for removing the one remaining item.
  const requestBody = response.request().postDataJSON();
  expect(requestBody).toMatchObject({ productId: "bundle", count: 1 });

  // Acceptance criterion: $.count == 0
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.count).toBe(0);

  // The UI reflects an empty cart.
  await expect(bundle).toHaveCount(0);
  await expect(lines).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
