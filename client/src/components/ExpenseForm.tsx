import { useState } from "react";
import type { FormEvent } from "react";
import type { Budget, Category, Expense, PaymentMethod } from "../types";
import { api } from "../services/api";
import {
  amountInput,
  dateLabel,
  monthLabel,
  parseAmount,
  today,
} from "../utils/format";
import { ErrorMessage, Loading, Modal } from "./ui";
import { useLoad } from "../hooks/useLoad";
import { BudgetForm } from "./BudgetForm";
export function ExpenseForm({
  categories,
  expense,
  budget,
  onClose,
  onSaved,
}: {
  categories: Category[];
  expense?: Expense;
  budget?: Budget | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => {
    if (expense) return expense.expenseDate.slice(0, 10);
    const date = today();
    return budget && (date < budget.periodStart || date >= budget.periodEnd)
      ? budget.periodStart
      : date;
  });
  const [settingBudget, setSettingBudget] = useState(false);
  const budgetState = useLoad(
    () => api.budgets(expenseDate.slice(0, 7)),
    expenseDate.slice(0, 7),
  );
  const matches =
    budgetState.data?.filter(
      (item) =>
        !item.categoryId &&
        ["CUSTOM", "MONTHLY"].includes(item.period) &&
        item.periodStart <= expenseDate &&
        item.periodEnd > expenseDate,
    ) || [];
  const matchingBudget =
    matches.find((item) => item.period === "CUSTOM") || matches[0];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      budgetState.loading ||
      budgetState.error ||
      (!expense && !matchingBudget)
    )
      return;
    const form = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      await api.saveExpense(
        {
          amountCents: parseAmount(String(form.get("amount"))),
          categoryId: String(form.get("categoryId")),
          description: String(form.get("description")).trim(),
          expenseDate: String(form.get("expenseDate")),
          paymentMethod: String(form.get("paymentMethod")) as PaymentMethod,
          notes: String(form.get("notes")).trim(),
        },
        expense?.id,
      );
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save expense.");
    } finally {
      setBusy(false);
    }
  }
  if (settingBudget)
    return (
      <BudgetForm
        month={expenseDate.slice(0, 7)}
        onClose={() => setSettingBudget(false)}
        onSaved={() => {
          setSettingBudget(false);
          budgetState.reload();
        }}
      />
    );
  return (
    <Modal
      busy={busy}
      title={expense ? "Edit expense" : "Add an expense"}
      onClose={onClose}
    >
      {budgetState.loading ? (
        <Loading />
      ) : matchingBudget ? (
        <p className="muted">
          Budget cycle:{" "}
          <strong>
            {/^\d{4}-(0[1-9]|1[0-2])$/.test(matchingBudget.title)
              ? monthLabel(matchingBudget.title)
              : matchingBudget.title || monthLabel(matchingBudget.month)}
          </strong>{" "}
          ({dateLabel(matchingBudget.periodStart)} –{" "}
          {dateLabel(
            new Date(
              new Date(`${matchingBudget.periodEnd}T00:00:00Z`).valueOf() -
                86400000,
            )
              .toISOString()
              .slice(0, 10),
          )}
          )
        </p>
      ) : (
        !budgetState.error && (
          <div className="message">
            <p>
              {expense
                ? "No budget cycle covers this expense date."
                : "Add a monthly budget for this date before adding expenses."}
            </p>
            <button
              type="button"
              className="button secondary"
              onClick={() => setSettingBudget(true)}
            >
              Add monthly budget
            </button>
          </div>
        )
      )}
      <ErrorMessage message={budgetState.error} />
      {budgetState.error && (
        <button
          type="button"
          className="button secondary"
          onClick={budgetState.reload}
        >
          Try again
        </button>
      )}
      <ErrorMessage message={error} />
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            Amount (₹)
            <input
              autoFocus
              name="amount"
              inputMode="decimal"
              placeholder="0.00"
              required
              defaultValue={expense ? amountInput(expense.amountCents) : ""}
            />
          </label>
          <label>
            Date
            <input
              type="date"
              min="1900-01-01"
              name="expenseDate"
              required
              value={expenseDate}
              onChange={(event) => {
                if (event.target.value) setExpenseDate(event.target.value);
              }}
            />
          </label>
        </div>
        <label>
          Description
          <input
            name="description"
            placeholder="What was it for?"
            minLength={1}
            maxLength={200}
            required
            defaultValue={expense?.description}
          />
        </label>
        <div className="form-grid">
          <label>
            Category
            <select
              name="categoryId"
              aria-label="Category"
              defaultValue={expense?.categoryId || ""}
              required
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Payment method
            <select
              name="paymentMethod"
              aria-label="Payment method"
              defaultValue={expense?.paymentMethod || "UPI"}
            >
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank transfer</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
        </div>
        <label>
          Notes <span className="optional">(optional)</span>
          <textarea
            name="notes"
            maxLength={2000}
            placeholder="Anything else to remember"
            defaultValue={expense?.notes || ""}
          />
        </label>
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            className="button primary"
            disabled={
              busy ||
              budgetState.loading ||
              !!budgetState.error ||
              (!expense && !matchingBudget)
            }
          >
            {busy ? "Saving…" : expense ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
