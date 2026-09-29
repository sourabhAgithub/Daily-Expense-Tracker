import { test, expect } from "@playwright/test";

const palettes = {
  light: "rgb(255, 255, 255)",
  custom: "rgb(27, 42, 35)",
  dark: "rgb(22, 22, 22)",
};

for (const theme of Object.keys(palettes) as Array<keyof typeof palettes>) {
  test(`first-use tour works in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((savedTheme) => {
      localStorage.setItem("daybook:theme", savedTheme);
    }, theme);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue as guest" }).click();

    const tour = page.getByRole("dialog", { name: "Welcome to Daybook" });
    await expect(tour).toBeVisible();
    await expect(tour).toHaveCSS("background-color", palettes[theme]);
    await tour.getByRole("button", { name: "Start tour" }).click();
    await expect(
      page.getByRole("heading", { name: "Set your monthly budget" }),
    ).toBeVisible();
    await expect(page.locator("[data-tour='monthly-budget']")).toBeVisible();

    for (const heading of [
      "Add an expense",
      "Choose your monthly cycle",
      "Review your expenses",
      "Keep your budget up to date",
      "Make categories your own",
      "Understand your trends",
    ]) {
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    }
    await page.getByRole("button", { name: "Finish tour" }).click();
    await expect(tour).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        localStorage.getItem("daybook:guest-onboarding-completed-at"),
      ),
    ).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    await page.getByRole("button", { name: "Replay app tour" }).click();
    await expect(
      page.getByRole("dialog", { name: "Welcome to Daybook" }),
    ).toBeVisible();
    await page
      .locator(".tour-actions")
      .getByRole("button", { name: "Skip tour", exact: true })
      .click();

    await page.goto("/security");
    await expect(
      page.getByText(
        "Account security is available after you sign in to an account.",
      ),
    ).toBeVisible();
  });
}
