// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion A7: Removing the last item empties the cart: `POST /api/cart/remove $.count == 0`
import { test, expect } from "@playwright/test";

test("removing the last item empties the cart", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator('[data-line="bundle"]')).toHaveCount(1);

  const responsePromise = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/cart/remove") && r.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Remove" }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.count).toBe(0);

  await expect(page.locator('[data-line="bundle"]')).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
