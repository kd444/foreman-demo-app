// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion A7: Removing the last item empties the cart: `POST /api/cart/remove $.count == 0`
import { test, expect } from "@playwright/test";

test("removing the last item empties the cart (POST /api/cart/remove $.count == 0)", async ({ page }) => {
  await page.goto("/");

  const cartLines = page.locator("#cart-lines");
  const bundleLine = cartLines.locator('[data-line="bundle"]');
  await expect(bundleLine).toHaveCount(1);
  await expect(cartLines.locator("li")).toHaveCount(1);

  const removeResponsePromise = page.waitForResponse(
    (res) =>
      res.url().endsWith("/api/cart/remove") &&
      res.request().method() === "POST"
  );

  await page.locator("#remove-bundle").click();

  const removeResponse = await removeResponsePromise;

  const requestBody = removeResponse.request().postDataJSON();
  expect(requestBody).toMatchObject({ productId: "bundle", count: 1 });

  expect(removeResponse.status()).toBe(200);
  const body = await removeResponse.json();
  expect(body.ok).toBe(true);
  expect(body.count).toBe(0);

  await expect(bundleLine).toHaveCount(0);
  await expect(cartLines.locator("li")).toHaveCount(0);
  await expect(page.locator("#cart-empty")).toHaveText("Your cart is empty");
});
