import { useState } from "react";
import type { FormEvent } from "react";
import type { Category, Expense, PaymentMethod } from "../types";
import { api } from "../services/api";
import { amountInput, parseAmount, today } from "../utils/format";
import { ErrorMessage, Modal } from "./ui";
export function ExpenseForm({
  categories,
  expense,
  onClose,
  onSaved,
}: {
  categories: Category[];
  expense?: Expense;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
  return (
    <Modal
      busy={busy}
      title={expense ? "Edit expense" : "Add an expense"}
      onClose={onClose}
    >
      <p className="muted">A small record. A clearer picture.</p>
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
              defaultValue={expense?.expenseDate.slice(0, 10) || today()}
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
          <button className="button primary" disabled={busy}>
            {busy ? "Saving…" : expense ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
