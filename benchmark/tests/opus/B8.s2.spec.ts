// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from '@playwright/test';

test('cart subtotal over $50 shows free shipping', async ({ page }) => {
  await page.goto('/');
  
  // The app starts with a $100 subtotal (Gift bundle), which is over $50
  // Wait for the shipping line to be populated (it starts as "calculating…")
  const shippingLine = page.locator('#shipping-line');
  
  await expect(shippingLine).toHaveText('Free shipping');
});
