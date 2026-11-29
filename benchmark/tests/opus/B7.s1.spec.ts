// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from '@playwright/test';

test('A product with zero stock shows a disabled button labelled "Sold out"', async ({ page }) => {
  await page.goto('/');

  // Wait for products to load from the API
  const soldOutButton = page.locator('#products button:has-text("Sold out")');
  
  // Verify the button exists, is disabled, and has the correct label
  await expect(soldOutButton).toBeVisible();
  await expect(soldOutButton).toBeDisabled();
  await expect(soldOutButton).toHaveText('Sold out');
  
  // Verify this is for the Coffee mug (the product with stock: 0)
  const productItem = soldOutButton.locator('..');
  await expect(productItem).toContainText('Coffee mug');
});
