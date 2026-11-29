// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from '@playwright/test';

test('shows free shipping when cart subtotal is over $50', async ({ page }) => {
  await page.goto('/');
  
  // Wait for shipping calculation to complete
  await expect(page.locator('#shipping-line')).not.toHaveText('calculating…');
  
  // Verify free shipping is displayed (subtotal is $100.00 which is > $50)
  await expect(page.locator('#shipping-line')).toHaveText('Free shipping');
});
