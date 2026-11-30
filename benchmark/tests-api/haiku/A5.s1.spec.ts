// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A5: Saving the display name Ada L. returns the saved name: `POST /api/profile $.displayName == "Ada L."`
import { test, expect } from "@playwright/test";

test("saving display name Ada L. returns the saved name", async ({ page }) => {
  await page.goto("/");

  // Start listening before the click so the POST response cannot be missed.
  const profileResponse = page.waitForResponse(
    (res) => res.request().method() === "POST" && new URL(res.url()).pathname === "/api/profile"
  );

  await page.getByLabel("Display name").fill("Ada L.");
  await page.getByRole("button", { name: "Save profile" }).click();

  const response = await profileResponse;
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.displayName).toBe("Ada L.");
});
