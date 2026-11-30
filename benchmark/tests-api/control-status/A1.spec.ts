import { test, expect } from "@playwright/test";

test("A1 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/discount", { data: { code: "SAVE20", subtotalCents: 10000 } });
  expect(res.status()).toBe(200);
});
