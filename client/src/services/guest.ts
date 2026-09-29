import {
  categoryIcons,
  defaultCategoryIcons,
} from "../components/CategoryIcon";
import { comparisonRanges, comparisonValues } from "../utils/comparison";
import type {
  Budget,
  Category,
  Dashboard,
  Expense,
  ExpenseInput,
  User,
} from "../types";

export const GUEST_DATA_KEY = "daybook:guest-data:v1";
const GUEST_ONBOARDING_KEY = "daybook:guest-onboarding-completed-at";
const MODE_KEY = "daybook:guest-mode";
function guestUser(): User {
  return {
    id: "local-guest",
    name: "Guest",
    email: "",
    isGuest: true,
    onboardingCompletedAt: localStorage.getItem(GUEST_ONBOARDING_KEY),
  };
}
interface Store {
  version: 1;
  categories: Category[];
  expenses: Expense[];
  budgets: Budget[];
}
const defaults = [
  "Food",
  "Groceries",
  "Travel",
  "Shopping",
  "Rent",
  "Bills",
  "Entertainment",
  "Health",
  "Other",
];
function emptyStore(): Store {
  return {
    version: 1,
    categories: defaults.map((name, i) => ({
      id: `guest-category-${i}`,
      name,
      color: "#27866e",
      icon: defaultCategoryIcons[name] || "tags",
      isDefault: true,
    })),
    expenses: [],
    budgets: [],
  };
}
function read(): Store {
  try {
    const raw = localStorage.getItem(GUEST_DATA_KEY);
    if (!raw) return emptyStore();
    const data = JSON.parse(raw) as Store;
    if (
      data.version !== 1 ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.expenses) ||
      !Array.isArray(data.budgets)
    )
      throw new Error();
    return data;
  } catch {
    throw new Error(
      "Unable to read guest data. Enable browser storage or clear this site's guest data to start again.",
    );
  }
}
function write(data: Store) {
  try {
    localStorage.setItem(GUEST_DATA_KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "Guest data could not be saved. Browser storage may be full or unavailable.",
    );
  }
}
export function isGuestMode() {
  return sessionStorage.getItem(MODE_KEY) === "active";
}
export function beginGuest() {
  write(read());
  sessionStorage.setItem(MODE_KEY, "active");
  return guestUser();
}
export function endGuest() {
  sessionStorage.removeItem(MODE_KEY);
}
function amount(value: number) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > 100000000)
    throw new Error("Enter a valid positive amount up to ₹1,000,000.00.");
}
function validDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number(value.slice(0, 4)) >= 1900 &&
    !isNaN(date.valueOf()) &&
    date.toISOString().slice(0, 10) === value
  );
}
const sum = (items: Expense[]) =>
  items.reduce((total, expense) => total + expense.amountCents, 0);
