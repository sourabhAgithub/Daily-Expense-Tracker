import { db } from "../config/db.js";
import type { Expense, Category, Budget } from "@prisma/client";
import { HttpError } from "../utils/errors.js";
export const defaults = [
  ["Food", "#f97316", "utensils"],
  ["Groceries", "#22c55e", "basket"],
  ["Travel", "#3b82f6", "plane"],
  ["Shopping", "#a855f7", "shopping"],
  ["Rent", "#6366f1", "home"],
  ["Bills", "#eab308", "receipt"],
  ["Entertainment", "#ec4899", "film"],
  ["Health", "#14b8a6", "health"],
  ["Other", "#64748b", "tags"],
];
export const publicCategory = (c: Category) => ({
  id: c.id,
  name: c.name,
  color: c.color,
  icon: c.icon,
  isDefault: c.isDefault,
});
export const publicExpense = (e: Expense & { category: Category }) => ({
  ...e,
  userId: undefined,
  expenseDate: e.expenseDate.toISOString().slice(0, 10),
  category: publicCategory(e.category),
});
export async function ownCategory(userId: string, categoryId: string) {
  if (!(await db.category.findFirst({ where: { id: categoryId, userId } })))
    throw new HttpError(404, "Category not found");
}
export function monthRange(month: string) {
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { gte: start, lt: end };
}
export const budgetValues = (amountCents: number, spentCents: number) => ({
  spentCents,
  remainingCents: amountCents - spentCents,
  percentageUsed: Math.round((spentCents / amountCents) * 10000) / 100,
});
export async function publicBudget(
  userId: string,
  budget: Budget & { category: Category | null },
) {
  const sum = await db.expense.aggregate({
    where: {
      userId,
      ...(budget.categoryId ? { categoryId: budget.categoryId } : {}),
      expenseDate: { gte: budget.periodStart, lt: budget.periodEnd },
    },
    _sum: { amountCents: true },
  });
  return {
    id: budget.id,
    title: budget.title || budget.month,
    month: budget.month,
    period: budget.period,
    periodStart: budget.periodStart.toISOString().slice(0, 10),
    periodEnd: budget.periodEnd.toISOString().slice(0, 10),
    categoryId: budget.categoryId,
    category: budget.category ? publicCategory(budget.category) : null,
    amountCents: budget.amountCents,
    ...budgetValues(budget.amountCents, sum._sum.amountCents || 0),
  };
}
export async function budgetsFor(
  userId: string,
  month: string,
  includePrevious = false,
) {
  const range = monthRange(month);
  const budgets = await db.budget.findMany({
    where: {
      userId,
      ...(!includePrevious ? { period: "MONTHLY", categoryId: null } : {}),
      periodStart: { lt: range.lt },
      periodEnd: { gt: range.gte },
    },
    include: { category: true },
    orderBy: { createdAt: "asc" },
  });
  return Promise.all(budgets.map((budget) => publicBudget(userId, budget)));
}

export async function customBudgetsFor(userId: string) {
  const budgets = await db.budget.findMany({
    where: { userId, period: "CUSTOM", categoryId: null },
    include: { category: true },
    orderBy: { periodStart: "desc" },
  });
  return Promise.all(budgets.map((budget) => publicBudget(userId, budget)));
}
