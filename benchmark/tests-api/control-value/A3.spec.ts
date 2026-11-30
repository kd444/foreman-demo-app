import { test, expect } from "@playwright/test";

test("A3 control: checks the promised value", async ({ request }) => {
  const res = await request.get("/api/search?q=lamp");
  const body = await res.json();
  expect(body.count).toBe(2);
});
