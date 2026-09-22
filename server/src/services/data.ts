import { db } from "../config/db.js";
import type { Expense, Category } from "@prisma/client";
import { HttpError } from "../utils/errors.js";
export const defaults = [
  ["Food", "#f97316"],
  ["Groceries", "#22c55e"],
  ["Travel", "#3b82f6"],
  ["Shopping", "#a855f7"],
  ["Rent", "#6366f1"],
  ["Bills", "#eab308"],
  ["Entertainment", "#ec4899"],
  ["Health", "#14b8a6"],
  ["Other", "#64748b"],
];
export const publicCategory = (c: Category) => ({
  id: c.id,
  name: c.name,
  color: c.color,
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
export async function budgetsFor(userId: string, month: string) {
  const [budgets, groups] = await Promise.all([
    db.budget.findMany({
      where: { userId, month },
      include: { category: true },
      orderBy: { createdAt: "asc" },
    }),
    db.expense.groupBy({
      by: ["categoryId"],
      where: { userId, expenseDate: monthRange(month) },
      _sum: { amountCents: true },
    }),
  ]);
  const total = groups.reduce((n, g) => n + (g._sum.amountCents || 0), 0);
  return budgets.map((b) => ({
    id: b.id,
    month: b.month,
    categoryId: b.categoryId,
    category: b.category ? publicCategory(b.category) : null,
    amountCents: b.amountCents,
    ...budgetValues(
      b.amountCents,
      b.categoryId
        ? groups.find((g) => g.categoryId === b.categoryId)?._sum.amountCents ||
            0
        : total,
    ),
  }));
}
