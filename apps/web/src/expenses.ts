import { queryOptions } from "@tanstack/react-query";

import { createExpense, deleteExpense, listExpenses, updateExpense } from "@/api/generated/sdk.gen";
import type { ExpenseInput, ExpenseResponse } from "@/api/generated/types.gen";
import { unwrap } from "@/api/unwrap";

export type Category = ExpenseResponse["category"];
export type Expense = ExpenseResponse;

export const CATEGORIES: readonly Category[] = [
  "alimentation",
  "logement",
  "transport",
  "loisirs",
  "sante",
  "autres",
];

export const CATEGORY_LABELS: Record<Category, string> = {
  alimentation: "Alimentation",
  logement: "Logement",
  transport: "Transport",
  loisirs: "Loisirs",
  sante: "Santé",
  autres: "Autres",
};

export const CATEGORY_COLORS: Record<Category, string> = {
  alimentation: "#0071E3",
  logement: "#4A9EFF",
  transport: "#86868B",
  loisirs: "#A1A1A6",
  sante: "#C7C7CC",
  autres: "#E8E8ED",
};

export const expensesQuery = queryOptions({
  queryKey: ["expenses"],
  queryFn: () => unwrap(listExpenses()),
});

export const addExpense = (input: ExpenseInput) => unwrap(createExpense({ body: input }));

export const editExpense = (id: string, input: ExpenseInput) =>
  unwrap(updateExpense({ path: { expense_id: id }, body: input }));

export const removeExpense = (id: string) => unwrap(deleteExpense({ path: { expense_id: id } }));

export interface MonthTotal {
  readonly key: string;
  readonly label: string;
  readonly totalCents: number;
}

export interface CategoryTotal {
  readonly category: Category;
  readonly label: string;
  readonly color: string;
  readonly totalCents: number;
  readonly percentage: number;
}

export interface Dashboard {
  readonly currentMonthCents: number;
  readonly previousMonthCents: number;
  readonly currentMonthCount: number;
  readonly changeCents: number;
  readonly changePercentage: number | null;
  readonly monthly: readonly MonthTotal[];
  readonly categories: readonly CategoryTotal[];
  readonly recent: readonly Expense[];
}

const pad = (value: number) => String(value).padStart(2, "0");

const monthKey = (date: Date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;

const monthLabel = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(".", "");

export const buildDashboard = (expenses: readonly Expense[], now = new Date()): Dashboard => {
  const current = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const previous = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const currentKey = monthKey(current);
  const previousKey = monthKey(previous);
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - (5 - index), 1),
    );
    return { key: monthKey(date), label: monthLabel(date), totalCents: 0 };
  });
  const monthlyByKey = new Map(monthly.map((month) => [month.key, month]));
  const categoryTotals = new Map<Category, number>();
  let currentMonthCents = 0;
  let previousMonthCents = 0;
  let currentMonthCount = 0;

  for (const expense of expenses) {
    const key = expense.spent_on.slice(0, 7);
    const month = monthlyByKey.get(key);
    if (month !== undefined) {
      month.totalCents += expense.amount_cents;
    }
    if (key === currentKey) {
      currentMonthCents += expense.amount_cents;
      currentMonthCount += 1;
      categoryTotals.set(
        expense.category,
        (categoryTotals.get(expense.category) ?? 0) + expense.amount_cents,
      );
    }
    if (key === previousKey) {
      previousMonthCents += expense.amount_cents;
    }
  }

  const categories = [...categoryTotals.entries()]
    .map(([category, totalCents]) => ({
      category,
      label: CATEGORY_LABELS[category],
      color: CATEGORY_COLORS[category],
      totalCents,
      percentage: currentMonthCents === 0 ? 0 : Math.round((totalCents / currentMonthCents) * 100),
    }))
    .sort((left, right) => right.totalCents - left.totalCents);

  const recent = [...expenses]
    .sort((left, right) => right.spent_on.localeCompare(left.spent_on))
    .slice(0, 5);

  return {
    currentMonthCents,
    previousMonthCents,
    currentMonthCount,
    changeCents: currentMonthCents - previousMonthCents,
    changePercentage:
      previousMonthCents === 0
        ? null
        : Math.round(((currentMonthCents - previousMonthCents) / previousMonthCents) * 100),
    monthly,
    categories,
    recent,
  };
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export const formatCurrency = (cents: number) => currencyFormatter.format(cents / 100);

export const formatExpenseDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(new Date(`${value}T00:00:00Z`))
    .replace(".", "");

export const parseAmountToCents = (value: string): number | null => {
  const normalized = value
    .trim()
    .replace(/[\s\u00A0]/gu, "")
    .replace(",", ".");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/u.exec(normalized);
  if (match === null) {
    return null;
  }
  const euros = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  return euros * 100 + cents;
};

export const todayInputValue = () => new Date().toISOString().slice(0, 10);
