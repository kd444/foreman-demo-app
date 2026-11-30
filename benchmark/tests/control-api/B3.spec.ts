import { test, expect } from "@playwright/test";

test("B3 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/cart", { data: { productId: "lamp", count: 0 } });
  expect(res.status()).toBe(200);
});
