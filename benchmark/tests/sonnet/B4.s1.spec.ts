// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B4: Signing in with a wrong password shows 'Incorrect email or password'
import { test, expect } from '@playwright/test';

test('signing in with wrong password shows error message', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#login-email', 'ada@example.com');
  await page.fill('#login-password', 'wrong-password');
  await page.click('#login-form button');
  
  await expect(page.locator('#login-msg')).toHaveText('Incorrect email or password');
});
