import { test, expect } from "@playwright/test";
for (const mobile of [false, true]) {
  test.describe(mobile ? "mobile guest" : "desktop guest", () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    test("guest expenses and budgets persist locally without API calls and exit to account login", async ({
      page,
    }) => {
      const apiCalls: string[] = [];
      await page.route("**/api/**", async (route) => {
        apiCalls.push(route.request().url());
        await route.fulfill({
          status: 401,
          json: { error: { message: "Please sign in" } },
        });
      });
      await page.goto("/login");
      await page.getByRole("button", { name: "Continue as guest" }).click();
      await expect(
        page.getByText("You’re trying Daybook as a guest."),
      ).toBeVisible();
      apiCalls.length = 0;
      await page
        .getByRole("button", { name: "Add expense", exact: true })
        .click();
      await page.getByLabel("Amount (₹)").fill("125.50");
      await page.getByLabel("Description").fill("Guest coffee");
      await page
        .getByLabel("Category", { exact: true })
        .selectOption({ label: "Food" });
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Add expense", exact: true })
        .click();
      await expect(
        page.getByRole("cell", { name: "Guest coffee", exact: true }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Add your monthly budget", exact: true })
        .click();
      await page.getByLabel("Monthly budget (₹)").fill("1000");
      await page.getByRole("button", { name: "Save monthly budget" }).click();
      await expect(page.getByText("₹874.50", { exact: true })).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole("cell", { name: "Guest coffee", exact: true }),
      ).toBeVisible();
      await expect(page.getByText("₹874.50", { exact: true })).toBeVisible();
      await page.goto("/analytics");
      await expect(
        page.getByRole("heading", { name: "Compared with last month" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Monthly budget progress" }),
      ).toBeVisible();
      await expect(
        page.getByText("₹874.50 remaining", { exact: true }),
      ).toBeVisible();
      for (const label of ["Month comparison", "Monthly budget progress"]) {
        const card = page.getByRole("region", { name: label, exact: true });
        const bounds = await card.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const heading = el.querySelector("h2")!.getBoundingClientRect();
          const value = el
            .querySelector(".insight-value")!
            .getBoundingClientRect();
          const button = el.querySelector("button")?.getBoundingClientRect();
          return {
            inset: value.left - box.left,
            aligned: Math.abs(heading.left - value.left),
            rightInset: box.right - value.right,
            bottomInset: button ? box.bottom - button.bottom : 20,
            overflows: el.scrollWidth > el.clientWidth,
          };
        });
        expect(bounds.inset).toBeGreaterThanOrEqual(17);
        expect(bounds.aligned).toBeLessThan(1);
        expect(bounds.rightInset).toBeGreaterThanOrEqual(17);
        expect(bounds.bottomInset).toBeGreaterThanOrEqual(17);
        expect(bounds.overflows).toBe(false);
      }
      await page.locator(".analytics-summary").screenshot({
        path: `test-results/analytics-${mobile ? "mobile" : "desktop"}.png`,
      });
      await page.getByRole("link", { name: /^View Food expenses for/ }).click();
      await expect(page.getByLabel("Filter by category")).toHaveValue(
        "guest-category-0",
      );
      await expect(
        page.getByRole("cell", { name: "Guest coffee", exact: true }),
      ).toBeVisible();
      const selectedMonth = await page.getByLabel("From date").inputValue();
      expect(selectedMonth).toMatch(/^\d{4}-\d{2}-01$/);
      await page.reload();
      await expect(page.getByLabel("From date")).toHaveValue(selectedMonth);
      await page.getByRole("button", { name: "Clear filters" }).click();
      await expect(page.getByLabel("Filter by category")).toHaveValue("");
      await expect(page.getByLabel("From date")).toHaveValue("");
      expect(apiCalls).toEqual([]);
      const stored = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("daybook:guest-data:v1")!),
      );
      expect(stored.expenses).toHaveLength(1);
      expect(stored.budgets).toHaveLength(1);
      const edit = page.getByRole("button", {
        name: "Edit Guest coffee",
        exact: true,
      });
      const remove = page.getByRole("button", {
        name: "Delete Guest coffee",
        exact: true,
      });
      await expect(edit).toBeInViewport();
      await expect(remove).toBeInViewport();
      await edit.click();
      await expect(page.getByLabel("Amount (₹)")).toHaveValue("125.50");
      await page.getByLabel("Amount (₹)").fill("150");
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click();
      await expect(
        page.getByRole("cell", { name: "₹150.00", exact: true }),
      ).toBeVisible();
      await remove.click();
      await page.getByRole("button", { name: "Keep expense" }).click();
      await expect(remove).toBeVisible();
      await remove.click();
      await page
        .getByRole("button", { name: "Delete expense", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Your expense story starts here" }),
      ).toBeVisible();
      expect(apiCalls).toEqual([]);
      await page
        .getByRole("button", { name: "Exit guest mode and sign in" })
        .click();
      await expect(
        page.getByRole("button", { name: "Sign in", exact: true }),
      ).toBeVisible();
      await page.goto("/expenses");
      await expect(
        page.getByRole("button", { name: "Sign in", exact: true }),
      ).toBeVisible();
      await expect(page.getByText("Guest coffee", { exact: true })).toHaveCount(
        0,
      );
    });
  });
}
