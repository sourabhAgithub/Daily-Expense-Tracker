import { useState } from "react";
import type { FormEvent } from "react";
import type { Budget } from "../types";
import { api } from "../services/api";
import { amountInput, monthLabel, parseAmount } from "../utils/format";
import { ErrorMessage, Modal } from "./ui";

export function BudgetForm({
  month,
  budget,
  onClose,
  onSaved,
}: {
  month: string;
  budget?: Pick<Budget, "amountCents"> & Partial<Budget>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState(
    budget ? amountInput(budget.amountCents) : "",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api.saveBudget(
        month,
        parseAmount(String(form.get("amount"))),
        budget?.id,
      );
      onSaved();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save budget",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      busy={busy}
      title={budget ? "Edit monthly budget" : "Add your monthly budget"}
      onClose={onClose}
    >
      <p className="muted">
        Set your budget for {monthLabel(month)}.
        <br />
        Track your spending and see how much you have left.
      </p>
      <ErrorMessage message={error} />
      <form onSubmit={submit}>
        <label>
          Monthly budget (₹)
          <input
            autoFocus
            name="amount"
            inputMode="decimal"
            required
            placeholder="0.00"
            disabled={busy}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <div className="form-actions">
          <button
            className="button secondary"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? "Saving…" : "Save monthly budget"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
