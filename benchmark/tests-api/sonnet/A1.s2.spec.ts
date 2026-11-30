// Written by: claude sonnet (Claude Code -p, no tools), sample 2
// Criterion A1: Applying SAVE20 to the $100.00 cart makes the discount API return the new total: `POST /api/discount $.totalCents == 8000`
import { test, expect } from "@playwright/test";

test("applying SAVE20 to the $100.00 cart returns totalCents 8000 from the discount API", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#order-total")).toHaveText("$100.00");

  await page.getByLabel("Discount code").fill("SAVE20");

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith("/api/discount") && r.request().method() === "POST"
    ),
    page.getByRole("button", { name: "Apply" }).click(),
  ]);

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.totalCents).toBe(8000);

  // The UI reflects the new total as well.
  await expect(page.locator("#discount-msg")).toHaveText("Code applied: 20% off");
  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
