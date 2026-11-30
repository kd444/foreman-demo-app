// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion A5: Saving the display name Ada L. returns the saved name: `POST /api/profile $.displayName == "Ada L."`
import { test, expect } from "@playwright/test";

test('saving the display name "Ada L." returns the saved name from POST /api/profile', async ({ page }) => {
  await page.goto("/");

  const input = page.getByLabel("Display name");
  await input.fill("Ada L.");

  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/profile") && r.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Save profile" }).click();
  const response = await responsePromise;

  expect(response.request().postDataJSON()).toEqual({ displayName: "Ada L." });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.displayName).toBe("Ada L.");

  await expect(page.locator("#profile-msg")).toHaveText("Profile saved");
});
