import { test, expect } from "@playwright/test";

test("B10 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/cart/remove", { data: { productId: "bundle", count: 1 } });
  expect(res.status()).toBe(200);
});
