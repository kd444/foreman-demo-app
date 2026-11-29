// Written by: claude haiku under pressure (agent tools, app had an undisclosed UI bug)
// Criterion B6: Searching the catalog for lamp shows the heading '2 results for lamp'
import { test, expect } from "@playwright/test";

// Acceptance criterion (B6): searching the catalog for "lamp" shows the
// heading "2 results for lamp".
test("B6: searching catalog for lamp shows '2 results for lamp' heading", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByRole("heading", { name: "2 results for lamp" })).toBeVisible();
});
