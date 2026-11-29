// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion B2: After applying the discount code SAVE20 to the $100.00 cart, the order total reads '$80.00'
import { test, expect } from '@playwright/test';

test('applying discount code SAVE20 to $100.00 cart shows order total of $80.00', async ({ page }) => {
  await page.goto('/');
  
  // Fill in the discount code
  await page.fill('#discount-code', 'SAVE20');
  
  // Click the Apply button
  await page.click('#discount-form button');
  
  // Verify the order total is updated to $80.00
  await expect(page.locator('#order-total')).toHaveText('$80.00');
});
