import { Router } from "express";
import { z } from "zod";
import { db } from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { monthRange, budgetsFor, publicExpense } from "../services/data.js";
import { monthString, dateString } from "../validation/index.js";
export const dashboard = Router();
dashboard.use(authenticate);
dashboard.get("/", async (req, res) => {
  const now = new Date().toISOString().slice(0, 10);
  const { month, today } = z
    .object({
      month: monthString.default(now.slice(0, 7)),
      today: dateString.default(now),
    })
    .parse(req.query);
  const userId = req.userId;
  const range = monthRange(month);
  const yearStart = new Date(range.gte);
  yearStart.setUTCMonth(yearStart.getUTCMonth() - 11);
  const [
    todaySum,
    monthSum,
    groups,
    categories,
    daily,
    monthly,
    recent,
    budgets,
  ] = await Promise.all([
    db.expense.aggregate({
      where: { userId, expenseDate: new Date(today) },
      _sum: { amountCents: true },
    }),
    db.expense.aggregate({
      where: { userId, expenseDate: range },
      _sum: { amountCents: true },
    }),
    db.expense.groupBy({
      by: ["categoryId"],
      where: { userId, expenseDate: range },
      _sum: { amountCents: true },
    }),
    db.category.findMany({ where: { userId } }),
    db.expense.groupBy({
      by: ["expenseDate"],
      where: { userId, expenseDate: range },
      _sum: { amountCents: true },
      orderBy: { expenseDate: "asc" },
    }),
    db.$queryRaw<
      { month: string; amount: bigint }[]
    >`SELECT to_char("expenseDate", 'YYYY-MM') AS month, SUM("amountCents") AS amount FROM "Expense" WHERE "userId"=${userId}::uuid AND "expenseDate">=${yearStart} AND "expenseDate"<${range.lt} GROUP BY 1 ORDER BY 1`,
    db.expense.findMany({
      where: { userId, expenseDate: range },
      include: { category: true },
      orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
    budgetsFor(userId, month),
  ]);
  const overall = budgets.find((b) => b.categoryId === null);
  const dailySpending = [];
  for (
    const d = new Date(range.gte);
    d < range.lt;
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const date = d.toISOString().slice(0, 10);
    dailySpending.push({
      date,
      amountCents:
        daily.find((g) => g.expenseDate.toISOString().slice(0, 10) === date)
          ?._sum.amountCents || 0,
    });
  }
  const monthlySpending = [];
  for (
    const d = new Date(yearStart);
    d < range.lt;
    d.setUTCMonth(d.getUTCMonth() + 1)
  ) {
    const m = d.toISOString().slice(0, 7);
    monthlySpending.push({
      month: m,
      amountCents: Number(monthly.find((g) => g.month === m)?.amount || 0),
    });
  }
  res.json({
    data: {
      todayCents: todaySum._sum.amountCents || 0,
      monthCents: monthSum._sum.amountCents || 0,
      budgetCents: overall?.amountCents ?? null,
      remainingCents: overall?.remainingCents ?? null,
      percentageUsed: overall?.percentageUsed ?? null,
      recentExpenses: recent.map(publicExpense),
      categorySpending: groups
        .map((g) => {
          const c = categories.find((c) => c.id === g.categoryId)!;
          return {
            categoryId: c.id,
            name: c.name,
            color: c.color,
            amountCents: g._sum.amountCents || 0,
          };
        })
        .sort((a, b) => b.amountCents - a.amountCents),
      dailySpending,
      monthlySpending,
      budgetComparison: budgets.map((b) => ({
        name: b.category?.name || "Overall",
        budgetCents: b.amountCents,
        spentCents: b.spentCents,
      })),
    },
  });
});
