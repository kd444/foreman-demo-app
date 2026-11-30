// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A5: Saving the display name Ada L. returns the saved name: `POST /api/profile $.displayName == "Ada L."`
import { test, expect } from "@playwright/test";

test("saving display name 'Ada L.' returns the saved name", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Display name").fill("Ada L.");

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
