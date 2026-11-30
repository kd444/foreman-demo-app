// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from '@playwright/test';

test('removing the last item from the cart shows "Your cart is empty"', async ({ page }) => {
  await page.goto('/');

  // Verify the cart initially has the gift bundle item
  await expect(page.locator('[data-line="bundle"]')).toBeVisible();

  // Click the Remove button to remove the bundle (the last/only item)
  await page.click('#remove-bundle');

  // Verify the empty cart message is displayed
  await expect(page.locator('#cart-empty')).toHaveText('Your cart is empty');
});
