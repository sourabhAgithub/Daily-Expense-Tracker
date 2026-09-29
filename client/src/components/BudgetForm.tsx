import { useState } from "react";
import type { FormEvent } from "react";
import type { Budget } from "../types";
import { api } from "../services/api";
import {
  amountInput,
  dateLabel,
  monthFromBudgetTitle,
  monthLabel,
  parseAmount,
  today,
} from "../utils/format";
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
  onSaved: (budget: Budget) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [creatingAnother, setCreatingAnother] = useState(false);
  const [amount, setAmount] = useState(
    budget ? amountInput(budget.amountCents) : "",
  );
  const [title, setTitle] = useState(budget?.title || monthLabel(month));
  const [usesCustomCycle, setUsesCustomCycle] = useState(
    budget?.period === "CUSTOM",
  );
  const [startDate, setStartDate] = useState(
    budget?.periodStart || `${month}-01`,
  );
  const [endDate, setEndDate] = useState(() => {
    if (budget?.periodEnd) {
      const end = new Date(`${budget.periodEnd}T00:00:00Z`);
      end.setUTCDate(end.getUTCDate() - 1);
      return end.toISOString().slice(0, 10);
    }
    const end = new Date(`${month}-01T00:00:00Z`);
    end.setUTCMonth(end.getUTCMonth() + 1);
    end.setUTCDate(end.getUTCDate() - 1);
    return end.toISOString().slice(0, 10);
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const saved = await api.saveBudget({
        month: monthFromBudgetTitle(title) || month,
        amountCents: parseAmount(String(form.get("amount"))),
        id: creatingAnother ? undefined : budget?.id,
        title: String(form.get("title")).trim(),
        period: usesCustomCycle ? "CUSTOM" : "MONTHLY",
        ...(usesCustomCycle ? { startDate, endDate } : {}),
      });
      onSaved(saved);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save budget",
      );
    } finally {
      setBusy(false);
    }
  }
  function addAnotherCycle() {
    const nextStart = today();
    const nextEnd = new Date(`${nextStart}T00:00:00Z`);
    nextEnd.setUTCDate(nextEnd.getUTCDate() + 30);
    const nextEndValue = nextEnd.toISOString().slice(0, 10);
    setCreatingAnother(true);
    setUsesCustomCycle(true);
    setStartDate(nextStart);
    setEndDate(nextEndValue);
    setTitle(monthLabel(nextEndValue.slice(0, 7)));
    setAmount("");
    setError("");
  }
  return (
    <Modal
      busy={busy}
      title={
        creatingAnother
          ? "Add another monthly cycle"
          : budget
            ? "Edit your monthly cycle"
            : "Add your monthly budget"
      }
      onClose={onClose}
    >
      <p className="muted">
        {creatingAnother
          ? "Choose your monthly cycle dates."
          : `Set a budget for ${monthLabel(month)}, or choose your own monthly cycle dates.`}{" "}
        Expenses within the selected cycle count toward this budget.
      </p>
      <ErrorMessage message={error} />
      <form onSubmit={submit}>
        <label>
          Budget name
          <input
            name="title"
            required
            maxLength={80}
            disabled={busy}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="cycle-option">
          <input
            type="checkbox"
            aria-label="Use custom monthly cycle dates"
            checked={usesCustomCycle}
            disabled={busy}
            onChange={(event) => setUsesCustomCycle(event.target.checked)}
          />
          <span>
            <strong>Use custom monthly cycle dates</strong>
            <small>
              Set the cycle however you like, such as from one payday to the day
              before your next payday.
            </small>
          </span>
        </label>
        {usesCustomCycle && (
          <>
            <p className="field-help">
              Your monthly cycle will run from {dateLabel(startDate)} to{" "}
              {dateLabel(endDate)}.
            </p>
            <div className="cycle-date-fields">
              <label>
                From
                <input
                  aria-label="Monthly cycle start date"
                  type="date"
                  required
                  disabled={busy}
                  value={startDate}
                  max={endDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </label>
              <label>
                To
                <input
                  aria-label="Monthly cycle end date"
                  type="date"
                  required
                  disabled={busy}
                  value={endDate}
                  min={startDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </label>
            </div>
          </>
        )}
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
        <div className="form-actions budget-form-actions">
          {budget?.period === "CUSTOM" && !creatingAnother && (
            <button
              className="button secondary add-cycle-action"
              type="button"
              onClick={addAnotherCycle}
              disabled={busy}
            >
              Add New Cycle
            </button>
          )}
          <div className="budget-save-actions">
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
        </div>
      </form>
    </Modal>
  );
}
