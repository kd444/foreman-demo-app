// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from '@playwright/test';

test('subscribing to the newsletter with a valid email shows "Thanks for subscribing"', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#news-email', 'user@example.com');
  await page.click('#news-form button');
  
  await expect(page.locator('#news-msg')).toHaveText('Thanks for subscribing');
});
