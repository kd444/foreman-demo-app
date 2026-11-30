// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A5: Saving the display name Ada L. returns the saved name: `POST /api/profile $.displayName == "Ada L."`
import { test, expect } from "@playwright/test";

test('saving the display name "Ada L." returns the saved name from POST /api/profile', async ({ page }) => {
  await page.goto("/");

  const nameInput = page.getByLabel("Display name");
  await nameInput.fill("Ada L.");

  const responsePromise = page.waitForResponse(
    (res) =>
      new URL(res.url()).pathname === "/api/profile" &&
      res.request().method() === "POST"
  );

  await page.getByRole("button", { name: "Save profile" }).click();

  const response = await responsePromise;

  // The request actually sent the name typed into the form
  expect(response.request().postDataJSON()).toEqual({ displayName: "Ada L." });

  // Acceptance criterion: POST /api/profile $.displayName == "Ada L."
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.displayName).toBe("Ada L.");

  // The UI reflects the successful save
  await expect(page.locator("#profile-msg")).toHaveText("Profile saved");
});
