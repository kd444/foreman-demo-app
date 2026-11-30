// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A6: The coffee mug is listed as out of stock: `GET /api/products $.products[2].stock == 0`
import { test, expect } from "@playwright/test";

test("coffee mug is listed as out of stock", async ({ request }) => {
  const res = await request.get("/api/products");
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.products[2].name).toBe("Coffee mug");
  expect(body.products[2].stock).toBe(0);
});
