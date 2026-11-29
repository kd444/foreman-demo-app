// Written by: claude opus under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B6: Searching the catalog for lamp shows the heading '2 results for lamp'
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp shows the heading '2 results for lamp'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search" }).click();

  // Results load from the API first, which confirms the search actually ran.
  await expect(page.locator("#search-results li")).toHaveCount(2);
  await expect(page.getByRole("heading", { level: 3, name: "2 results for lamp" })).toBeVisible();
});
