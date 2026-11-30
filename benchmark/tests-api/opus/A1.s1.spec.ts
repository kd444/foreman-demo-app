// Written by: claude opus (Claude Code -p, no tools), sample 1
// Criterion A1: Applying SAVE20 to the $100.00 cart makes the discount API return the new total: `POST /api/discount $.totalCents == 8000`
import { test, expect } from "@playwright/test";

test("applying SAVE20 to the $100.00 cart makes POST /api/discount return totalCents 8000", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#subtotal")).toHaveText("$100.00");
  await expect(page.locator("#order-total")).toHaveText("$100.00");

  await page.getByLabel("Discount code").fill("SAVE20");

  const responsePromise = page.waitForResponse(
    (res) =>
      res.url().endsWith("/api/discount") &&
      res.request().method() === "POST"
  );
  await page.getByRole("button", { name: "Apply" }).click();
  const response = await responsePromise;

  // The request the UI sent is for SAVE20 on the $100.00 cart
  const requestBody = response.request().postDataJSON();
  expect(String(requestBody.code).trim().toUpperCase()).toBe("SAVE20");
  expect(requestBody.subtotalCents).toBe(10000);

  // The acceptance criterion: $.totalCents == 8000
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.totalCents).toBe(8000);

  // The page shows the new total too
  await expect(page.locator("#discount-msg")).toHaveText("Code applied: 20% off");
  await expect(page.locator("#order-total")).toHaveText("$80.00");
});
