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
afterEach(cleanup);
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
  expect(
    screen.getByText(/Set your budget for August 2026/),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Monthly budget (₹)")).toHaveValue("250.00");
  fireEvent.change(screen.getByLabelText("Monthly budget (₹)"), {
    target: { value: "350.50" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save monthly budget" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(api.saveBudget).toHaveBeenCalledWith("2026-08", 35050, "budget-id");
});
