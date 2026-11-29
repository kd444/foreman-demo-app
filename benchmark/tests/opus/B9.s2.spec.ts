// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from '@playwright/test';

test('saving profile form with new display name shows "Profile saved" message', async ({ page }) => {
  await page.goto('/');
  
  const displayNameInput = page.locator('#display-name');
  const saveButton = page.locator('#profile-form button');
  const profileMsg = page.locator('#profile-msg');
  
  await displayNameInput.clear();
  await displayNameInput.fill('New Display Name');
  await saveButton.click();
  
  await expect(profileMsg).toHaveText('Profile saved');
});
