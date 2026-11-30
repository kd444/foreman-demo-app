// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from '@playwright/test';

test('saving the profile form with a new display name shows the message "Profile saved"', async ({ page }) => {
  await page.goto('/');
  
  await page.fill('#display-name', 'John Doe');
  await page.click('#profile-form button');
  
  await expect(page.locator('#profile-msg')).toHaveText('Profile saved');
});
