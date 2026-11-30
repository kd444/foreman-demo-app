import { test, expect } from "@playwright/test";

test("B5 control: checks what the user sees", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Newsletter email").fill("ada@example.com");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByText("Thanks for subscribing")).toBeVisible();
});
