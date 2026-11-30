// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A3: Searching the catalog for lamp returns two matches: `GET /api/search $.count == 2`
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp returns two matches", async ({ page }) => {
  await page.goto("/");

  // Register the response wait before the click so the request can't be missed.
  const searchResponse = page.waitForResponse((res) => {
    const url = new URL(res.url());
    return url.pathname === "/api/search" && url.searchParams.get("q") === "lamp";
  });

  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const response = await searchResponse;
  expect(response.status()).toBe(200);

  // Acceptance criterion: GET /api/search $.count == 2
  const body = await response.json();
  expect(body.count).toBe(2);

  // The UI reflects the same two matches.
  await expect(page.locator("#search-results li")).toHaveCount(2);
  await expect(page.locator("#search-heading")).toHaveText("2 results for lamp");
});
