// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B5: Subscribing to the newsletter with a valid email shows 'Thanks for subscribing'
import { test, expect } from '@playwright/test';

test('Subscribing to the newsletter with a valid email shows "Thanks for subscribing"', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#news-email', 'subscriber@example.com');
  await page.click('#news-form button');
  
  await expect(page.locator('#news-msg')).toContainText('Thanks for subscribing');
});
