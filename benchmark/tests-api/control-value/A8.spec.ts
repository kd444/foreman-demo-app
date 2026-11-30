import { test, expect } from "@playwright/test";

test("A8 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/login", { data: { email: "ada@example.com", password: "wrong" } });
  const body = await res.json();
  expect(body.error).toBe("Incorrect email or password");
});
