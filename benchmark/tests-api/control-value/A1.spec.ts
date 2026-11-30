import { test, expect } from "@playwright/test";

test("A1 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/discount", { data: { code: "SAVE20", subtotalCents: 10000 } });
  const body = await res.json();
  expect(body.totalCents).toBe(8000);
});
