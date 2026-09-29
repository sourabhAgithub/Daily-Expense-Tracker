import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import {
  publicCategory,
  publicExpense,
  ownCategory,
  budgetsFor,
  monthRange,
  publicBudget,
} from "../services/data.js";
import { HttpError } from "../utils/errors.js";
import * as schema from "../validation/index.js";
export const resources = Router();
resources.use(authenticate);
resources.get("/categories", async (req, res) => {
  res.json({
    data: (
      await db.category.findMany({
        where: { userId: req.userId },
        orderBy: [{ isDefault: "desc" }, { name: "asc" }],
      })
    ).map(publicCategory),
  });
});
resources.post("/categories", async (req, res) => {
  res.status(201).json({
    data: publicCategory(
      await db.category.create({
        data: { ...schema.category.parse(req.body), userId: req.userId },
      }),
    ),
  });
});
resources.put("/categories/:id", async (req, res) => {
  const id = schema.id.parse(req.params.id);
  const input = schema.category.parse(req.body);
  const updated = await db.$transaction(async (tx) => {
    const category = await tx.category.findFirst({
      where: { id, userId: req.userId },
    });
    if (!category) throw new HttpError(404, "Category not found");
    if (category.isDefault)
      throw new HttpError(
        403,
        "Default categories cannot be edited or deleted.",
      );
    const result = await tx.category.updateMany({
      where: { id, userId: req.userId, isDefault: false },
      data: input,
    });
    if (!result.count) throw new HttpError(404, "Category not found");
    return tx.category.findUniqueOrThrow({ where: { id } });
  });
  res.json({ data: publicCategory(updated) });
});
resources.delete("/categories/:id", async (req, res) => {
  const id = schema.id.parse(req.params.id);
  const category = await db.category.findFirst({
    where: { id, userId: req.userId },
  });
  if (!category) throw new HttpError(404, "Category not found");
  if (category.isDefault)
    throw new HttpError(403, "Default categories cannot be edited or deleted.");
  const inUse =
    "This category is used by expenses or budgets. Reassign those expenses and remove any linked category budgets before deleting it.";
  try {
    const result = await db.category.deleteMany({
      where: {
        id,
        userId: req.userId,
        isDefault: false,
        expenses: { none: {} },
        budgets: { none: {} },
      },
    });
    if (!result.count) throw new HttpError(409, inUse);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    )
      throw new HttpError(409, inUse);
    throw error;
  }
  res.json({ data: null });
});
resources.get("/expenses", async (req, res) => {
  const q = schema.expenseQuery.parse(req.query);
  const where: Prisma.ExpenseWhereInput = {
    userId: req.userId,
    categoryId: q.categoryId,
    ...(q.search
      ? {
          OR: [
            { description: { contains: q.search, mode: "insensitive" } },
            { notes: { contains: q.search, mode: "insensitive" } },
          ],
        }
      : {}),
    expenseDate: {
      ...(q.from ? { gte: new Date(q.from) } : {}),
      ...(q.to ? { lte: new Date(q.to) } : {}),
    },
  };
  const orderBy: Prisma.ExpenseOrderByWithRelationInput = q.sort.startsWith(
    "amount",
  )
    ? { amountCents: q.sort.endsWith("asc") ? "asc" : "desc" }
    : { expenseDate: q.sort.endsWith("asc") ? "asc" : "desc" };
  const [items, total] = await db.$transaction([
    db.expense.findMany({
      where,
      include: { category: true },
      orderBy: [orderBy, { id: "asc" }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    db.expense.count({ where }),
  ]);
  res.json({
    data: {
      items: items.map(publicExpense),
      total,
      page: q.page,
      limit: q.limit,
    },
  });
});
resources.post("/expenses", async (req, res) => {
  const input = schema.expense.parse(req.body);
  await ownCategory(req.userId, input.categoryId);
  res.status(201).json({
    data: publicExpense(
      await db.expense.create({
        data: {
          ...input,
          expenseDate: new Date(input.expenseDate),
          userId: req.userId,
        },
        include: { category: true },
      }),
    ),
  });
});
resources.get("/expenses/:id", async (req, res) => {
  const expense = await db.expense.findFirst({
    where: { id: schema.id.parse(req.params.id), userId: req.userId },
    include: { category: true },
  });
  if (!expense) throw new HttpError(404, "Expense not found");
  res.json({ data: publicExpense(expense) });
});
resources.put("/expenses/:id", async (req, res) => {
  const id = schema.id.parse(req.params.id);
  const input = schema.expense.parse(req.body);
  await ownCategory(req.userId, input.categoryId);
  const result = await db.expense.updateMany({
    where: { id, userId: req.userId },
    data: { ...input, expenseDate: new Date(input.expenseDate) },
  });
  if (!result.count) throw new HttpError(404, "Expense not found");
  res.json({
    data: publicExpense(
      await db.expense.findFirstOrThrow({
        where: { id, userId: req.userId },
        include: { category: true },
      }),
    ),
  });
});
resources.delete("/expenses/:id", async (req, res) => {
  const result = await db.expense.deleteMany({
    where: { id: schema.id.parse(req.params.id), userId: req.userId },
  });
  if (!result.count) throw new HttpError(404, "Expense not found");
  res.json({ data: null });
});
resources.get("/budgets", async (req, res) => {
  if (req.query.history === "true") {
    const budgets = await db.budget.findMany({
      where: {
        userId: req.userId,
        categoryId: null,
        period: { in: ["MONTHLY", "CUSTOM"] },
      },
      include: { category: true },
      orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
    });
    res.json({
      data: await Promise.all(
        budgets.map((budget) => publicBudget(req.userId, budget)),
      ),
    });
    return;
  }
  const { month } = z.object({ month: schema.monthString }).parse(req.query);
  res.json({ data: await budgetsFor(req.userId, month, true) });
});
resources.put("/budgets", async (req, res) => {
  const input = schema.budget.parse(req.body);
  const standardRange = monthRange(input.month);
  const start =
    input.period === "CUSTOM"
      ? new Date(`${input.startDate}T00:00:00Z`)
      : standardRange.gte;
  const end =
    input.period === "CUSTOM"
      ? new Date(`${input.endDate}T00:00:00Z`)
      : standardRange.lt;
  if (input.period === "CUSTOM") end.setUTCDate(end.getUTCDate() + 1);
  const month = start.toISOString().slice(0, 7);
  const saved = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${req.userId}))`;
    const data = {
      userId: req.userId,
      title: input.title || input.month,
      month,
      period: input.period,
      periodStart: start,
      periodEnd: end,
      categoryId: input.categoryId,
      amountCents: input.amountCents,
    };
    const existing = await tx.budget.findFirst({
      where: input.id
        ? { id: input.id, userId: req.userId }
        : {
            userId: req.userId,
            period: input.period,
            periodStart: start,
            categoryId: input.categoryId,
          },
    });
    if (input.id && !existing) throw new HttpError(404, "Budget not found");
    if (existing && !["MONTHLY", "CUSTOM"].includes(existing.period))
      throw new HttpError(
        400,
        "Previous budgets cannot be converted. Add a new budget instead.",
      );
    if (input.period === "CUSTOM") {
      const overlaps = await tx.budget.findFirst({
        where: {
          userId: req.userId,
          period: "CUSTOM",
          categoryId: null,
          ...(existing ? { id: { not: existing.id } } : {}),
          periodStart: { lt: end },
          periodEnd: { gt: start },
        },
      });
      if (overlaps)
        throw new HttpError(
          409,
          "This monthly cycle overlaps an existing custom cycle. Edit that cycle or choose different dates.",
        );
    }
    return existing
      ? tx.budget.update({ where: { id: existing.id }, data })
      : tx.budget.create({ data });
  });
  res.json({
    data: await publicBudget(req.userId, {
      ...saved,
      category: null,
    }),
  });
});
resources.delete("/budgets/:id", async (req, res) => {
  const result = await db.budget.deleteMany({
    where: { id: schema.id.parse(req.params.id), userId: req.userId },
  });
  if (!result.count) throw new HttpError(404, "Budget not found");
  res.json({ data: null });
});
