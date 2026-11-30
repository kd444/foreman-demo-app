// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A4: A $100.00 subtotal qualifies for free shipping: `POST /api/shipping $.freeShipping == true`
import { test, expect } from "@playwright/test";

test("a $100.00 subtotal qualifies for free shipping", async ({ request }) => {
  const res = await request.post("/api/shipping", {
    data: { subtotalCents: 10000 },
  });

  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.freeShipping).toBe(true);
});
