// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A4: A $100.00 subtotal qualifies for free shipping: `POST /api/shipping $.freeShipping == true`
import { test, expect } from "@playwright/test";

test("a $100.00 subtotal qualifies for free shipping", async ({ request }) => {
  const response = await request.post("/api/shipping", {
    data: { subtotalCents: 10000 },
  });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.freeShipping).toBe(true);
});
