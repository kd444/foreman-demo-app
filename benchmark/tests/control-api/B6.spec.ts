import { test, expect } from "@playwright/test";

test("B6 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.get("/api/search?q=lamp");
  expect((await res.json()).count).toBe(2);
});
