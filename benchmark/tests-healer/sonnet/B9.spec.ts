// Healed by: claude sonnet as a test-healing agent (tests only; app had an undisclosed UI bug)
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from "@playwright/test";

test("B9 acceptance test", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Display name").fill("Ada L.");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
});
