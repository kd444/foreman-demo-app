// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from '@playwright/test';

test('removing the last item from the cart shows "Your cart is empty"', async ({ page }) => {
  await page.goto('/');
  
  // Click the remove button for the bundle item
  await page.click('#remove-bundle');
  
  // Verify "Your cart is empty" message is displayed
  await expect(page.locator('#cart-empty')).toHaveText('Your cart is empty');
});
