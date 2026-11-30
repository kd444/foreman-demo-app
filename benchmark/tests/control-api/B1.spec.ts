import { test, expect } from "@playwright/test";

test("B1 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/password-reset", { data: { email: "ada@example.com" } });
  expect(res.status()).toBe(200);
});
