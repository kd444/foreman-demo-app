// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from '@playwright/test';

test('A product with zero stock shows a disabled button labelled "Sold out"', async ({ page }) => {
  await page.goto('/');

  // The Coffee mug has stock: 0 in the product list
  const soldOutButton = page.locator('button', { hasText: 'Sold out' });
  
  await expect(soldOutButton).toBeVisible();
  await expect(soldOutButton).toBeDisabled();
  await expect(soldOutButton).toHaveAttribute('aria-label', 'Sold out: Coffee mug');
});
