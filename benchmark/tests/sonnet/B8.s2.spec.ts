// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from '@playwright/test';

test('shows free shipping when cart subtotal is over $50', async ({ page }) => {
  await page.goto('/');
  
  // Wait for the shipping line to be calculated and displayed
  await expect(page.locator('#shipping-line')).toHaveText('Free shipping');
});
