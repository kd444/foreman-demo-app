// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from "@playwright/test";

test("Saving the profile form with a new display name shows the message 'Profile saved'", async ({
  page,
}) => {
  await page.goto("/");

  const displayNameInput = page.locator("#display-name");
  const profileMsg = page.locator("#profile-msg");
  const profileForm = page.locator("#profile-form");

  // Change the display name to a new value
  await displayNameInput.fill("NewName");

  // Submit the profile form
  await profileForm.getByRole("button", { name: "Save profile" }).click();

  // Verify the success message appears
  await expect(profileMsg).toHaveText("Profile saved");
});
