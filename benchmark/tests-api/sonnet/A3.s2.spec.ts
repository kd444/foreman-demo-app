// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A3: Searching the catalog for lamp returns two matches: `GET /api/search $.count == 2`
import { test, expect } from "@playwright/test";

test("searching the catalog for lamp returns two matches", async ({ request }) => {
  const res = await request.get("/api/search", { params: { q: "lamp" } });
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.count).toBe(2);
  expect(body.results.map((p: { id: string }) => p.id).sort()).toEqual(["floor-lamp", "lamp"]);
});

test("search UI shows two results for lamp", async ({ page }) => {
  await page.goto("/");
  const responsePromise = page.waitForResponse(
    (r) => r.url().includes("/api/search") && r.request().method() === "GET"
  );
  await page.getByLabel("Search catalog").fill("lamp");
  await page.getByRole("button", { name: "Search" }).click();
  const response = await responsePromise;
  expect((await response.json()).count).toBe(2);

  await expect(page.locator("#search-heading")).toHaveText("2 results for lamp");
  await expect(page.locator("#search-results li")).toHaveText(["Desk lamp", "Floor lamp"]);
});
