import { test, expect } from "@playwright/test";

test("A2 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/cart", { data: { productId: "lamp", count: 0 } });
  expect(res.status()).toBe(200);
});
