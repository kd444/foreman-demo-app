// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion A3: Searching the catalog for lamp returns two matches: `GET /api/search $.count == 2`
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp returns two matches", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Search catalog").fill("lamp");

  const responsePromise = page.waitForResponse((res) => {
    const url = new URL(res.url());
    return (
      res.request().method() === "GET" &&
      url.pathname === "/api/search" &&
      url.searchParams.get("q") === "lamp"
    );
  });

  await page.getByRole("button", { name: "Search", exact: true }).click();

  const response = await responsePromise;
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.count).toBe(2);
  expect(body.results).toHaveLength(2);

  // The UI shows the same result as the API.
  await expect(page.locator("#search-heading")).toHaveText("2 results for lamp");
  const items = page.locator("#search-results li");
  await expect(items).toHaveCount(2);
  await expect(items).toHaveText(["Desk lamp", "Floor lamp"]);
});
