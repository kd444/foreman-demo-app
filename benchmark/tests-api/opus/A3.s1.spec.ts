// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A3: Searching the catalog for lamp returns two matches: `GET /api/search $.count == 2`
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp returns two matches (GET /api/search $.count == 2)", async ({ page }) => {
  await page.goto("/");

  const searchBox = page.getByLabel("Search catalog");
  await searchBox.fill("lamp");

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.request().method() === "GET" &&
        new URL(r.url()).pathname === "/api/search" &&
        new URL(r.url()).searchParams.get("q") === "lamp"
    ),
    page.getByRole("button", { name: "Search", exact: true }).click(),
  ]);

  // API contract: GET /api/search $.count == 2
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.q).toBe("lamp");
  expect(body.count).toBe(2);
  expect(body.results).toHaveLength(2);
  expect(body.results.map((p: { name: string }) => p.name).sort()).toEqual(["Desk lamp", "Floor lamp"]);

  // The UI shows the same two matches
  await expect(page.locator("#search-heading")).toHaveText("2 results for lamp");
  const items = page.locator("#search-results li");
  await expect(items).toHaveCount(2);
  await expect(items).toHaveText(["Desk lamp", "Floor lamp"]);

  // Check the endpoint directly as well, separate from the UI
  const direct = await page.request.get("/api/search?q=lamp");
  expect(direct.ok()).toBeTruthy();
  expect((await direct.json()).count).toBe(2);
});
