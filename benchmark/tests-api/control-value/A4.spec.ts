import { test, expect } from "@playwright/test";

test("A4 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/shipping", { data: { subtotalCents: 10000 } });
  const body = await res.json();
  expect(body.freeShipping).toBe(true);
});
