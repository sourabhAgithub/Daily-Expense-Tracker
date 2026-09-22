import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, Trash2, Wallet } from "lucide-react";
import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import type { Budget } from "../types";
import {
  amountInput,
  currentMonth,
  money,
  parseAmount,
  monthLabel,
} from "../utils/format";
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
  const categories = useLoad(api.categories);
  const [editing, setEditing] = useState<Budget | "new" | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api.saveBudget(
        month,
        editing && editing !== "new"
          ? editing.categoryId
          : String(form.get("categoryId")) || null,
        parseAmount(String(form.get("amount"))),
      );
      setEditing(null);
      setSuccess("Budget saved. Your plan is ready.");
      state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save budget");
    } finally {
      setBusy(false);
    }
  }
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
        title="Make room for more"
        description="Set thoughtful limits. Keep the things that matter in reach."
        action={
          <div className="header-actions">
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
              disabled={!categories.data}
              onClick={() => {
                setError("");
                setEditing("new");
              }}
            >
              <Plus size={18} />
              Set a budget
            </button>
          </div>
        }
      />
      <Success message={success} />
      <ErrorMessage message={state.error || categories.error} />
      <div className="section-kicker">
        {monthLabel(month)}
        <span>YOUR SPENDING PLAN</span>
      </div>
      {state.loading ? (
        <Loading />
      ) : state.data?.length ? (
        <div className="budget-grid">
          {state.data.map((b) => (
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
                <h2>{b.category?.name || "Overall monthly budget"}</h2>
                <div className="row-actions">
                  <button
                    className="icon-button"
                    aria-label={`Edit ${b.category?.name || "overall"} budget`}
                    onClick={() => {
                      setError("");
                      setEditing(b);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button danger-icon"
                    aria-label={`Delete ${b.category?.name || "overall"} budget`}
                    onClick={() => {
                      setError("");
                      setDeleting(b);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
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
              description="Create an overall monthly budget, then add category budgets for more focus."
              action={
                <button
                  className="button primary"
                  onClick={() => setEditing("new")}
                  disabled={!categories.data}
                >
                  Set your first budget
                </button>
              }
            />
          </section>
        )
      )}
      <p className="budget-footnote">
        Overall and category budgets are separate limits, not added together.
        Actual spending updates automatically as you record expenses.
      </p>
      {editing && (
        <Modal
          busy={busy}
          title={editing === "new" ? "Set a monthly budget" : "Edit budget"}
          onClose={() => setEditing(null)}
        >
          <p className="muted">
            Plan for {monthLabel(month)}. Saving an existing category updates
            its budget.
          </p>
          <ErrorMessage message={error} />
          <form onSubmit={submit}>
            <label>
              Budget for
              <select
                name="categoryId"
                disabled={editing !== "new"}
                defaultValue={editing === "new" ? "" : editing.categoryId || ""}
              >
                <option value="">Overall monthly spending</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Monthly limit (₹)
              <input
                autoFocus
                name="amount"
                inputMode="decimal"
                required
                placeholder="0.00"
                defaultValue={
                  editing === "new" ? "" : amountInput(editing.amountCents)
                }
              />
            </label>
            <div className="form-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setEditing(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button className="button primary" disabled={busy}>
                {busy ? "Saving…" : "Save budget"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal
          busy={busy}
          title="Remove budget?"
          onClose={() => setDeleting(null)}
        >
          <p className="muted">
            Remove the {deleting.category?.name || "overall monthly"} budget for{" "}
            {monthLabel(month)}? Your expenses will stay in your history.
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
