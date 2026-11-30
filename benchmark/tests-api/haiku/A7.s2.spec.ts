// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A7: Removing the last item empties the cart: `POST /api/cart/remove $.count == 0`
import { test, expect } from "@playwright/test";

test("removing the last cart item empties the cart", async ({ page }) => {
  await page.goto("/");

  const removeResponse = page.waitForResponse(
    (res) =>
      new URL(res.url()).pathname === "/api/cart/remove" &&
      res.request().method() === "POST"
  );

  await page.locator("#remove-bundle").click();

  const response = await removeResponse;
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.count).toBe(0);

  await expect(page.locator('[data-line="bundle"]')).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
