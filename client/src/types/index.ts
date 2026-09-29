export interface User {
  isGuest?: boolean;
  id: string;
  name: string;
  email: string;
  onboardingCompletedAt: string | null;
}
export interface Category {
  icon?: string;
  id: string;
  name: string;
  color: string;
  isDefault: boolean;
}
export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER" | "UPI" | "OTHER";
export interface Expense {
  id: string;
  amountCents: number;
  categoryId: string;
  category: Category;
  description: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ExpenseInput {
  amountCents: number;
  categoryId: string;
  description: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}
export interface ExpensePage {
  items: Expense[];
  total: number;
  page: number;
  limit: number;
}
export type BudgetPeriod = "YEARLY" | "MONTHLY" | "WEEKLY" | "DAILY" | "CUSTOM";
export interface Budget {
  title: string;
  period: BudgetPeriod;
  periodStart: string;
  periodEnd: string;
  id: string;
  month: string;
  categoryId: string | null;
  category: Category | null;
  amountCents: number;
  spentCents: number;
  remainingCents: number;
  percentageUsed: number;
}
export interface MonthComparison {
  previousMonth: string;
  partial: boolean;
  currentFrom: string;
  currentTo: string;
  previousFrom: string;
  previousTo: string;
  currentCents: number;
  previousCents: number;
  differenceCents: number;
  percentageChange: number | null;
  currentLabel?: string;
  previousLabel?: string;
}
export interface Dashboard {
  monthComparison?: MonthComparison | null;
  monthlyBudget?: Budget | null;
  activeBudget?: Budget | null;
  availableBudgets?: Budget[];
  spendingPeriod?: {
    title: string;
    start: string;
    end: string;
    isCustom: boolean;
  };
  todayCents: number;
  monthCents: number;
  budgetCents: number | null;
  remainingCents: number | null;
  percentageUsed: number | null;
  recentExpenses: Expense[];
  categorySpending: {
    categoryId: string;
    name: string;
    color: string;
    amountCents: number;
  }[];
  dailySpending: { date: string; amountCents: number }[];
  monthlySpending: { month: string; amountCents: number }[];
  budgetComparison: { name: string; budgetCents: number; spentCents: number }[];
}
