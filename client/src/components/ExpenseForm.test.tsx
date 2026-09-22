import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { ExpenseForm } from "./ExpenseForm";
import { api } from "../services/api";
vi.mock("../services/api", () => ({ api: { saveExpense: vi.fn() } }));
const categories = [
  { id: "food", name: "Food", color: "#27866e", isDefault: true },
];
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
});
function fill(amount: string) {
  fireEvent.change(screen.getByLabelText("Amount (₹)"), {
    target: { value: amount },
  });
  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "Lunch" },
  });
  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "food" },
  });
}
describe("expense entry", () => {
  it("sends exact integer paise and invokes saved callback", async () => {
    vi.mocked(api.saveExpense).mockResolvedValue({} as never);
    const saved = vi.fn();
    render(
      <ExpenseForm categories={categories} onClose={vi.fn()} onSaved={saved} />,
    );
    fill("12.29");
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(api.saveExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 1229,
        description: "Lunch",
        categoryId: "food",
        paymentMethod: "UPI",
      }),
      undefined,
    );
  });
  it("blocks invalid decimal precision before sending a request", async () => {
    render(
      <ExpenseForm
        categories={categories}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    fill("12.299");
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "two decimal places",
    );
    expect(api.saveExpense).not.toHaveBeenCalled();
  });
  it("shows API failures and preserves entered data", async () => {
    vi.mocked(api.saveExpense).mockRejectedValue(
      new Error("Category not found"),
    );
    render(
      <ExpenseForm
        categories={categories}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    fill("250");
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Category not found",
    );
    expect(screen.getByLabelText("Description")).toHaveValue("Lunch");
  });
});
