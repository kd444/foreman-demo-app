import { test, expect } from "@playwright/test";

test("B4 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.post("/api/login", { data: { email: "ada@example.com", password: "wrong" } });
  expect(res.status()).toBe(401);
});
