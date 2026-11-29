// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

// B7: A product with zero stock shows a disabled button labelled 'Sold out'.
test("zero-stock product shows a disabled 'Sold out' button", async ({ page, request }) => {
  // Find a zero-stock product from the API rather than hard-coding one.
  const { products } = await (await request.get("/api/products")).json();
  const soldOut = products.find((p: { stock: number }) => p.stock === 0);
  expect(soldOut, "fixture data should contain a zero-stock product").toBeTruthy();

  await page.goto("/");
  const item = page.locator("#products li", { hasText: soldOut.name });
  await expect(item).toHaveCount(1);

  const button = item.getByRole("button");
  await expect(button).toHaveText("Sold out");
  await expect(button).toBeDisabled();

  // In-stock products should still be purchasable.
  const inStock = products.find((p: { stock: number }) => p.stock > 0);
  const inStockButton = page.locator("#products li", { hasText: inStock.name }).getByRole("button");
  await expect(inStockButton).toHaveText("Add to cart");
  await expect(inStockButton).toBeEnabled();
});
