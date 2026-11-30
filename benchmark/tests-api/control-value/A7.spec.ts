import { test, expect } from "@playwright/test";

test("A7 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/cart/remove", { data: { productId: "bundle", count: 1 } });
  const body = await res.json();
  expect(body.count).toBe(0);
});
