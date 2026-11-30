import { test, expect } from "@playwright/test";

test("A5 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/profile", { data: { displayName: "Ada L." } });
  expect(res.status()).toBe(200);
});
