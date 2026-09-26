import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import type { Dashboard } from "../types";
import { money } from "../utils/format";
import { Empty } from "./ui";
const axis = { fontSize: 11, fill: "var(--muted)" };
export function TrendChart({
  data,
  monthly = false,
}: {
  data: Dashboard;
  monthly?: boolean;
}) {
  const rows = monthly ? data.monthlySpending : data.dailySpending;
  if (!rows.some((r) => r.amountCents > 0))
    return (
      <Empty
        title="Your story starts here"
        description="Add an expense to see your spending take shape."
      />
    );
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={rows}
          margin={{ top: 15, right: 15, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient
              id={monthly ? "monthlyFill" : "dailyFill"}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="var(--chart-accent)"
                stopOpacity={0.22}
              />
              <stop
                offset="95%"
                stopColor="var(--chart-accent)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 5"
            vertical={false}
            stroke="var(--line)"
          />
          <XAxis
            dataKey={monthly ? "month" : "date"}
            tick={axis}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            tickFormatter={(v) =>
              monthly ? String(v).slice(2) : String(v).slice(8)
            }
          />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={60}
            tickFormatter={(v) => `₹${Number(v) / 100}`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
            labelStyle={{ color: "var(--text)" }}
            itemStyle={{ color: "var(--text)" }}
            cursor={{ stroke: "var(--muted)", fill: "var(--soft)" }}
            formatter={(v) => [money(Number(v)), "Spending"]}
          />
          <Area
            type="monotone"
            dataKey="amountCents"
            stroke="var(--chart-accent)"
            strokeWidth={2.5}
            fill={`url(#${monthly ? "monthlyFill" : "dailyFill"})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function CategoryChart({
  data,
  month,
}: {
  data: Dashboard;
  month?: string;
}) {
  if (!data.categorySpending.length)
    return (
      <Empty
        title="No spending yet"
        description="Your category breakdown will appear here."
      />
    );
  return (
    <div className="category-chart">
      <div className="donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.categorySpending}
              dataKey="amountCents"
              nameKey="name"
              innerRadius={60}
              outerRadius={86}
              paddingAngle={4}
              stroke="none"
            >
              {data.categorySpending.map((c) => (
                <Cell key={c.categoryId} fill={c.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--border)",
                color: "var(--text)",
              }}
              labelStyle={{ color: "var(--text)" }}
              itemStyle={{ color: "var(--text)" }}
              cursor={{ stroke: "var(--muted)", fill: "var(--soft)" }}
              formatter={(v) => money(Number(v))}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        {data.categorySpending.map((c) => {
          const content = (
            <>
              <span className="category-dot" style={{ background: c.color }} />
              <span>{c.name}</span>
              <strong>{money(c.amountCents)}</strong>
            </>
          );
          const end = month ? new Date(`${month}-01T00:00:00Z`) : null;
          if (end) {
            end.setUTCMonth(end.getUTCMonth() + 1);
            end.setUTCDate(0);
          }
          return month && end ? (
            <Link
              className="category-drilldown"
              key={c.categoryId}
              aria-label={`View ${c.name} expenses for ${month}`}
              to={`/expenses?${new URLSearchParams({ categoryId: c.categoryId, from: `${month}-01`, to: end.toISOString().slice(0, 10) })}`}
            >
              {content}
            </Link>
          ) : (
            <div key={c.categoryId}>{content}</div>
          );
        })}
      </div>
    </div>
  );
}
export function BudgetChart({ data }: { data: Dashboard }) {
  if (!data.budgetComparison.length)
    return (
      <Empty
        title="Give your money a plan"
        description="Set a monthly budget to compare your spending."
      />
    );
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data.budgetComparison}
          margin={{ left: 0, right: 10, top: 15, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 5"
            vertical={false}
            stroke="var(--line)"
          />
          <XAxis dataKey="name" tick={axis} axisLine={false} tickLine={false} />
          <YAxis
            tick={axis}
            width={65}
            tickFormatter={(v) => `₹${Number(v) / 100}`}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text)",
            }}
            labelStyle={{ color: "var(--text)" }}
            itemStyle={{ color: "var(--text)" }}
            cursor={{ stroke: "var(--muted)", fill: "var(--soft)" }}
            formatter={(v) => money(Number(v))}
          />
          <Legend />
          <Bar
            dataKey="budgetCents"
            name="Budget"
            fill="var(--chart-budget)"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="spentCents"
            name="Actual"
            fill="var(--chart-accent)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
