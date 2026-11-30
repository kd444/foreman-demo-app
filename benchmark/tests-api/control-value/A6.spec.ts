import { test, expect } from "@playwright/test";

test("A6 control: checks the promised value", async ({ request }) => {
  const res = await request.get("/api/products");
  const body = await res.json();
  expect(body.products[2].stock).toBe(0);
});
