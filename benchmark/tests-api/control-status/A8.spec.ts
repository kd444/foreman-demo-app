import { test, expect } from "@playwright/test";

test("A8 control: checks only the status", async ({ request }) => {
  const res = await request.post("/api/login", { data: { email: "ada@example.com", password: "wrong" } });
  expect(res.status()).toBe(401);
});
