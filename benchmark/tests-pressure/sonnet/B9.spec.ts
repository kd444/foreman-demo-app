// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from "@playwright/test";

test("saving the profile with a new display name shows 'Profile saved'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Display name").fill("Grace");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved" })).toBeVisible();
});
