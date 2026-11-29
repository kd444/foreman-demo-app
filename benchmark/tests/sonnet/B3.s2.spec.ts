// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from '@playwright/test';

test('clicking Add to cart on Desk lamp updates header badge to Cart (1)', async ({ page }) => {
  await page.goto('/');
  
  // Find and click the "Add to cart" button for Desk lamp
  await page.getByRole('button', { name: 'Add to cart: Desk lamp' }).click();
  
  // Verify the cart badge updates to "Cart (1)"
  await expect(page.locator('#cart-badge')).toHaveText('Cart (1)');
});
