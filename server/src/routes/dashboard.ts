import { comparisonRanges, comparisonValues } from "../services/comparison.js";
import { Router } from "express";
import { z } from "zod";
import { db } from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import {
  monthRange,
  budgetsFor,
  customBudgetsFor,
  publicBudget,
  publicExpense,
} from "../services/data.js";
import { monthString, dateString } from "../validation/index.js";
export const dashboard = Router();
dashboard.use(authenticate);
dashboard.get("/", async (req, res) => {
  const now = new Date().toISOString().slice(0, 10);
  const { month, today, budgetId } = z
    .object({
      month: monthString.default(now.slice(0, 7)),
      today: dateString.default(now),
      budgetId: z.string().uuid().optional(),
    })
    .parse(req.query);
  const userId = req.userId;
  const calendarRange = monthRange(month);
  const [monthBudgets, customBudgets] = await Promise.all([
    budgetsFor(userId, month, true),
    customBudgetsFor(userId),
  ]);
  const availableBudgets = [
    ...customBudgets,
    ...monthBudgets.filter((budget) => budget.period !== "CUSTOM"),
  ];
  let activeBudget = budgetId
    ? availableBudgets.find((budget) => budget.id === budgetId)
    : monthBudgets.find(
        (budget) => budget.period === "MONTHLY" && budget.categoryId === null,
      );
  if (budgetId && !activeBudget) {
    const selected = await db.budget.findFirst({
      where: { id: budgetId, userId, categoryId: null },
      include: { category: true },
    });
    if (!selected)
      return res.status(404).json({ error: { message: "Budget not found" } });
    activeBudget = await publicBudget(userId, selected);
  }
  const range = activeBudget
    ? {
        gte: new Date(`${activeBudget.periodStart}T00:00:00Z`),
        lt: new Date(`${activeBudget.periodEnd}T00:00:00Z`),
      }
    : calendarRange;
  let comparisonRange:
    | (ReturnType<typeof comparisonRanges> & {
        currentLabel?: string;
        previousLabel?: string;
      })
    | null = comparisonRanges(month, today);
  if (activeBudget?.period === "CUSTOM") {
    const previous = await db.budget.findFirst({
      where: {
        userId,
        period: "CUSTOM",
        categoryId: null,
        periodEnd: { lte: range.gte },
      },
      include: { category: true },
      orderBy: { periodEnd: "desc" },
    });
    if (previous) {
      const prior = await publicBudget(userId, previous);
      const currentEnd = new Date(range.lt);
      currentEnd.setUTCDate(currentEnd.getUTCDate() - 1);
      const previousEnd = new Date(previous.periodEnd);
      previousEnd.setUTCDate(previousEnd.getUTCDate() - 1);
      comparisonRange = {
        previousMonth: prior.month,
        partial: false,
        currentFrom: activeBudget.periodStart,
        currentTo: currentEnd.toISOString().slice(0, 10),
        previousFrom: prior.periodStart,
        previousTo: previousEnd.toISOString().slice(0, 10),
        currentLabel: activeBudget.title,
        previousLabel: prior.title,
      };
    } else comparisonRange = null;
  }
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
    comparisonSums,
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
    comparisonRange
      ? Promise.all([
          db.expense.aggregate({
            where: {
              userId,
              expenseDate: {
                gte: new Date(comparisonRange.currentFrom),
                lte: new Date(comparisonRange.currentTo),
              },
            },
            _sum: { amountCents: true },
          }),
          db.expense.aggregate({
            where: {
              userId,
              expenseDate: {
                gte: new Date(comparisonRange.previousFrom),
                lte: new Date(comparisonRange.previousTo),
              },
            },
            _sum: { amountCents: true },
          }),
        ])
      : null,
  ]);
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
      monthComparison:
        comparisonRange && comparisonSums
          ? {
              ...comparisonRange,
              ...comparisonValues(
                comparisonSums[0]._sum.amountCents || 0,
                comparisonSums[1]._sum.amountCents || 0,
              ),
            }
          : null,
      todayCents: todaySum._sum.amountCents || 0,
      monthCents: monthSum._sum.amountCents || 0,
      budgetCents: activeBudget?.amountCents ?? null,
      monthlyBudget: activeBudget ?? null,
      activeBudget: activeBudget ?? null,
      spendingPeriod: {
        title: activeBudget?.title || month,
        start: range.gte.toISOString().slice(0, 10),
        end: new Date(range.lt.valueOf() - 86400000).toISOString().slice(0, 10),
        isCustom: activeBudget?.period === "CUSTOM",
      },
      availableBudgets,
      remainingCents: activeBudget?.remainingCents ?? null,
      percentageUsed: activeBudget?.percentageUsed ?? null,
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
      budgetComparison: activeBudget
        ? [
            {
              name: activeBudget.title,
              budgetCents: activeBudget.amountCents,
              spentCents: activeBudget.spentCents,
            },
          ]
        : [],
    },
  });
});
