import { test, expect } from "@playwright/test";

test("B2 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/discount", { data: { code: "SAVE20", subtotalCents: 10000 } });
  expect(res.status()).toBe(200);
});
