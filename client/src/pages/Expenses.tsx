import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Plus, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import type { Expense } from "../types";
import { money } from "../utils/format";
import {
  PageHeader,
  Loading,
  ErrorMessage,
  Success,
  Empty,
  Modal,
} from "../components/ui";
import { ExpenseForm } from "../components/ExpenseForm";
import { ExpenseTable } from "../components/ExpenseTable";
import { CyclePicker } from "../components/CyclePicker";
export function Expenses() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const cycles = useLoad(api.budgetHistory);
  const selectedCycle =
    params.get("cycle") === "all"
      ? undefined
      : cycles.data?.find((cycle) => cycle.id === params.get("cycle")) ||
        (!params.has("from") && !params.has("to")
          ? cycles.data?.[0]
          : undefined);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = params.get("search") || "";
  const category = params.get("categoryId") || "";
  const from = params.get("from") || selectedCycle?.periodStart || "";
  const to =
    params.get("to") ||
    (selectedCycle
      ? new Date(
          new Date(`${selectedCycle.periodEnd}T00:00:00Z`).valueOf() - 86400000,
        )
          .toISOString()
          .slice(0, 10)
      : "");
  const sort = params.get("sort") || "date_desc";
  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key === "from" || key === "to") {
      next.set("cycle", "all");
      if (from) next.set("from", from);
      if (to) next.set("to", to);
    }
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }
  const setPage = (value: number) => setParam("page", String(value));
  const setSearch = (value: string) => setParam("search", value);
  const setCategory = (value: string) => setParam("categoryId", value);
  const setFrom = (value: string) => setParam("from", value);
  const setTo = (value: string) => setParam("to", value);
  const setSort = (value: string) => setParam("sort", value);
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const query = new URLSearchParams({
    page: String(page),
    limit: "10",
    sort,
    ...(search ? { search } : {}),
    ...(category ? { categoryId: category } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  });
  const state = useLoad(
    () =>
      cycles.loading || cycles.error
        ? Promise.resolve({ items: [], total: 0, page: 1, limit: 10 })
        : api.expenses(query),
    `${cycles.loading}:${cycles.error}:${query.toString()}`,
  );
  const categories = useLoad(api.categories);
  function filter(setter: (v: string) => void, value: string) {
    setter(value);
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteExpense(deleting.id);
      setDeleting(null);
      setSuccess("Expense deleted.");
      if (state.data?.items.length === 1 && page > 1) setPage(page - 1);
      else state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete expense");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="EVERYDAY, ACCOUNTED FOR"
        title="Your expenses"
        description="Every coffee, commute, and little indulgence. All in one place."
        action={
          <button
            className="button primary"
            disabled={!categories.data}
            onClick={() => setEditing("new")}
          >
            <Plus size={18} />
            Add expense
          </button>
        }
      />
      <Success message={success} />
      <ErrorMessage
        message={
          cycles.error ||
          state.error ||
          categories.error ||
          (!deleting ? error : "")
        }
      />
      <section className="panel" data-tour="expense-history">
        <div className={`expense-filters ${filtersOpen ? "filters-open" : ""}`}>
          {!!cycles.data?.length && (
            <div className="expense-cycle-filter">
              <span>Monthly cycle</span>
              <CyclePicker
                cycles={cycles.data}
                value={selectedCycle?.id || ""}
                onChange={(id) => {
                  const next = new URLSearchParams(params);
                  next.set("cycle", id);
                  next.delete("from");
                  next.delete("to");
                  next.delete("page");
                  setParams(next, { replace: true });
                }}
              />
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set("cycle", "all");
                  next.delete("from");
                  next.delete("to");
                  next.delete("page");
                  setParams(next, { replace: true });
                }}
              >
                All expenses
              </button>
            </div>
          )}
          <div className="expense-toolbar">
            <div className="search-input">
              <Search size={18} />
              <input
                aria-label="Search expenses"
                placeholder="Search expenses…"
                value={search}
                onChange={(e) => filter(setSearch, e.target.value)}
              />
            </div>
            <button
              type="button"
              className="button secondary mobile-expense-filters-toggle"
              aria-expanded={filtersOpen}
              aria-controls="expense-category-filter expense-sort-filter expense-date-filters"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              {filtersOpen ? "Hide filters" : "Filters"}
              {!filtersOpen &&
              (category ||
                params.has("from") ||
                params.has("to") ||
                sort !== "date_desc")
                ? " •"
                : ""}
            </button>
            <select
              id="expense-category-filter"
              aria-label="Filter by category"
              value={category}
              onChange={(e) => filter(setCategory, e.target.value)}
            >
              <option value="">All categories</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              id="expense-sort-filter"
              aria-label="Sort expenses"
              value={sort}
              onChange={(e) => filter(setSort, e.target.value)}
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="amount_desc">Highest amount</option>
              <option value="amount_asc">Lowest amount</option>
            </select>
          </div>
          <div className="date-filters" id="expense-date-filters">
            <label>
              From
              <input
                aria-label="From date"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => filter(setFrom, e.target.value)}
              />
            </label>
            <label>
              To
              <input
                aria-label="To date"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => filter(setTo, e.target.value)}
              />
            </label>
            {(search || category || from || to) && (
              <button
                className="text-link"
                onClick={() => {
                  setParams(sort === "date_desc" ? {} : { sort }, {
                    replace: true,
                  });
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
        {state.loading || cycles.loading ? (
          <Loading />
        ) : state.data?.items.length ? (
          <>
            <ExpenseTable
              items={state.data.items}
              onEdit={setEditing}
              onDelete={(e) => {
                setError("");
                setDeleting(e);
              }}
            />
            <div className="pagination">
              <span>
                {(page - 1) * 10 + 1}–{Math.min(page * 10, state.data.total)} of{" "}
                {state.data.total} expenses
              </span>
              <div>
                <button
                  className="button secondary"
                  aria-label="Previous page"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <span>Page {page}</span>
                <button
                  className="button secondary"
                  aria-label="Next page"
                  disabled={page * 10 >= state.data.total}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          !state.error && (
            <Empty
              title={
                search || category || from || to
                  ? "No matching expenses"
                  : "Your expense story starts here"
              }
              description={
                search || category || from || to
                  ? "Try another search or a wider date range."
                  : "Add your first expense to start making sense of your spending."
              }
            />
          )
        )}
      </section>
      {editing && categories.data && (
        <ExpenseForm
          categories={categories.data}
          budget={selectedCycle}
          expense={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setSuccess(
              editing === "new" ? "Expense added." : "Expense updated.",
            );
            setEditing(null);
            state.reload();
          }}
        />
      )}
      {deleting && (
        <Modal
          busy={busy}
          title="Delete this expense?"
          onClose={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <p className="muted">
            Remove <strong>{deleting.description}</strong> (
            {money(deleting.amountCents)})? This action cannot be undone.
          </p>
          <ErrorMessage message={error} />
          <div className="form-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Keep expense
            </button>
            <button
              className="button danger"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Deleting…" : "Delete expense"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