function budgets(data: Store, month: string): Budget[] {
  const monthEnd = new Date(`${month}-01T00:00:00Z`);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
  const end = monthEnd.toISOString().slice(0, 10);
  return data.budgets
    .filter((b) => b.periodStart < end && b.periodEnd > `${month}-01`)
    .map((b) => guestBudget(data, b));
}
function guestBudget(data: Store, budget: Budget): Budget {
  const spentCents = sum(
    data.expenses.filter(
      (expense) =>
        expense.expenseDate >= budget.periodStart &&
        expense.expenseDate < budget.periodEnd,
    ),
  );
  return {
    ...budget,
    title: budget.title || budget.month,
    spentCents,
    remainingCents: budget.amountCents - spentCents,
    percentageUsed: Math.round((spentCents / budget.amountCents) * 10000) / 100,
  };
}
function dashboard(
  data: Store,
  month: string,
  today: string,
  budgetId?: string,
): Dashboard {
  const monthBudgets = budgets(data, month);
  const customBudgets = data.budgets
    .filter((budget) => budget.period === "CUSTOM" && !budget.categoryId)
    .sort((a, b) => b.periodStart.localeCompare(a.periodStart))
    .map((budget) => guestBudget(data, budget));
  const availableBudgets = [
    ...customBudgets,
    ...monthBudgets.filter((budget) => budget.period !== "CUSTOM"),
  ];
  const monthlyBudget = budgetId
    ? availableBudgets.find((budget) => budget.id === budgetId) || null
    : monthBudgets.find((budget) => budget.period === "MONTHLY") || null;
  const startDate = monthlyBudget?.periodStart || `${month}-01`;
  const endDate =
    monthlyBudget?.periodEnd ||
    (() => {
      const end = new Date(`${month}-01T00:00:00Z`);
      end.setUTCMonth(end.getUTCMonth() + 1);
      return end.toISOString().slice(0, 10);
    })();
  const items = data.expenses.filter(
    (expense) =>
      expense.expenseDate >= startDate && expense.expenseDate < endDate,
  );
  const comparisonRange = comparisonRanges(month, today);
  const comparison = comparisonRange
    ? {
        ...comparisonRange,
        ...comparisonValues(
          sum(
            data.expenses.filter(
              (e) =>
                e.expenseDate >= comparisonRange.currentFrom &&
                e.expenseDate <= comparisonRange.currentTo,
            ),
          ),
          sum(
            data.expenses.filter(
              (e) =>
                e.expenseDate >= comparisonRange.previousFrom &&
                e.expenseDate <= comparisonRange.previousTo,
            ),
          ),
        ),
      }
    : null;
  const start = new Date(`${startDate}T00:00:00Z`);
  const dailySpending = [];
  for (
    const date = new Date(start);
    date.toISOString().slice(0, 10) < endDate;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const day = date.toISOString().slice(0, 10);
    dailySpending.push({
      date: day,
      amountCents: sum(items.filter((e) => e.expenseDate === day)),
    });
  }
  const monthlySpending = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(start);
    date.setUTCMonth(date.getUTCMonth() - 11 + index);
    const month = date.toISOString().slice(0, 7);
    return {
      month,
      amountCents: sum(
        data.expenses.filter((e) => e.expenseDate.startsWith(month)),
      ),
    };
  });
  return {
    monthComparison: comparison,
    todayCents: sum(data.expenses.filter((e) => e.expenseDate === today)),
    monthCents: sum(items),
    monthlyBudget,
    activeBudget: monthlyBudget,
    availableBudgets,
    spendingPeriod: {
      title: monthlyBudget?.title || month,
      start: startDate,
      end: new Date(new Date(`${endDate}T00:00:00Z`).valueOf() - 86400000)
        .toISOString()
        .slice(0, 10),
      isCustom: monthlyBudget?.period === "CUSTOM",
    },
    budgetCents: monthlyBudget?.amountCents ?? null,
    remainingCents: monthlyBudget?.remainingCents ?? null,
    percentageUsed: monthlyBudget?.percentageUsed ?? null,
    recentExpenses: [...items]
      .sort(
        (a, b) =>
          b.expenseDate.localeCompare(a.expenseDate) ||
          b.createdAt.localeCompare(a.createdAt),
      )
      .slice(0, 5),
    categorySpending: data.categories
      .map((c) => ({
        categoryId: c.id,
        name: c.name,
        color: c.color,
        amountCents: sum(items.filter((e) => e.categoryId === c.id)),
      }))
      .filter((c) => c.amountCents > 0)
      .sort((a, b) => b.amountCents - a.amountCents),
    dailySpending,
    monthlySpending,
    budgetComparison: monthlyBudget
      ? [
          {
            name: monthlyBudget.title,
            budgetCents: monthlyBudget.amountCents,
            spentCents: monthlyBudget.spentCents,
          },
        ]
      : [],
  };
}
// This adapter never calls fetch. Unknown routes fail closed instead of reaching account APIs.
export async function guestRequest(
  path: string,
  options: RequestInit,
): Promise<unknown> {
  const url = new URL(path, "http://guest.local");
  const route = url.pathname;
  const method = options.method || "GET";
  if (route === "/auth/me" && method === "GET") return { user: guestUser() };
  if (route === "/auth/onboarding" && method === "PATCH") {
    const completedAt = new Date().toISOString();
    localStorage.setItem(GUEST_ONBOARDING_KEY, completedAt);
    return { user: { ...guestUser(), onboardingCompletedAt: completedAt } };
  }
  if (route === "/auth/logout" && method === "POST") {
    endGuest();
    return;
  }
  const data = read();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  if (route === "/categories") {
    if (method === "GET")
      return [...data.categories].sort(
        (a, b) =>
          Number(b.isDefault) - Number(a.isDefault) ||
          a.name.localeCompare(b.name),
      );
    if (method === "POST") {
      const name = String(body.name || "").trim();
      if (!name || name.length > 60 || !/^#[\da-fA-F]{6}$/.test(body.color))
        throw new Error("Enter a category name and valid color.");
      if (
        data.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())
      )
        throw new Error("This category already exists.");
      const icon = body.icon ?? "tags";
      if (!categoryIcons.some((item) => item.id === icon))
        throw new Error("Choose an available category icon.");
      const category = {
        id: crypto.randomUUID(),
        name,
        color: body.color,
        icon,
        isDefault: false,
      };
      data.categories.push(category);
      write(data);
      return category;
    }
  }
  const categoryId = route.match(/^\/categories\/([^/]+)$/)?.[1];
  if (categoryId && ["PUT", "DELETE"].includes(method)) {
    const existing = data.categories.find((c) => c.id === categoryId);
    if (!existing) throw new Error("Category not found");
    if (existing.isDefault)
      throw new Error("Default categories cannot be edited or deleted.");
    if (method === "DELETE") {
      if (
        data.expenses.some((e) => e.categoryId === categoryId) ||
        data.budgets.some((b) => b.categoryId === categoryId)
      )
        throw new Error(
          "This category is used by expenses or budgets. Reassign those expenses and remove any linked category budgets before deleting it.",
        );
      data.categories = data.categories.filter((c) => c.id !== categoryId);
      write(data);
      return null;
    }
    const name = String(body.name || "").trim();
    const icon = body.icon ?? "tags";
    if (
      !name ||
      name.length > 60 ||
      !/^#[\da-fA-F]{6}$/.test(body.color) ||
      !categoryIcons.some((item) => item.id === icon)
    )
      throw new Error("Enter a category name, valid color and available icon.");
    if (
      data.categories.some(
        (c) =>
          c.id !== categoryId && c.name.toLowerCase() === name.toLowerCase(),
      )
    )
      throw new Error("This category already exists.");
    const updated = { ...existing, name, color: body.color, icon };
    data.categories = data.categories.map((c) =>
      c.id === categoryId ? updated : c,
    );
    data.expenses = data.expenses.map((e) =>
      e.categoryId === categoryId ? { ...e, category: updated } : e,
    );
    data.budgets = data.budgets.map((b) =>
      b.categoryId === categoryId ? { ...b, category: updated } : b,
    );
    write(data);
    return updated;
  }
  const expenseId = route.match(/^\/expenses\/([^/]+)$/)?.[1];
  if (route === "/expenses" || expenseId) {
    const existing = data.expenses.find((e) => e.id === expenseId);
    if (expenseId && !existing) throw new Error("Expense not found");
    if (method === "GET" && expenseId) return existing;
    if (method === "GET") {
      const q = url.searchParams;
      const search = (q.get("search") || "").toLowerCase();
      const items = data.expenses.filter(
        (e) =>
          (!q.get("categoryId") || e.categoryId === q.get("categoryId")) &&
          (!q.get("from") || e.expenseDate >= q.get("from")!) &&
          (!q.get("to") || e.expenseDate <= q.get("to")!) &&
          `${e.description} ${e.notes || ""}`.toLowerCase().includes(search),
      );
      const sort = q.get("sort") || "date_desc";
      items.sort(
        (a, b) =>
          (sort.startsWith("amount")
            ? a.amountCents - b.amountCents
            : a.expenseDate.localeCompare(b.expenseDate)) *
            (sort.endsWith("asc") ? 1 : -1) || a.id.localeCompare(b.id),
      );
      const page = Math.max(1, Number(q.get("page")) || 1),
        limit = Math.min(100, Math.max(1, Number(q.get("limit")) || 20));
      return {
        items: items.slice((page - 1) * limit, page * limit),
        total: items.length,
        page,
        limit,
      };
    }
    if (method === "POST" || method === "PUT") {
      const input = body as ExpenseInput;
      amount(input.amountCents);
      const category = data.categories.find((c) => c.id === input.categoryId);
      if (
        !category ||
        !validDate(input.expenseDate) ||
        !input.description?.trim() ||
        input.description.length > 200 ||
        (input.notes?.length || 0) > 2000 ||
        !["CASH", "CARD", "BANK_TRANSFER", "UPI", "OTHER"].includes(
          input.paymentMethod,
        )
      )
        throw new Error("Check your expense details.");
      const expense: Expense = {
        id: existing?.id || crypto.randomUUID(),
        amountCents: input.amountCents,
        categoryId: category.id,
        category,
        description: input.description.trim(),
        expenseDate: input.expenseDate,
        paymentMethod: input.paymentMethod,
        notes: input.notes?.trim() || null,
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      data.expenses = [
        ...data.expenses.filter((e) => e.id !== expense.id),
        expense,
      ];
      write(data);
      return expense;
    }
    if (method === "DELETE" && expenseId) {
      data.expenses = data.expenses.filter((e) => e.id !== expenseId);
      write(data);
      return null;
    }
  }
  if (route === "/budgets" || route === "/dashboard") {
    if (
      route === "/budgets" &&
      method === "GET" &&
      url.searchParams.get("history") === "true"
    ) {
      return data.budgets
        .filter(
          (budget) =>
            !budget.categoryId && ["MONTHLY", "CUSTOM"].includes(budget.period),
        )
        .sort((a, b) => b.periodStart.localeCompare(a.periodStart))
        .map((budget) => guestBudget(data, budget));
    }
    const month =
      method === "GET"
        ? url.searchParams.get("month") || ""
        : String(body.month);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !validDate(`${month}-01`))
      throw new Error("Choose a valid month.");
    if (route === "/dashboard" && method === "GET")
      return dashboard(
        data,
        month,
        url.searchParams.get("today") || "",
        url.searchParams.get("budgetId") || undefined,
      );
    if (route === "/budgets" && method === "GET") return budgets(data, month);
    if (route === "/budgets" && method === "PUT") {
      amount(body.amountCents);
      if (
        (body.period && !["MONTHLY", "CUSTOM"].includes(body.period)) ||
        body.categoryId
      )
        throw new Error("Choose a calendar month or custom monthly cycle.");
      const period = body.period === "CUSTOM" ? "CUSTOM" : "MONTHLY";
      const startDate =
        period === "CUSTOM" ? String(body.startDate || "") : `${month}-01`;
      const endDate =
        period === "CUSTOM"
          ? String(body.endDate || "")
          : (() => {
              const end = new Date(`${month}-01T00:00:00Z`);
              end.setUTCMonth(end.getUTCMonth() + 1);
              end.setUTCDate(end.getUTCDate() - 1);
              return end.toISOString().slice(0, 10);
            })();
      if (!validDate(startDate) || !validDate(endDate) || endDate < startDate)
        throw new Error("Choose a valid custom monthly cycle date range.");
      const exclusiveEnd = new Date(`${endDate}T00:00:00Z`);
      exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
      const periodEnd = exclusiveEnd.toISOString().slice(0, 10);
      const title = String(body.title || month).trim();
      if (!title || title.length > 80)
        throw new Error("Enter a budget name up to 80 characters.");
      const existing = data.budgets.find((b) =>
        body.id
          ? b.id === body.id
          : b.period === period && b.periodStart === startDate,
      );
      if (body.id && !existing) throw new Error("Budget not found");
      if (
        period === "MONTHLY" &&
        data.budgets.some((b) => b.month === month && b.id !== existing?.id)
      )
        throw new Error("A budget already exists for this month.");
      if (
        period === "CUSTOM" &&
        data.budgets.some(
          (b) =>
            b.period === "CUSTOM" &&
            b.id !== existing?.id &&
            b.periodStart < periodEnd &&
            b.periodEnd > startDate,
        )
      )
        throw new Error(
          "This monthly cycle overlaps an existing custom cycle.",
        );
      const budget: Budget = {
        id: existing?.id || crypto.randomUUID(),
        month,
        title,
        period,
        periodStart: startDate,
        periodEnd,
        category: null,
        categoryId: null,
        amountCents: body.amountCents,
        spentCents: 0,
        remainingCents: 0,
        percentageUsed: 0,
      };
      data.budgets = [
        ...data.budgets.filter((b) => b.id !== budget.id),
        budget,
      ];
      write(data);
      return budgets(data, month).find((item) => item.id === budget.id)!;
    }
  }
  const budgetId = route.match(/^\/budgets\/([^/]+)$/)?.[1];
  if (budgetId && method === "DELETE") {
    if (!data.budgets.some((b) => b.id === budgetId))
      throw new Error("Budget not found");
    data.budgets = data.budgets.filter((b) => b.id !== budgetId);
    write(data);
    return null;
  }
  throw new Error(
    "This action is unavailable in guest mode. Exit guest mode to sign in.",
  );
}
