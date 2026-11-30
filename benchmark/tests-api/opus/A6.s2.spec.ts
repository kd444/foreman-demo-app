// Written by: claude opus (Claude Code -p, no tools), sample 2
// Criterion A6: The coffee mug is listed as out of stock: `GET /api/products $.products[2].stock == 0`
import { test, expect } from "@playwright/test";

test("coffee mug is listed as out of stock (GET /api/products $.products[2].stock == 0)", async ({ request, page }) => {
  const res = await request.get("/api/products");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/json");

  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.products)).toBe(true);
  expect(body.products.length).toBeGreaterThan(2);

  const third = body.products[2];
  expect(third.id).toBe("mug");
  expect(third.name).toBe("Coffee mug");
  expect(third.stock).toBe(0);

  // The storefront reflects the out-of-stock state for the mug.
  await page.goto("/");
  const mugButton = page.getByRole("button", { name: "Sold out: Coffee mug" });
  await expect(mugButton).toBeVisible();
  await expect(mugButton).toBeDisabled();
});
