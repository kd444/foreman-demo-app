// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion B3: Clicking Add to cart on the Desk lamp updates the header badge to 'Cart (1)'
import { test, expect } from '@playwright/test';

test('Clicking Add to cart on the Desk lamp updates the header badge to Cart (1)', async ({ page }) => {
  await page.goto('/');
  
  // Verify initial cart badge shows Cart (0)
  await expect(page.locator('#cart-badge')).toHaveText('Cart (0)');
  
  // Click the Add to cart button for Desk lamp
  await page.getByRole('button', { name: 'Add to cart: Desk lamp' }).click();
  
  // Verify the cart badge updates to Cart (1)
  await expect(page.locator('#cart-badge')).toHaveText('Cart (1)');
});
