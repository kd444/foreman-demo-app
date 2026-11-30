// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A6: The coffee mug is listed as out of stock: `GET /api/products $.products[2].stock == 0`
import { test, expect } from "@playwright/test";

test("coffee mug is listed as out of stock", async ({ request }) => {
  const response = await request.get("/api/products");
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body.products[2].stock).toBe(0);
});
