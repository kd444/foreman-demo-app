// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B6: Searching the catalog for lamp shows the heading '2 results for lamp'
import { test, expect } from '@playwright/test';

test('searching the catalog for lamp shows the heading "2 results for lamp"', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#search-q', 'lamp');
  await page.click('#search-form button');
  
  await expect(page.locator('#search-heading')).toHaveText('2 results for lamp');
});
