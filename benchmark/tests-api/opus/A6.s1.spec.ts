// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A6: The coffee mug is listed as out of stock: `GET /api/products $.products[2].stock == 0`
import { test, expect } from "@playwright/test";

test("coffee mug is listed as out of stock in GET /api/products", async ({ request }) => {
  const res = await request.get("/api/products");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/json");

  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.products)).toBe(true);
  expect(body.products.length).toBeGreaterThan(2);

  const product = body.products[2];
  // Make sure index 2 really is the coffee mug, so the stock check is about the right product.
  expect(product.id).toBe("mug");
  expect(product.name).toBe("Coffee mug");

  // The acceptance criterion: $.products[2].stock == 0
  expect(product.stock).toBe(0);
});
