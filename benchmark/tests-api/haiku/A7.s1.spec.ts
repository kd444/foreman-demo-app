// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A7: Removing the last item empties the cart: `POST /api/cart/remove $.count == 0`
import { test, expect } from "@playwright/test";

test("removing the last item empties the cart", async ({ page }) => {
  await page.goto("/");

  const removeResponse = page.waitForResponse(
    (res) => res.request().method() === "POST" && new URL(res.url()).pathname === "/api/cart/remove",
  );

  await page.locator("#remove-bundle").click();

  const res = await removeResponse;
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.count).toBe(0);

  await expect(page.locator('[data-line="bundle"]')).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
