import { AnalyticsSummary } from "../components/AnalyticsSummary";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  ArrowRight,
  Wallet,
  CalendarDays,
  TrendingUp,
  ArrowDownLeft,
} from "lucide-react";
import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useAuth } from "../hooks/useAuth";
import {
  currentMonth,
  money,
  monthFromBudgetTitle,
  monthLabel,
  today,
  dateLabel,
} from "../utils/format";
import {
  PageHeader,
  Loading,
  ErrorMessage,
  Empty,
  Progress,
  Success,
} from "../components/ui";
import { TrendChart, CategoryChart, BudgetChart } from "../components/Charts";
import { ExpenseForm } from "../components/ExpenseForm";
import { ExpenseTable } from "../components/ExpenseTable";
import { BudgetForm } from "../components/BudgetForm";
import { CyclePicker } from "../components/CyclePicker";
import type { Budget } from "../types";

function budgetDisplayMonth(budget: Budget) {
  return (
    monthFromBudgetTitle(budget.title) ||
    budget.month ||
    budget.periodStart.slice(0, 7)
  );
}

export function DashboardPage({ analytics = false }: { analytics?: boolean }) {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const [cycleId, setCycleId] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [success, setSuccess] = useState("");
  const state = useLoad(
    () => api.dashboard(month, cycleId || undefined),
    `${month}:${cycleId}`,
  );
  const categories = useLoad(api.categories);
  const data = state.data;
  useEffect(() => {
    if (!data?.availableBudgets?.length || cycleId) return;
    const customCycles = data.availableBudgets.filter(
      (budget) => budget.period === "CUSTOM",
    );
    const activeCycle = customCycles.find(
      (budget) => budget.periodStart <= today() && budget.periodEnd > today(),
    );
    const matchingCycle = customCycles.find(
      (budget) => budgetDisplayMonth(budget) === month,
    );
    const selectedCycle = activeCycle || matchingCycle;
    if (selectedCycle) {
      setCycleId(selectedCycle.id);
      setMonth(budgetDisplayMonth(selectedCycle));
    }
  }, [cycleId, data, month]);
  return (
    <>
      <PageHeader
        eyebrow={analytics ? "THE BIGGER PICTURE" : "YOUR FINANCIAL SNAPSHOT"}
        title={
          analytics
            ? "Spending insights"
            : `Hello, ${user?.name.split(" ")[0] || "there"}.`
        }
        description={
          analytics
            ? "Understand your habits. Make your next move with confidence."
            : "Here’s where your money is going. Let’s make it count."
        }
        action={
          <div className="header-actions dashboard-header-actions">
            <label className="sr-only" htmlFor="dashboard-month">
              Month
            </label>
            <input
              id="dashboard-month"
              aria-label="Month"
              type="month"
              value={month}
              required
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
                setCycleId("");
              }}
            />
            {data?.availableBudgets?.some(
              (budget) => budget.period === "CUSTOM",
            ) && (
              <CyclePicker
                cycles={data.availableBudgets.filter(
                  (budget) => budget.period === "CUSTOM",
                )}
                value={cycleId}
                onChange={(selectedId) => {
                  setCycleId(selectedId);
                  const selectedBudget = data.availableBudgets?.find(
                    (budget) => budget.id === selectedId,
                  );
                  if (selectedBudget)
                    setMonth(budgetDisplayMonth(selectedBudget));
                }}
              />
            )}
            {!analytics && (
              <button
                className="button primary"
                data-tour="add-expense"
                onClick={() => setAdding(true)}
                disabled={!categories.data}
              >
                <Plus size={18} />
                Add expense
              </button>
            )}
          </div>
        }
      />
      <Success message={success} />
      <ErrorMessage message={state.error || categories.error} />
      {state.loading ? (
        <Loading />
      ) : (
        data && (
          <>
            <div className="section-kicker">
              {monthLabel(month)}
              <span>ALL AMOUNTS IN INR</span>
            </div>
            {analytics ? (
              <div data-tour="analytics-summary">
                <AnalyticsSummary
                  data={data}
                  month={month}
                  onBudget={() => setEditingBudget(true)}
                />
              </div>
            ) : (
              <div className="summary-grid">
                <Summary
                  label="Spent today"
                  value={money(data.todayCents)}
                  note="Across all categories"
                  icon={<ArrowDownLeft size={20} />}
                />
                <Summary
                  label={
                    data.spendingPeriod?.isCustom
                      ? "This monthly cycle"
                      : "This month"
                  }
                  value={money(data.monthCents)}
                  note={
                    data.spendingPeriod?.isCustom
                      ? `${dateLabel(data.spendingPeriod.start)} – ${dateLabel(data.spendingPeriod.end)}`
                      : monthLabel(month)
                  }
                  icon={<CalendarDays size={20} />}
                />
                <Summary
                  label={
                    data.spendingPeriod?.isCustom
                      ? "Monthly cycle budget"
                      : "Monthly budget"
                  }
                  value={
                    data.budgetCents === null
                      ? "Not set"
                      : money(data.budgetCents)
                  }
                  note={
                    data.budgetCents === null
                      ? "Add your monthly budget to track spending and what remains"
                      : "One monthly limit across all categories"
                  }
                  icon={<Wallet size={20} />}
                  tour="monthly-budget"
                  action={
                    !analytics && (
                      <button
                        className="button secondary"
                        onClick={() => setEditingBudget(true)}
                      >
                        {data.budgetCents === null
                          ? "Add your monthly budget"
                          : data.spendingPeriod?.isCustom
                            ? "Edit your monthly cycle"
                            : "Edit monthly budget"}
                      </button>
                    )
                  }
                />
                <Summary
                  label="Remaining budget"
                  value={
                    data.remainingCents === null
                      ? "—"
                      : money(data.remainingCents)
                  }
                  note={
                    data.percentageUsed === null
                      ? "Set a budget to get started"
                      : `${data.percentageUsed.toFixed(1)}% of budget used`
                  }
                  icon={<TrendingUp size={20} />}
                  accent
                  progress={data.percentageUsed}
                />
              </div>
            )}
            <div className="dashboard-charts">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>
                      {analytics ? "Daily spending" : "Spending over time"}
                    </h2>
                    <p>Your daily rhythm, at a glance</p>
                  </div>
                  <span className="badge">{monthLabel(month)}</span>
                </div>
                <TrendChart data={data} />
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Where it goes</h2>
                    <p>
                      {analytics
                        ? "Select a category to view its expenses"
                        : "Spending by category"}
                    </p>
                  </div>
                </div>
                <CategoryChart
                  data={data}
                  month={analytics ? month : undefined}
                />
              </section>
            </div>
            {
              <div className="two-column">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Monthly trends</h2>
                      <p>Your spending across the months</p>
                    </div>
                  </div>
                  <TrendChart data={data} monthly />
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Budget vs. actual</h2>
                      <p>How your plans compare to your spending</p>
                    </div>
                  </div>
                  <BudgetChart data={data} />
                </section>
              </div>
            }
            {!analytics && (
              <section className="panel recent-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recent expenses</h2>
                    <p>The little things that add up</p>
                  </div>
                  <Link className="text-link" to="/expenses">
                    View all
                    <ArrowRight size={16} />
                  </Link>
                </div>
                {data.recentExpenses.length ? (
                  <ExpenseTable items={data.recentExpenses} />
                ) : (
                  <Empty
                    title="A fresh start"
                    description="Log your first expense and start building better money habits."
                    action={
                      <button
                        className="button secondary"
                        onClick={() => setAdding(true)}
                        disabled={!categories.data}
                      >
                        Add your first expense
                      </button>
                    }
                  />
                )}
              </section>
            )}
          </>
        )
      )}
      {editingBudget && data && (
        <BudgetForm
          month={month}
          budget={
            data.activeBudget ||
            data.monthlyBudget ||
            (data.budgetCents === null
              ? undefined
              : { amountCents: data.budgetCents })
          }
          onClose={() => setEditingBudget(false)}
          onSaved={(savedBudget) => {
            setEditingBudget(false);
            setMonth(budgetDisplayMonth(savedBudget));
            setCycleId(savedBudget.period === "CUSTOM" ? savedBudget.id : "");
            setSuccess("Budget saved. Your overview is up to date.");
            state.reload();
          }}
        />
      )}
      {adding && categories.data && (
        <ExpenseForm
          categories={categories.data}
          budget={data?.activeBudget || data?.monthlyBudget}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            setSuccess("Expense added. Your overview is up to date.");
            state.reload();
          }}
        />
      )}
    </>
  );
}
function Summary({
  label,
  value,
  note,
  icon,
  accent = false,
  progress,
  action,
  tour,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  accent?: boolean;
  progress?: number | null;
  action?: React.ReactNode;
  tour?: string;
}) {
  return (
    <section
      className={`summary-card ${accent ? "accent" : ""}`}
      data-tour={tour}
    >
      <div className="summary-label">
        {label}
        <span>{icon}</span>
      </div>
      <strong>{value}</strong>
      {progress !== undefined && progress !== null && (
        <Progress value={progress} />
      )}
      <p>{note}</p>
      {action && <div className="summary-action">{action}</div>}
    </section>
  );
}
