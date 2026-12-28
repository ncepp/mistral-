import { describe, expect, test } from "bun:test";

import { buildDashboard, formatCurrency, parseAmountToCents } from "./expenses";
import type { Category, Expense } from "./expenses";

const makeExpense = (
  id: string,
  spent_on: string,
  amount_cents: number,
  category: Category = "alimentation",
  label = "Dépense",
): Expense => ({ id, spent_on, amount_cents, category, label });

describe("parseAmountToCents", () => {
  test("accepts euros with a comma, a dot or spaces", () => {
    expect(parseAmountToCents("12,50")).toBe(1250);
    expect(parseAmountToCents("12.5")).toBe(1250);
    expect(parseAmountToCents("1 234,56")).toBe(123456);
    expect(parseAmountToCents("0,05")).toBe(5);
  });

  test("rejects invalid or negative amounts", () => {
    expect(parseAmountToCents("")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
    expect(parseAmountToCents("12,555")).toBeNull();
    expect(parseAmountToCents("-2")).toBeNull();
  });
});

describe("buildDashboard", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  const expenses = [
    makeExpense("1", "2026-06-03", 1000, "alimentation"),
    makeExpense("2", "2026-06-10", 2000, "logement"),
    makeExpense("3", "2026-06-12", 500, "transport"),
    makeExpense("4", "2026-05-20", 2000, "alimentation"),
    makeExpense("5", "2026-04-08", 4000, "loisirs"),
  ];

  test("computes monthly totals and the variation", () => {
    const dashboard = buildDashboard(expenses, now);

    expect(dashboard.currentMonthCents).toBe(3500);
    expect(dashboard.previousMonthCents).toBe(2000);
    expect(dashboard.currentMonthCount).toBe(3);
    expect(dashboard.changeCents).toBe(1500);
    expect(dashboard.changePercentage).toBe(75);
  });

  test("builds a six-month series and current-month categories", () => {
    const dashboard = buildDashboard(expenses, now);

    expect(dashboard.monthly.map((month) => month.key)).toEqual([
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
      "2026-06",
    ]);
    expect(dashboard.monthly[3]?.totalCents).toBe(4000);
    expect(dashboard.monthly[5]?.totalCents).toBe(3500);
    expect(dashboard.categories.map((category) => category.category)).toEqual([
      "logement",
      "alimentation",
      "transport",
    ]);
    expect(dashboard.categories[0]?.percentage).toBe(57);
  });

  test("sorts recent expenses and handles an empty dashboard", () => {
    expect(buildDashboard(expenses, now).recent[0]?.id).toBe("3");

    const empty = buildDashboard([], now);
    expect(empty.currentMonthCents).toBe(0);
    expect(empty.changePercentage).toBeNull();
    expect(empty.categories).toEqual([]);
    expect(empty.monthly).toHaveLength(6);
  });
});

describe("formatCurrency", () => {
  test("formats cents as euros", () => {
    expect(formatCurrency(1250)).toContain("12,50");
  });
});
