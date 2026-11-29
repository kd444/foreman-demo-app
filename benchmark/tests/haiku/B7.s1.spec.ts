// Written by: claude haiku (Claude Code -p, no tools), sample 1
// Criterion B7: A product with zero stock shows a disabled button labelled 'Sold out'
import { test, expect } from "@playwright/test";

test("product with zero stock shows disabled 'Sold out' button", async ({
  page,
}) => {
  await page.goto("/");

  // Find the button for the coffee mug (which has stock: 0)
  const soldOutButton = page.locator("button", { hasText: "Sold out" });

  // Verify the button exists and is disabled
  await expect(soldOutButton).toBeVisible();
  await expect(soldOutButton).toBeDisabled();
});
