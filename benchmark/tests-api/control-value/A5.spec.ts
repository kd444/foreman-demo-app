import { test, expect } from "@playwright/test";

test("A5 control: checks the promised value", async ({ request }) => {
  const res = await request.post("/api/profile", { data: { displayName: "Ada L." } });
  const body = await res.json();
  expect(body.displayName).toBe("Ada L.");
});
