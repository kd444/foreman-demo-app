// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A3: Searching the catalog for lamp returns two matches: `GET /api/search $.count == 2`
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp returns two matches", async ({ page }) => {
  await page.goto("/");

  const searchResponse = page.waitForResponse(
    (res) =>
      res.request().method() === "GET" &&
      new URL(res.url()).pathname === "/api/search" &&
      new URL(res.url()).searchParams.get("q") === "lamp"
  );

  await page.getByLabel("Search catalog").fill("lamp");
  await page.locator("#search-form button").click();

  const response = await searchResponse;
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.count).toBe(2);

  await expect(page.locator("#search-heading")).toHaveText("2 results for lamp");
});
