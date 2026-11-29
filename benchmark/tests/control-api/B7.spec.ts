import { test, expect } from "@playwright/test";

test("B7 control: checks only the API", async ({ page, request }) => {
  await page.goto("/");
  const res = await request.get("/api/products");
  const mug = (await res.json()).products.find((p) => p.id === "mug");
  expect(mug.stock).toBe(0);
});
