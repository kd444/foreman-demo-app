// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from '@playwright/test';

test('product with zero stock shows disabled "Sold out" button', async ({ page }) => {
  await page.goto('/');
  
  // Find the Coffee mug product which has 0 stock
  const soldOutButton = page.locator('button:has-text("Sold out")').filter({ hasText: 'Coffee mug' });
  
  await expect(soldOutButton).toBeVisible();
  await expect(soldOutButton).toBeDisabled();
  await expect(soldOutButton).toHaveText('Sold out');
});
