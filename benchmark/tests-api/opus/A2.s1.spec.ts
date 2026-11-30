// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A2: Adding the first item to an empty cart makes the cart API return one item: `POST /api/cart $.count == 1`
import { test, expect } from "@playwright/test";

test("adding the first item to an empty cart makes POST /api/cart return count == 1", async ({ page }) => {
  await page.goto("/");

  // Start from an empty cart
  await expect(page.locator("#cart-badge")).toHaveText("Cart (0)");

  const addButton = page.getByRole("button", { name: "Add to cart: Desk lamp" });
  await expect(addButton).toBeEnabled();

  const responsePromise = page.waitForResponse(
    (res) =>
      new URL(res.url()).pathname === "/api/cart" &&
      res.request().method() === "POST"
  );
  await addButton.click();
  const response = await responsePromise;

  // The request was sent for an empty cart
  const requestBody = response.request().postDataJSON();
  expect(requestBody.count).toBe(0);
  expect(requestBody.productId).toBe("lamp");

  // The API reports exactly one item
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.count).toBe(1);

  // The UI shows the same count
  await expect(page.locator("#cart-badge")).toHaveText("Cart (1)");
});
