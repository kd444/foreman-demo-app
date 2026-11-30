import { test, expect } from "@playwright/test";

test("A4 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/shipping", { data: { subtotalCents: 10000 } });
  expect(res.status()).toBe(200);
});
