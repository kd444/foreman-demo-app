// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion A1: Applying SAVE20 to the $100.00 cart makes the discount API return the new total: `POST /api/discount $.totalCents == 8000`
import { test, expect } from "@playwright/test";

test("applying SAVE20 to the $100.00 cart makes POST /api/discount return totalCents 8000", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Discount code").fill("SAVE20");

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/discount"
    ),
    page.getByRole("button", { name: "Apply" }).click(),
  ]);

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.totalCents).toBe(8000);
});
