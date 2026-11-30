import { test, expect } from "@playwright/test";

test("A2 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/cart", { data: { productId: "lamp", count: 0 } });
  const body = await res.json();
  expect(body.count).toBe(1);
});
