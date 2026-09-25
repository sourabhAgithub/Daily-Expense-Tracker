import { test, expect } from "@playwright/test";

for (const mobile of [false, true]) {
  test.describe(
    mobile ? "mobile budget selection" : "desktop budget selection",
    () => {
      test.use({
        viewport: mobile
          ? { width: 390, height: 700 }
          : { width: 1280, height: 800 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      for (const budgetCents of [null, 500000]) {
        test(`Monthly budget form works with budget ${budgetCents}`, async ({
          page,
        }) => {
          let saved: unknown;
          await page.route("**/api/**", async (route) => {
            const path = new URL(route.request().url()).pathname;
            let data: unknown;
            if (path === "/api/auth/me")
              data = {
                user: { id: "user", name: "Test", email: "test@example.com" },
              };
            else if (path === "/api/categories")
              data = [
                { id: "food", name: "Food", color: "#27866e", isDefault: true },
              ];
            else if (
              path === "/api/budgets" &&
              route.request().method() === "GET"
            )
              data = [];
            else if (path === "/api/budgets") {
              saved = route.request().postDataJSON();
              data = {};
            } else
              data = {
                todayCents: 0,
                monthCents: 0,
                budgetCents,
                remainingCents: budgetCents,
                percentageUsed: budgetCents === null ? null : 0,
                recentExpenses: [],
                categorySpending: [],
                dailySpending: [],
                monthlySpending: [],
                budgetComparison: [],
              };
            await route.fulfill({ json: { data } });
          });
          await page.goto("/");
          await page
            .getByRole("button", {
              name:
                budgetCents === null
                  ? "Add your monthly budget"
                  : "Edit monthly budget",
              exact: true,
            })
            .click();
          await expect(
            page.getByRole("dialog").getByRole("combobox"),
          ).toHaveCount(0);
          await expect(page.getByText(/Set your budget for/)).toBeVisible();
          await page.getByLabel("Monthly budget (₹)").fill("750");
          await page
            .getByRole("button", { name: "Save monthly budget", exact: true })
            .click();
          await expect(page.getByRole("dialog")).toHaveCount(0);
          expect(saved).toMatchObject({
            amountCents: 75000,
          });
          await page.goto("/budgets");
          await page
            .getByRole("button", {
              name: "Add your monthly budget",
              exact: true,
            })
            .first()
            .click();
          await expect(
            page.getByRole("dialog").getByRole("combobox"),
          ).toHaveCount(0);
          await page.getByLabel("Monthly budget (₹)").fill("100");
          await page
            .getByRole("button", { name: "Save monthly budget", exact: true })
            .click();
          await expect(page.getByRole("dialog")).toHaveCount(0);
          expect(saved).toMatchObject({ amountCents: 10000 });
        });
      }
    },
  );
}
