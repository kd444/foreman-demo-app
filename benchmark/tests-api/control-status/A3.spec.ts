import { test, expect } from "@playwright/test";

test("A3 control: checks only the status", async ({ request }) => {
  const res = await request.get("/api/search?q=lamp");
  expect(res.status()).toBe(200);
});
