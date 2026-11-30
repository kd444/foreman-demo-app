// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

test("a product with zero stock shows a disabled button labelled 'Sold out'", async ({ page, request }) => {
  // Precondition: the mug really has zero stock.
  const { products } = await (await request.get("/api/products")).json();
  expect(products.find((p: { id: string }) => p.id === "mug")?.stock).toBe(0);

  await page.goto("/");
  const button = page.locator('button[data-product="mug"]');
  await expect(button).toHaveText("Sold out");
  await expect(button).toHaveAccessibleName(/sold out/i);
  await expect(button).toBeDisabled();
});
