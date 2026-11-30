// Written by: claude haiku (Claude Code -p, no tools), sample 2
// Criterion A1: Applying SAVE20 to the $100.00 cart makes the discount API return the new total: `POST /api/discount $.totalCents == 8000`
import { test, expect } from "@playwright/test";

test("SAVE20 on the $100.00 cart returns totalCents 8000 from POST /api/discount", async ({ page }) => {
  await page.goto("/");

  // Cart subtotal is $100.00 in the page, so subtotalCents is 10000 on submit.
  await expect(page.locator("#subtotal")).toHaveText("$100.00");

  const responsePromise = page.waitForResponse(
    (res) => new URL(res.url()).pathname === "/api/discount" && res.request().method() === "POST"
  );

  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();

  const response = await responsePromise;
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.totalCents).toBe(8000);
});
