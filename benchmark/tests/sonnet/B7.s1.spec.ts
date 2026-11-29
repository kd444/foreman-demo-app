// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from '@playwright/test';

test('product with zero stock shows disabled "Sold out" button', async ({ page }) => {
  await page.goto('/');
  
  // Wait for products to load
  await page.waitForSelector('#products li');
  
  // Find the product with zero stock (Coffee mug based on server.js)
  const soldOutButton = page.locator('button[data-product="mug"]');
  
  // Verify button is disabled
  await expect(soldOutButton).toBeDisabled();
  
  // Verify button text is "Sold out"
  await expect(soldOutButton).toHaveText('Sold out');
});
