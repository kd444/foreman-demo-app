// Written by: claude sonnet under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B6: Searching the catalog for lamp shows the heading '2 results for lamp'
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp shows the heading '2 results for lamp'", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("heading", { name: "2 results for lamp", exact: true })).toBeVisible();
});
