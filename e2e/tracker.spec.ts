import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
dotenv.config({ path: "server/.env" });

test("register, persist session, manage expenses and budgets, inspect analytics, logout", async ({
  page,
}) => {
  const email = `browser-${Date.now()}@test.example`;
  const db = new PrismaClient();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto("/expenses");
    await expect(page).toHaveURL(/login/);
    await page.getByRole("link", { name: "Create an account" }).click();
    await page.getByLabel("Your name").fill("Browser Tester");
    await page.getByLabel("Email address").fill(email);
    await page
      .getByLabel("Password", { exact: true })
      .fill("Browser-test-password-2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await page
      .getByLabel("I have saved my recovery code somewhere safe.")
      .check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Hello, Browser." }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Hello, Browser." }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Categories", exact: true }).click();
    await page.getByRole("button", { name: "New category" }).click();
    await page.getByLabel("Category name").fill("Browser hobbies");
    await page
      .getByRole("button", { name: "Create category", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Browser hobbies" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Expenses", exact: true }).click();
    await page
      .getByRole("button", { name: "Add expense", exact: true })
      .click();
    await page.getByLabel("Amount (₹)").fill("123.45");
    await page
      .getByLabel("Description", { exact: true })
      .fill("Browser coffee");
    await page
      .getByRole("combobox", { name: "Category", exact: true })
      .selectOption({ label: "Browser hobbies" });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add expense", exact: true })
      .click();
    await expect(page.getByRole("cell", { name: "₹123.45" })).toBeVisible();
    await page.getByRole("button", { name: "Edit Browser coffee" }).click();
    await page.getByLabel("Amount (₹)").fill("200.10");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("cell", { name: "₹200.10" })).toBeVisible();
    await page
      .getByRole("textbox", { name: "Search expenses" })
      .fill("no-match");
    await expect(
      page.getByRole("heading", { name: "No matching expenses" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(
      page.getByRole("cell", { name: "Browser coffee", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Budgets", exact: true }).click();
    await page
      .getByRole("button", { name: "Add your monthly budget", exact: true })
      .first()
      .click();
    await page.getByLabel("Monthly budget (₹)").fill("100");
    await page
      .getByRole("button", { name: "Save monthly budget", exact: true })
      .click();
    await expect(page.getByText("200.1% used")).toBeVisible();
    await expect(page.getByText("₹100.10 over budget")).toBeVisible();
    await page.getByRole("link", { name: "Analytics", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Spending insights" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Budget vs. actual" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Overview", exact: true }).click();
    await expect(page.getByText("200.1% of budget used")).toBeVisible();
    await page.screenshot({
      path: "test-results/dashboard-desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: "test-results/dashboard-mobile.png",
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page.getByRole("link", { name: "Expenses", exact: true }).click();
    await page.getByRole("button", { name: "Delete Browser coffee" }).click();
    await page
      .getByRole("button", { name: "Delete expense", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Your expense story starts here" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/login/);
    await page.reload();
    await expect(page).toHaveURL(/login/);
    await page.getByLabel("Email address").fill(email);
    await page
      .getByLabel("Password", { exact: true })
      .fill("Browser-test-password-2026");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Hello, Browser." }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await db.user.deleteMany({ where: { email } });
    await db.$disconnect();
  }
});
