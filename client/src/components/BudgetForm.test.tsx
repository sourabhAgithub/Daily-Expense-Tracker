import { afterEach, beforeAll, beforeEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { BudgetForm } from "./BudgetForm";
import { api } from "../services/api";
vi.mock("../services/api", () => ({ api: { saveBudget: vi.fn() } }));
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
  vi.mocked(api.saveBudget).mockResolvedValue({} as never);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it("edits one monthly budget without a period or category dropdown", async () => {
  const saved = vi.fn();
  render(
    <BudgetForm
      month="2026-08"
      budget={{ id: "budget-id", amountCents: 25000 }}
      onClose={vi.fn()}
      onSaved={saved}
    />,
  );
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  expect(screen.getByText(/Set a budget for August 2026/)).toBeInTheDocument();
  expect(
    screen.getByLabelText("Use custom monthly cycle dates"),
  ).not.toBeChecked();
  expect(screen.getByLabelText("Monthly budget (₹)")).toHaveValue("250.00");
  fireEvent.change(screen.getByLabelText("Monthly budget (₹)"), {
    target: { value: "350.50" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(api.saveBudget).toHaveBeenCalledWith({
    month: "2026-08",
    title: "August 2026",
    amountCents: 35050,
    id: "budget-id",
    period: "MONTHLY",
  });
});

it("saves an optional custom monthly cycle from the same form", async () => {
  const saved = vi.fn();
  render(<BudgetForm month="2026-09" onClose={vi.fn()} onSaved={saved} />);

  fireEvent.click(screen.getByLabelText("Use custom monthly cycle dates"));
  fireEvent.change(screen.getByLabelText("Budget name"), {
    target: { value: "September plan" },
  });
  fireEvent.change(screen.getByLabelText("Monthly cycle start date"), {
    target: { value: "2026-09-25" },
  });
  fireEvent.change(screen.getByLabelText("Monthly cycle end date"), {
    target: { value: "2026-10-24" },
  });
  fireEvent.change(screen.getByLabelText("Monthly budget (₹)"), {
    target: { value: "50000" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));

  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(api.saveBudget).toHaveBeenCalledWith({
    month: "2026-09",
    amountCents: 5000000,
    id: undefined,
    title: "September plan",
    period: "CUSTOM",
    startDate: "2026-09-25",
    endDate: "2026-10-24",
  });
});

it("creates a separate cycle starting today and ending 30 days later", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 8, 29, 12));
  const saved = vi.fn();
  render(
    <BudgetForm
      month="2026-09"
      budget={{
        id: "september-cycle",
        title: "September 2026",
        amountCents: 4500000,
        period: "CUSTOM",
        periodStart: "2026-08-29",
        periodEnd: "2026-09-25",
      }}
      onClose={vi.fn()}
      onSaved={saved}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Add New Cycle" }));
  expect(
    screen.getByRole("dialog", { name: "Add another monthly cycle" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Budget name")).toHaveValue("October 2026");
  expect(screen.getByLabelText("Monthly cycle start date")).toHaveValue(
    "2026-09-29",
  );
  expect(screen.getByLabelText("Monthly cycle end date")).toHaveValue(
    "2026-10-29",
  );
  fireEvent.change(screen.getByLabelText("Monthly budget (₹)"), {
    target: { value: "50000" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));

  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(api.saveBudget).toHaveBeenCalledWith({
    month: "2026-10",
    amountCents: 5000000,
    id: undefined,
    title: "October 2026",
    period: "CUSTOM",
    startDate: "2026-09-29",
    endDate: "2026-10-29",
  });
});
