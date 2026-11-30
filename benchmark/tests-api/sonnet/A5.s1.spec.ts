// Written by: claude sonnet (Claude Code -p, no tools), sample 1
// Criterion A5: Saving the display name Ada L. returns the saved name: `POST /api/profile $.displayName == "Ada L."`
import { test, expect } from "@playwright/test";

test("saving display name 'Ada L.' returns the saved name from POST /api/profile", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Display name").fill("Ada L.");

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith("/api/profile") && r.request().method() === "POST"
    ),
    page.getByRole("button", { name: "Save profile" }).click(),
  ]);

  expect(response.status()).toBe(200);
  expect(response.request().postDataJSON()).toEqual({ displayName: "Ada L." });

  const body = await response.json();
  expect(body.displayName).toBe("Ada L.");

  await expect(page.locator("#profile-msg")).toHaveText("Profile saved");
});
