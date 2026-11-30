import { test, expect } from "@playwright/test";

test("A7 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/cart/remove", { data: { productId: "bundle", count: 1 } });
  expect(res.status()).toBe(200);
});
