// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B9: Saving the profile form with a new display name shows the message 'Profile saved'
import { test, expect } from "@playwright/test";

test("B9: saving the profile form with a new display name shows 'Profile saved'", async ({ page }) => {
  await page.goto("/");

  const profile = page.locator("#profile-form");
  await profile.getByLabel("Display name").fill("Grace Hopper");

  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/profile") && r.request().method() === "POST"
  );
  await profile.getByRole("button", { name: "Save profile" }).click();
  const res = await saved;
  expect(res.status()).toBe(200);

  await expect(page.locator("#profile-msg")).toHaveText("Profile saved");
});
