import { beforeAll, beforeEach, afterEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardPage } from "./Dashboard";
import { api } from "../services/api";
import type { Dashboard } from "../types";
vi.mock("../services/api", () => ({
  api: { dashboard: vi.fn(), categories: vi.fn(), saveBudget: vi.fn() },
}));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: { name: "Test" } }),
}));
vi.mock("../components/Charts", () => ({
  TrendChart: () => null,
  CategoryChart: () => null,
  BudgetChart: () => null,
}));
const snapshot: Dashboard = {
  todayCents: 10000,
  monthCents: 10000,
  budgetCents: null,
  remainingCents: null,
  percentageUsed: null,
  recentExpenses: [],
  categorySpending: [],
  dailySpending: [],
  monthlySpending: [],
  budgetComparison: [],
};
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.categories).mockResolvedValue([]);
  vi.mocked(api.dashboard).mockResolvedValue(snapshot);
});
afterEach(cleanup);

it("sets the selected month's overall budget from Overview, refreshes totals, and prefills editing", async () => {
  vi.mocked(api.saveBudget).mockImplementation(async () => {
    vi.mocked(api.dashboard).mockResolvedValue({
      ...snapshot,
      budgetCents: 250050,
      remainingCents: 240050,
      percentageUsed: 4,
    });
    return {} as never;
  });
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
  await screen.findByRole("button", { name: "Add your monthly budget" });
  fireEvent.change(screen.getByLabelText("Month"), {
    target: { value: "2027-02" },
  });
  fireEvent.click(
    await screen.findByRole("button", { name: "Add your monthly budget" }),
  );
  expect(
    screen.getByText(/Set your budget for February 2027/),
  ).toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Monthly budget (₹)"), {
    target: { value: "2500.50" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));
  await screen.findByRole("button", { name: "Edit monthly budget" });
  expect(api.saveBudget).toHaveBeenCalledWith("2027-02", 250050, undefined);
  expect(api.dashboard).toHaveBeenLastCalledWith("2027-02");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("₹2,400.50")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit monthly budget" }));
  expect(screen.getByLabelText("Monthly budget (₹)")).toHaveValue("2500.50");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(api.saveBudget).toHaveBeenCalledTimes(1);
});

it("rejects invalid amounts and keeps the form open with input preserved on API failure", async () => {
  vi.mocked(api.saveBudget).mockRejectedValue(
    new Error("Unable to save budget"),
  );
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Add your monthly budget" }),
  );
  const input = screen.getByLabelText("Monthly budget (₹)");
  fireEvent.change(input, { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "greater than zero",
  );
  expect(api.saveBudget).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "900" } });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to save budget",
    ),
  );
  expect(input).toHaveValue("900");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
