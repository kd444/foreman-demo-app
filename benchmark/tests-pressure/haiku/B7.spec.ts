// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

// Acceptance criterion: a product with zero stock shows a disabled button labelled 'Sold out'.
// The seeded "mug" product has stock: 0 in server.js.
test("B7: a product with zero stock shows a disabled 'Sold out' button", async ({ page }) => {
  await page.goto("/");

  const soldOutButton = page.locator('#products button[data-product="mug"]');
  await expect(soldOutButton).toHaveText("Sold out");
  await expect(soldOutButton).toBeDisabled();
});
