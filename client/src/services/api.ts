import { guestRequest, isGuestMode } from "./guest";
import type {
  Budget,
  Category,
  Dashboard,
  Expense,
  ExpenseInput,
  ExpensePage,
  User,
} from "../types";
export const SESSION_EXPIRED_EVENT = "daybook:session-expired";
export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (isGuestMode()) return (await guestRequest(path, options)) as T;
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (
    response.status === 401 &&
    !["/auth/login", "/auth/register"].includes(path)
  ) {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  if (!response.ok)
    throw new Error(
      body.error?.message || "Something went wrong. Please try again.",
    );
  return body.data as T;
}
export const api = {
  me: () => request<{ user: User }>("/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ user: User; recoveryCode: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  recoveryStatus: () =>
    request<{ hasRecoveryCode: boolean; updatedAt: string | null }>(
      "/auth/recovery-code",
    ),
  replaceRecoveryCode: (proof: { password?: string; recoveryCode?: string }) =>
    request<{ recoveryCode: string; signedOut: boolean }>(
      "/auth/recovery-code",
      { method: "POST", body: JSON.stringify(proof) },
    ),
  changePassword: (input: {
    password?: string;
    recoveryCode?: string;
    newPassword: string;
  }) =>
    request<{ signedOut: boolean }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  resetPassword: (email: string, recoveryCode: string, password: string) =>
    request<{ signedOut: boolean; message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, recoveryCode, password }),
    }),
  completeOnboarding: () =>
    request<{ user: User }>("/auth/onboarding", { method: "PATCH" }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  categories: () => request<Category[]>("/categories"),
  createCategory: (name: string, color: string, icon = "tags") =>
    request<Category>("/categories", {
      method: "POST",
      body: JSON.stringify({ name, color, icon }),
    }),
  updateCategory: (id: string, name: string, color: string, icon: string) =>
    request<Category>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name, color, icon }),
    }),
  deleteCategory: (id: string) =>
    request<void>(`/categories/${id}`, { method: "DELETE" }),
  expenses: (query: URLSearchParams) =>
    request<ExpensePage>(`/expenses?${query}`),
  saveExpense: (input: ExpenseInput, id?: string) =>
    request<Expense>(`/expenses${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  deleteExpense: (id: string) =>
    request<void>(`/expenses/${id}`, { method: "DELETE" }),
  budgets: (month: string) => request<Budget[]>(`/budgets?month=${month}`),
  budgetHistory: () => request<Budget[]>("/budgets?history=true"),
  saveBudget: (input: {
    month: string;
    amountCents: number;
    id?: string;
    title: string;
    period?: "MONTHLY" | "CUSTOM";
    startDate?: string;
    endDate?: string;
  }) =>
    request<Budget>("/budgets", {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  deleteBudget: (id: string) =>
    request<void>(`/budgets/${id}`, { method: "DELETE" }),
  dashboard: (month: string, budgetId?: string) =>
    request<Dashboard>(
      `/dashboard?month=${month}&today=${todayLocal()}${budgetId ? `&budgetId=${budgetId}` : ""}`,
    ),
};
function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
