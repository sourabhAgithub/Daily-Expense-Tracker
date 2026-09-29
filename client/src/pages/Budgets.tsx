import { useState } from "react";
import { Plus, Pencil, Trash2, Wallet } from "lucide-react";
import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import type { Budget } from "../types";
import {
  currentMonth,
  money,
  monthFromBudgetTitle,
  monthLabel,
} from "../utils/format";
import { BudgetForm } from "../components/BudgetForm";
import {
  PageHeader,
  Loading,
  ErrorMessage,
  Success,
  Empty,
  Modal,
  Progress,
} from "../components/ui";
export function Budgets() {
  const [month, setMonth] = useState(currentMonth());
  const state = useLoad(() => api.budgets(month), month);
  const monthly = state.data?.filter((b) => b.period === "MONTHLY") || [];
  const customCycles = state.data?.filter((b) => b.period === "CUSTOM") || [];
  const plans = [...monthly, ...customCycles];
  const previous =
    state.data?.filter((b) => !["MONTHLY", "CUSTOM"].includes(b.period)) || [];
  const [editing, setEditing] = useState<Budget | "new" | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.deleteBudget(deleting.id);
      setDeleting(null);
      setSuccess("Budget removed.");
      state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to remove budget");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="A PLAN FOR YOUR PRIORITIES"
        title="Your spending plans"
        description="Set a calendar-month budget or choose custom monthly cycle dates that fit how you plan your spending."
        action={
          <div className="header-actions" data-tour="budget-page">
            <input
              aria-label="Budget month"
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
              }}
            />
            <button
              className="button primary"
              onClick={() => {
                setError("");
                setEditing(monthly[0] || "new");
              }}
            >
              <Plus size={18} />
              {monthly.length
                ? "Edit monthly budget"
                : "Add your monthly budget"}
            </button>
          </div>
        }
      />
      <Success message={success} />
      <ErrorMessage message={state.error} />
      <div className="section-kicker">
        {monthLabel(month)}
        <span>YOUR SPENDING PLAN</span>
      </div>
      {state.loading ? (
        <Loading />
      ) : plans.length ? (
        <div className="budget-grid">
          {plans.map((b) => (
            <section
              key={b.id}
              className={`panel budget-card ${!b.categoryId ? "overall-budget" : ""}`}
            >
              <div className="budget-title">
                <span
                  className="budget-icon"
                  style={{ color: b.category?.color || "#27866e" }}
                >
                  <Wallet size={23} />
                </span>
                <h2>{b.title}</h2>
                <div className="row-actions">
                  <button
                    className="icon-button"
                    aria-label={`Edit ${b.title}`}
                    onClick={() => {
                      setError("");
                      setEditing(b);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button danger-icon"
                    aria-label={`Delete ${b.title}`}
                    onClick={() => {
                      setError("");
                      setDeleting(b);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <p className="muted">
                {b.period === "CUSTOM"
                  ? "Custom monthly cycle · "
                  : "Calendar month · "}
                {b.periodStart} –{" "}
                {new Date(new Date(b.periodEnd).valueOf() - 86400000)
                  .toISOString()
                  .slice(0, 10)}
              </p>
              <div className="budget-amount">
                {money(b.spentCents)}
                <span>of {money(b.amountCents)}</span>
              </div>
              <Progress value={b.percentageUsed} />
              <div
                className={`budget-detail ${b.remainingCents < 0 ? "over-text" : ""}`}
              >
                <span>
                  {money(Math.abs(b.remainingCents))}{" "}
                  {b.remainingCents < 0 ? "over budget" : "remaining"}
                </span>
                <strong>{b.percentageUsed.toFixed(1)}% used</strong>
              </div>
            </section>
          ))}
        </div>
      ) : (
        !state.error && (
          <section className="panel">
            <Empty
              title="Give your money a direction"
              description="Add a monthly budget, then choose custom cycle dates if a calendar month does not fit your spending plan."
              action={
                <button
                  className="button primary"
                  onClick={() => setEditing("new")}
                >
                  Add your monthly budget
                </button>
              }
            />
          </section>
        )
      )}
      <p className="budget-footnote">
        Each plan counts expenses dated within its own range. Custom monthly
        cycles stay in your history so Analytics can compare the current cycle
        with the previous one.
      </p>
      {previous.length > 0 && (
        <details className="panel">
          <summary>Previous budgets ({previous.length})</summary>
          <p>
            These older category or non-monthly budgets are preserved for
            reference and excluded from your monthly budget calculations.
          </p>
          {previous.map((b) => (
            <p key={b.id}>
              {b.category?.name || b.period.toLowerCase()} · {b.periodStart} ·{" "}
              {money(b.amountCents)}{" "}
              <button
                className="button secondary"
                onClick={() => {
                  setError("");
                  setDeleting(b);
                }}
              >
                Remove previous budget
              </button>
            </p>
          ))}
        </details>
      )}
      {editing && (
        <BudgetForm
          month={month}
          budget={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(savedBudget) => {
            setEditing(null);
            setMonth(
              monthFromBudgetTitle(savedBudget.title) || savedBudget.month,
            );
            setSuccess("Budget saved. Your plan is ready.");
            state.reload();
          }}
        />
      )}
      {deleting && (
        <Modal
          busy={busy}
          title="Remove budget?"
          onClose={() => setDeleting(null)}
        >
          <p className="muted">
            Remove the{" "}
            {deleting.category?.name || deleting.period.toLowerCase()} budget
            for {monthLabel(month)}? Your expenses will stay in your history.
          </p>
          <ErrorMessage message={error} />
          <div className="form-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              className="button danger"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Removing…" : "Remove budget"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
