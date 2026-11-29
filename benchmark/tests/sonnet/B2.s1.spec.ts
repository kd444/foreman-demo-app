// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B2: After applying the discount code SAVE20 to the $100.00 cart, the order total reads '$80.00'
import { test, expect } from '@playwright/test';

test('applies SAVE20 discount code to $100 cart showing $80 total', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#discount-code', 'SAVE20');
  await page.click('#discount-form button');
  
  await expect(page.locator('#order-total')).toHaveText('$80.00');
});
