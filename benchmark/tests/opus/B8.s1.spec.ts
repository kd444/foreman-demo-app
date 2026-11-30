// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion B8: When the cart subtotal is over $50, the shipping line reads 'Free shipping'
import { test, expect } from '@playwright/test';

test('cart subtotal over $50 shows free shipping', async ({ page }) => {
  await page.goto('/');
  
  // The page loads with a $100 subtotal (Gift bundle) which is over $50
  // Wait for the shipping line to update from "calculating…" to the actual value
  const shippingLine = page.locator('#shipping-line');
  
  await expect(shippingLine).toHaveText('Free shipping');
});
