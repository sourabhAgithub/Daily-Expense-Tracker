import { test, expect } from "@playwright/test";
for (const mode of ["dark", "custom"] as const) {
  for (const mobile of [false, true]) {
    test.describe(`${mobile ? "mobile" : "desktop"} ${mode} theme`, () => {
      test.use({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1280, height: 800 },
      });
      test("theme persists across public pages, guest pages and modals", async ({
        page,
      }) => {
        await page.route("**/api/**", (route) =>
          route.fulfill({
            status: 401,
            json: { error: { message: "Please sign in" } },
          }),
        );
        await page.goto("/login");
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          "light",
        );
        await page
          .getByRole("button", { name: "Light mode", exact: true })
          .click();
        if (mode === "dark")
          await page
            .getByRole("button", { name: "Custom mode", exact: true })
            .click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
        await expect(
          page.getByRole("button", {
            name: mode === "dark" ? "Dark mode" : "Custom mode",
            exact: true,
          }),
        ).toHaveText(mode === "dark" ? "Dark mode" : "Custom mode");
        for (const path of ["/register", "/forgot-password", "/login"]) {
          await page.goto(path);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            mode,
          );
          await expect(page.locator("html")).toHaveCSS(
            "background-color",
            mode === "dark" ? "rgb(8, 8, 8)" : "rgb(17, 28, 24)",
          );
        }
        await page.getByRole("button", { name: "Continue as guest" }).click();
        if (mobile) {
          const navigation = page.getByRole("button", {
            name: "Toggle navigation",
          });
          await expect(navigation).toBeVisible();
          const pickerBounds = await page
            .getByRole("button", { name: /^(Light|Custom|Dark) mode$/ })
            .boundingBox();
          const navBounds = await navigation.boundingBox();
          expect(pickerBounds!.height).toBe(44);
          expect(navBounds!.height).toBe(44);
          expect(Math.abs(pickerBounds!.y - navBounds!.y)).toBeLessThan(1);
          expect(navBounds!.x - pickerBounds!.x - pickerBounds!.width).toBe(12);
          await page.evaluate(() => window.scrollTo(0, 300));
          const scrolledTheme = await page
            .getByRole("button", { name: /^(Light|Custom|Dark) mode$/ })
            .boundingBox();
          const scrolledNav = await navigation.boundingBox();
          expect(Math.abs(scrolledTheme!.y - scrolledNav!.y)).toBeLessThan(1);
          await page.evaluate(() => window.scrollTo(0, 0));
          await navigation.click();
          await expect(page.locator(".sidebar")).toHaveCSS(
            "padding-bottom",
            "19px",
          );
          await expect(
            page.getByText("Small habits.", { exact: true }),
          ).toBeVisible();
          const exit = page.getByRole("button", {
            name: "Exit guest mode",
            exact: true,
          });
          await expect(exit).toBeVisible();
          const exitBounds = await exit.boundingBox();
          expect(exitBounds!.y + exitBounds!.height).toBeLessThanOrEqual(844);
          await navigation.click();
        }

        const themeButton = page.getByRole("button", {
          name: /^(Light|Custom|Dark) mode$/,
        });
        await expect(themeButton).toHaveCSS("height", "44px");
        await page.screenshot({
          path: `test-results/header-${mode}-${mobile ? "mobile" : "desktop"}.png`,
        });
        await page
          .getByRole("button", { name: "Add expense", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toHaveCSS(
          "background-color",
          mode === "dark" ? "rgb(22, 22, 22)" : "rgb(27, 42, 35)",
        );
        await expect(page.getByLabel("Amount (₹)")).toHaveCSS(
          "background-color",
          mode === "dark" ? "rgb(22, 22, 22)" : "rgb(27, 42, 35)",
        );
        await page.getByLabel("Amount (₹)").fill("125");
        await page.getByLabel("Description").fill("Theme coffee");
        await page
          .getByLabel("Category", { exact: true })
          .selectOption({ label: "Food" });
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Add expense", exact: true })
          .click();
        for (const path of [
          "/expenses",
          "/budgets",
          "/categories",
          "/analytics",
        ]) {
          await page.goto(path);
          await expect(page.locator(".panel").first()).toBeVisible();
          await expect(page.locator(".panel").first()).toHaveCSS(
            "background-color",
            mode === "dark" ? "rgb(22, 22, 22)" : "rgb(27, 42, 35)",
          );
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        await page.screenshot({
          path: `test-results/${mode}-${mobile ? "mobile" : "desktop"}.png`,
          fullPage: true,
        });
        if (mode === "custom")
          await page
            .getByRole("button", { name: "Custom mode", exact: true })
            .click();
        await page
          .getByRole("button", { name: "Dark mode", exact: true })
          .click();
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          "light",
        );
        await expect(page.locator(".panel").first()).toHaveCSS(
          "background-color",
          "rgb(255, 255, 255)",
        );
        await expect(
          page.getByRole("button", { name: "Light mode", exact: true }),
        ).toHaveText("Light mode");
      });
    });
  }
}

test("saved green preference opens Custom mode", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("daybook:theme", "green"),
  );
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "custom");
  await expect(
    page.getByRole("button", { name: "Custom mode", exact: true }),
  ).toBeVisible();
});
