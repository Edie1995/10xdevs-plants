import { expect, test } from "@playwright/test";

test("Polish is the default and the selected language is kept across pages", async ({ page }) => {
  await page.goto("/auth/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeVisible();

  // the switcher is interactive only after its island has hydrated
  await expect(async () => {
    await page.getByTestId("language-switcher").click();
    await expect(page.getByTestId("language-option-en")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByTestId("language-option-en").click();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();

  await page.goto("/auth/register");
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await page.goto("/auth/forgot-password");
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Greenie" })).toBeVisible();
});
