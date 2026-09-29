import { beforeEach, afterEach, it, expect, vi } from "vitest";
import type { Dashboard } from "../types";
import { api, request } from "./api";
import { beginGuest, endGuest, GUEST_DATA_KEY } from "./guest";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new Error("Network should not be used")),
  );
});
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const input = {
  amountCents: 25025,
  description: "Guest lunch",
  expenseDate: "2026-09-20",
  paymentMethod: "CASH" as const,
};
it("supports local CRUD, filtering, paging and exact monthly calculations without network requests", async () => {
  beginGuest();
  const categories = await api.categories();
  expect(categories).toHaveLength(9);
  const custom = await api.createCategory("Hobbies", "#123456");
  await expect(api.createCategory("Hobbies", "#123456")).rejects.toThrow(
    "already exists",
  );
  const expense = await api.saveExpense({ ...input, categoryId: custom.id });
  await api.saveExpense({
    ...input,
    description: "Coffee",
    amountCents: 100,
    categoryId: categories[0].id,
  });
  await api.saveExpense({
    ...input,
    expenseDate: "2026-08-01",
    amountCents: 900,
    categoryId: categories[0].id,
  });
  expect(
    (
      await api.expenses(
        new URLSearchParams({
          search: "LUNCH",
          categoryId: custom.id,
          from: "2026-09-01",
          to: "2026-09-30",
        }),
      )
    ).items.map((e) => e.id),
  ).toEqual([expense.id]);
  const paged = await api.expenses(
    new URLSearchParams({ sort: "amount_asc", limit: "1", page: "2" }),
  );
  expect(paged.total).toBe(3);
  expect(paged.items[0].amountCents).toBe(900);
  const budget = await api.saveBudget({ month: "2026-09", title: "September 2026", amountCents: 20000 });
  expect(budget.spentCents).toBe(25125);
  expect(budget.remainingCents).toBe(-5125);
  expect((await api.saveBudget({ month: "2026-09", title: "September 2026", amountCents: 30000 })).id).toBe(budget.id);
  const partial = await request<Dashboard>(
    "/dashboard?month=2026-09&today=2026-09-19",
  );
  expect(partial.monthComparison?.currentCents).toBe(0);
  expect(partial.monthComparison?.previousCents).toBe(900);
  expect(partial.monthComparison?.percentageChange).toBe(-100);
  const dashboard = await api.dashboard("2026-09");
  expect(dashboard.monthCents).toBe(25125);
  expect(dashboard.remainingCents).toBe(4875);
  expect(dashboard.dailySpending).toHaveLength(30);
  expect(dashboard.monthlySpending).toHaveLength(12);
  expect(dashboard.categorySpending[0].amountCents).toBe(25025);
  await api.saveExpense(
    { ...input, categoryId: custom.id, amountCents: 15000 },
    expense.id,
  );
  expect((await api.budgets("2026-09"))[0].spentCents).toBe(15100);
  await api.deleteExpense(expense.id);
  await api.deleteBudget(budget.id);
  expect((await api.dashboard("2026-09")).budgetCents).toBeNull();
  await expect(api.deleteExpense("account-expense")).rejects.toThrow(
    "not found",
  );
  await expect(
    api.saveExpense({ ...input, categoryId: "account-category" }),
  ).rejects.toThrow();
  await expect(
    api.saveExpense({ ...input, categoryId: custom.id, amountCents: -1 }),
  ).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
it("keeps guest storage separate when exiting, signing in and returning as guest", async () => {
  beginGuest();
  const categoryId = (await api.categories())[0].id;
  await api.saveExpense({ ...input, categoryId });
  expect((await api.me()).user.isGuest).toBe(true);
  await api.logout();
  expect(fetch).not.toHaveBeenCalled();
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: { items: [], total: 0 } }),
  } as Response);
  expect((await api.expenses(new URLSearchParams())).items).toEqual([]);
  expect(fetch).toHaveBeenCalledWith(
    "/api/expenses?",
    expect.objectContaining({ credentials: "include" }),
  );
  beginGuest();
  expect((await api.expenses(new URLSearchParams())).items).toHaveLength(1);
  expect(
    JSON.parse(localStorage.getItem(GUEST_DATA_KEY)!).expenses[0].description,
  ).toBe("Guest lunch");
  endGuest();
});
it("fails closed for unknown routes, corrupt storage and failed writes", async () => {
  beginGuest();
  await expect(request("/admin")).rejects.toThrow("unavailable in guest mode");
  const previous = localStorage.getItem(GUEST_DATA_KEY);
  const write = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(() => {
      throw new Error("quota");
    });
  await expect(api.saveBudget({ month: "2026-09", title: "September 2026", amountCents: 10000 })).rejects.toThrow(
    "could not be saved",
  );
  expect(localStorage.getItem(GUEST_DATA_KEY)).toBe(previous);
  write.mockRestore();
  localStorage.setItem(GUEST_DATA_KEY, "broken-json");
  await expect(api.categories()).rejects.toThrow("Unable to read guest data");
  expect(fetch).not.toHaveBeenCalled();
});

it("protects default categories and updates linked guest expenses before safe deletion", async () => {
  beginGuest();
  const defaults = await api.categories();
  await expect(api.deleteCategory(defaults[0].id)).rejects.toThrow(
    "Default categories",
  );
  await expect(
    api.updateCategory(defaults[0].id, "Changed", "#123456", "pets"),
  ).rejects.toThrow("Default categories");
  const category = await api.createCategory("Pet care", "#27866e", "pets");
  const expense = await api.saveExpense({
    categoryId: category.id,
    amountCents: 100,
    description: "Pet food",
    expenseDate: "2026-09-27",
    paymentMethod: "CASH",
  });
  await api.updateCategory(category.id, "Pet supplies", "#123456", "shopping");
  const history = await api.expenses(new URLSearchParams());
  expect(history.items[0].category).toMatchObject({
    name: "Pet supplies",
    color: "#123456",
    icon: "shopping",
    isDefault: false,
  });
  await expect(api.deleteCategory(category.id)).rejects.toThrow(
    "used by expenses",
  );
  await api.deleteExpense(expense.id);
  await api.deleteCategory(category.id);
  expect((await api.categories()).some((c) => c.id === category.id)).toBe(
    false,
  );
  expect(fetch).not.toHaveBeenCalled();
});
