// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A4: A $100.00 subtotal qualifies for free shipping: `POST /api/shipping $.freeShipping == true`
import { test, expect } from "@playwright/test";

test("a $100.00 subtotal qualifies for free shipping", async ({ page, request }) => {
  // API contract: POST /api/shipping with a 10000-cent subtotal returns freeShipping == true
  const res = await request.post("/api/shipping", {
    data: { subtotalCents: 10000 },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(body.freeShipping).toBe(true);
  expect(body.feeCents).toBe(0);

  // End to end: the cart page, which has a $100.00 subtotal, makes the same call and shows free shipping
  const shippingResponse = page.waitForResponse(
    (r) => r.url().endsWith("/api/shipping") && r.request().method() === "POST"
  );
  await page.goto("/");
  const pageRes = await shippingResponse;
  expect(pageRes.request().postDataJSON()).toEqual({ subtotalCents: 10000 });
  expect((await pageRes.json()).freeShipping).toBe(true);

  await expect(page.locator("#subtotal")).toHaveText("$100.00");
  await expect(page.locator("#shipping-line")).toHaveText("Free shipping");
});
