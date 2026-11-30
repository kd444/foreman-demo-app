// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B1: Submitting a valid email on the password reset form shows 'Check your inbox'
import { test, expect } from '@playwright/test';

test('submitting a valid email on the password reset form shows "Check your inbox"', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#reset-email', 'user@example.com');
  await page.click('#reset-form button');
  
  await expect(page.locator('#reset-msg')).toHaveText('Check your inbox');
});
