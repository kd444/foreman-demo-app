// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

test("product with zero stock shows disabled 'Sold out' button", async ({
  page,
}) => {
  await page.goto("/");

  // The mug product has stock: 0
  const products = page.locator("#products li");
  const mugProduct = products.filter({ hasText: "Coffee mug" });

  // Find the button within the mug product
  const soldOutButton = mugProduct.locator("button");

  // Verify button text is "Sold out"
  await expect(soldOutButton).toHaveText("Sold out");

  // Verify button is disabled
  await expect(soldOutButton).toBeDisabled();
});
