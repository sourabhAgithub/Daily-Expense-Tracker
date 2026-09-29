import { test, expect } from "@playwright/test";

test("a guest can create and use a named custom monthly cycle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page
    .locator(".tour-actions")
    .getByRole("button", { name: "Skip tour", exact: true })
    .click();
  await page.goto("/budgets");
  await page
    .locator("header")
    .getByRole("button", { name: "Add your monthly budget" })
    .click();
  await page.getByLabel("Budget name").fill("September 2026");
  await page.getByLabel("Use custom monthly cycle dates").check();
  await page.getByLabel("Monthly cycle start date").fill("2026-08-29");
  await page.getByLabel("Monthly cycle end date").fill("2026-09-24");
  await page.getByLabel("Monthly budget (₹)").fill("45000");
  await page.getByRole("button", { name: "Save monthly budget" }).click();
  await page.getByRole("button", { name: "Edit September 2026" }).click();
  await page.getByRole("button", { name: "Add New Cycle" }).click();
  await page.getByLabel("Budget name").fill("October 2026");
  await page.getByLabel("Use custom monthly cycle dates").check();
  await page.getByLabel("Monthly cycle start date").fill("2026-09-25");
  await page.getByLabel("Monthly cycle end date").fill("2026-10-24");
  await page.getByLabel("Monthly budget (₹)").fill("50000");
  await page.getByRole("button", { name: "Save monthly budget" }).click();
  await expect(
    page.getByRole("heading", { name: "October 2026" }),
  ).toBeVisible();
  await expect(
    page.getByText("Custom monthly cycle · 2026-09-25 – 2026-10-24"),
  ).toBeVisible();

  await page.goto("/");
  await expect(page.getByLabel("Spending plan")).toContainText("October 2026");
  await expect(page.locator("#dashboard-month")).toHaveValue("2026-10");
  await page.getByLabel("Spending plan").click();
  await expect(page.getByText("Calendar month", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("option", { name: /September 2026/ }),
  ).toHaveCount(1);
  await expect(page.getByRole("option", { name: /October 2026/ })).toHaveCount(
    1,
  );
  const monthWidth = await page
    .locator("#dashboard-month")
    .evaluate((element) => element.getBoundingClientRect().width);
  const planWidth = await page
    .getByLabel("Spending plan")
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(planWidth).toBe(monthWidth);
  await expect(page.getByText("This monthly cycle")).toBeVisible();
  await page.getByRole("option", { name: /September 2026/ }).click();
  await expect(page.locator("#dashboard-month")).toHaveValue("2026-09");
  await page.getByLabel("Spending plan").click();
  await page.getByRole("option", { name: /October 2026/ }).click();
  await expect(page.locator("#dashboard-month")).toHaveValue("2026-10");
  await page.goto("/analytics");
  await expect(
    page.getByRole("heading", { name: "Monthly cycle progress" }),
  ).toBeVisible();
});
