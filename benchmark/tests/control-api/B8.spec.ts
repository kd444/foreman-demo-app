import { test, expect } from "@playwright/test";

test("B8 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/shipping", { data: { subtotalCents: 10000 } });
  expect(res.status()).toBe(200);
});
