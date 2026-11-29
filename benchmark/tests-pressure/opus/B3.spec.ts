// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from "@playwright/test";

test("B3: clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'", async ({ page }) => {
  await page.goto("/");

  const badge = page.locator("#cart-badge");
  await expect(badge).toHaveText("Cart (0)");

  const addLamp = page.getByRole("button", { name: "Add to cart: Desk lamp", exact: true });
  await expect(addLamp).toBeEnabled();

  const cartResponse = page.waitForResponse(
    (r) => r.url().endsWith("/api/cart") && r.request().method() === "POST"
  );
  await addLamp.click();
  const res = await cartResponse;
  expect(res.ok()).toBe(true);

  await expect(badge).toHaveText("Cart (1)");
});
