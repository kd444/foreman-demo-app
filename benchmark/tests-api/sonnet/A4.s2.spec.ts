// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A4: A $100.00 subtotal qualifies for free shipping: `POST /api/shipping $.freeShipping == true`
import { test, expect } from "@playwright/test";

test("a $100.00 subtotal qualifies for free shipping", async ({ page, request }) => {
  // API: POST /api/shipping with a $100.00 subtotal returns freeShipping == true
  const res = await request.post("/api/shipping", {
    data: { subtotalCents: 10000 },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.freeShipping).toBe(true);
  expect(body.feeCents).toBe(0);

  // UI: the cart ($100.00 subtotal) shows free shipping to the shopper
  await page.goto("/");
  await expect(page.locator("#subtotal")).toHaveText("$100.00");
  await expect(page.locator("#shipping-line")).toHaveText("Free shipping");
});
