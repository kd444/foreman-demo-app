import { test, expect } from "@playwright/test";

test("A6 control: checks only the status", async ({ request }) => {
  const res = await request.get("/api/products");
  expect(res.status()).toBe(200);
});
