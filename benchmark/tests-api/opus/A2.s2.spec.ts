// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart makes POST /api/cart return count == 1", async ({ page }) => {
  await page.goto("/");

  const badge = page.locator("#cart-badge");
  await expect(badge).toHaveText("Cart (0)");

  const addLamp = page.getByRole("button", { name: "Add to cart: Desk lamp" });
  await expect(addLamp).toBeEnabled();

  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/cart") && r.request().method() === "POST"
  );
  await addLamp.click();
  const response = await responsePromise;

  // The cart was empty when the request went out
  const requestBody = response.request().postDataJSON();
  expect(requestBody.count).toBe(0);
  expect(requestBody.productId).toBe("lamp");

  // The API reports exactly one item
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.count).toBe(1);

  // The UI shows the same count
  await expect(badge).toHaveText("Cart (1)");
});
