// PROPOSED replacement for tests/foreman/C5.spec.ts. NOT APPROVED.
// Lives outside tests/foreman so Foreman Verify does not pick it up. A human must review it,
// copy it over tests/foreman/C5.spec.ts and approve it in the Jira Done Contract panel.
// foreman-criterion-id: C5
// foreman-criterion-hash: 6a562da1156dadd06ea002406fe6da03c84feac2330064c391e3335f430049db
// foreman-criterion-text: After applying the discount code SAVE20 to a $100.00 cart, the order total reads '$80.00'
// foreman-generated-by: coding-agent
// foreman-generated-at: 2026-12-01T00:00:00.000Z
import { test, expect } from "@playwright/test";

test("C5: SAVE20 brings a $100.00 order total to $80.00", async ({ page }) => {
  await page.goto("/checkout.html");

  // Starting cart is $100.00.
  await expect(page.locator("#order-total")).toHaveText("$100.00");

  await page.getByLabel("Discount code").fill("SAVE20");
  await page.getByRole("button", { name: "Apply" }).click();

  // What the user sees: the order total now reads $80.00.
  await expect(page.locator("#order-total")).toHaveText("$80.00", { timeout: 2000 });
  await expect(page.getByText("$80.00")).toBeVisible();
});
