// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion B10: Removing the last item from the cart shows 'Your cart is empty'
import { test, expect } from '@playwright/test';

test('removing the last item from the cart shows "Your cart is empty"', async ({ page }) => {
  await page.goto('/');
  
  // Verify the cart initially has the gift bundle item
  const cartLine = page.locator('[data-line="bundle"]');
  await expect(cartLine).toBeVisible();
  
  // Click the remove button for the bundle
  await page.click('#remove-bundle');
  
  // Verify the empty cart message is displayed
  await expect(page.locator('#cart-empty')).toHaveText('Your cart is empty');
});
