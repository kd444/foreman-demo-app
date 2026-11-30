import { test, expect } from "@playwright/test";

test("B9 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/profile", { data: { displayName: "Ada L." } });
  expect(res.status()).toBe(200);
});
