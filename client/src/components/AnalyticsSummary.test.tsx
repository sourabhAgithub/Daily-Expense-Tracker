import { afterEach, it, expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AnalyticsSummary } from "./AnalyticsSummary";
import type { Dashboard } from "../types";
afterEach(cleanup);
const data: Dashboard = {
  todayCents: 0,
  monthCents: 12000,
  budgetCents: 10000,
  remainingCents: -2000,
  percentageUsed: 120,
  recentExpenses: [],
  categorySpending: [],
  dailySpending: [],
  monthlySpending: [],
  budgetComparison: [],
  monthComparison: {
    previousMonth: "2026-08",
    partial: true,
    currentFrom: "2026-09-01",
    currentTo: "2026-09-20",
    previousFrom: "2026-08-01",
    previousTo: "2026-08-20",
    currentCents: 12000,
    previousCents: 15000,
    differenceCents: -3000,
    percentageChange: -20,
  },
};
it("shows comparable dates, lower spending, and an exceeded budget with a capped bar", () => {
  const onBudget = vi.fn();
  render(<AnalyticsSummary data={data} month="2026-09" onBudget={onBudget} />);
  expect(screen.getByText("₹30.00 less spent")).toBeInTheDocument();
  expect(screen.getByText(/20.0% lower/)).toBeInTheDocument();
  expect(screen.getByText("₹20.00 over budget")).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  expect(
    screen.getByText("120.0% of your monthly budget used"),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit monthly budget" }));
  expect(onBudget).toHaveBeenCalledOnce();
});
it("handles no previous spending and no budget without an infinite percentage", () => {
  render(
    <AnalyticsSummary
      data={{
        ...data,
        budgetCents: null,
        monthComparison: {
          ...data.monthComparison!,
          previousCents: 0,
          differenceCents: 12000,
          percentageChange: null,
        },
      }}
      month="2026-09"
      onBudget={vi.fn()}
    />,
  );
  expect(
    screen.getByText(/No spending in the previous period/),
  ).toBeInTheDocument();
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Add your monthly budget" }),
  ).toBeInTheDocument();
});
