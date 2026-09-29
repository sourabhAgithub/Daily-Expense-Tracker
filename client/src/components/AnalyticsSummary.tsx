import type { Dashboard } from "../types";
import { dateLabel, money, monthLabel } from "../utils/format";
import { Progress } from "./ui";
export function AnalyticsSummary({
  data,
  month,
  onBudget,
}: {
  data: Dashboard;
  month: string;
  onBudget: () => void;
}) {
  const comparison = data.monthComparison;
  const remaining = data.remainingCents ?? 0;
  return (
    <div className="two-column analytics-summary">
      <section className="panel" aria-label="Month comparison">
        <div className="panel-heading">
          <div>
            <h2>Compared with last month</h2>
            <p>
              {comparison?.partial
                ? "Matching days in each month"
                : "Full calendar months"}
            </p>
          </div>
        </div>
        {comparison ? (
          <>
            <p className="insight-value">
              {comparison.differenceCents === 0
                ? "No change in spending"
                : `${money(Math.abs(comparison.differenceCents))} ${comparison.differenceCents > 0 ? "more" : "less"} spent`}
            </p>
            <p className="muted">
              {comparison.percentageChange === null
                ? "No spending in the previous period to calculate a percentage."
                : `${Math.abs(comparison.percentageChange).toFixed(1)}% ${comparison.differenceCents < 0 ? "lower" : comparison.differenceCents > 0 ? "higher" : "change"} than the previous period.`}
            </p>
            <dl className="analytics-totals">
              <div>
                <dt>{comparison.currentLabel || monthLabel(month)}</dt>
                <dd>{money(comparison.currentCents)}</dd>
              </div>
              <div>
                <dt>
                  {comparison.previousLabel ||
                    monthLabel(comparison.previousMonth)}
                </dt>
                <dd>{money(comparison.previousCents)}</dd>
              </div>
            </dl>
            <p className="field-help">
              {dateLabel(comparison.currentFrom)} –{" "}
              {dateLabel(comparison.currentTo)} compared with{" "}
              {dateLabel(comparison.previousFrom)} –{" "}
              {dateLabel(comparison.previousTo)}.
            </p>
          </>
        ) : (
          <p className="muted">
            A comparison will be available when this month begins.
          </p>
        )}
      </section>
      <section className="panel" aria-label="Monthly budget progress">
        <div className="panel-heading">
          <div>
            <h2>
              {data.spendingPeriod?.isCustom
                ? "Monthly cycle progress"
                : "Monthly budget progress"}
            </h2>
            <p>
              {data.spendingPeriod?.isCustom
                ? `${dateLabel(data.spendingPeriod.start)} – ${dateLabel(data.spendingPeriod.end)}`
                : `${monthLabel(month)} · All categories`}
            </p>
          </div>
        </div>
        {data.budgetCents === null ? (
          <p className="muted">
            Add your monthly budget to see how much you have left.
          </p>
        ) : (
          <>
            <p className={`insight-value ${remaining < 0 ? "over-text" : ""}`}>
              {money(Math.abs(remaining))}{" "}
              {remaining < 0 ? "over budget" : "remaining"}
            </p>
            <Progress value={data.percentageUsed ?? 0} />
            <p>{`${(data.percentageUsed ?? 0).toFixed(1)}% of your ${data.spendingPeriod?.isCustom ? "monthly cycle budget" : "monthly budget"} used`}</p>
            <dl className="analytics-totals">
              <div>
                <dt>
                  {data.spendingPeriod?.isCustom
                    ? "Spent this cycle"
                    : "Spent this month"}
                </dt>
                <dd>{money(data.monthCents)}</dd>
              </div>
              <div>
                <dt>
                  {data.spendingPeriod?.isCustom
                    ? "Monthly cycle budget"
                    : "Monthly budget"}
                </dt>
                <dd>{money(data.budgetCents)}</dd>
              </div>
            </dl>
          </>
        )}
        <button className="button secondary" onClick={onBudget}>
          {data.budgetCents === null
            ? "Add your monthly budget"
            : data.spendingPeriod?.isCustom
              ? "Edit your monthly cycle"
              : "Edit monthly budget"}
        </button>
      </section>
    </div>
  );
}
