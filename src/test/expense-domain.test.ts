import { describe, expect, it } from "vitest";

import {
  budgetDateToMonthKey,
  budgetStatus,
  buildBackupPayload,
  DEFAULT_CATEGORIES,
  evaluateBudgetAlerts,
  expensesToCsv,
  filterExpenses,
  groupExpensesByDate,
  monthBounds,
  monthKeyToBudgetDate,
  monthTotalsForYear,
  parseAmountToMinorUnits,
  summarizeByCategory,
  summarizeExpenses,
  validateAndParseBackup,
  validateAndParseCsvImport,
  type BudgetEntry,
  type CategoryEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";

function makeExpense(overrides: Partial<ExpenseEntry> = {}): ExpenseEntry {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    amount_minor: 5000,
    category_id: DEFAULT_CATEGORIES[0]!.id,
    spent_on: "2026-03-18",
    payment_method: "UPI",
    note: "Lunch",
    created_at: "2026-03-18T10:00:00.000Z",
    updated_at: "2026-03-18T10:00:00.000Z",
    deleted_at: null,
    user_id: "user",
    ...overrides,
  };
}

describe("expense calculations", () => {
  it("converts decimal amounts into exact minor units", () => {
    expect(parseAmountToMinorUnits("120.50")).toBe(12050);
    expect(parseAmountToMinorUnits("1,250.5")).toBe(125050);
    expect(parseAmountToMinorUnits("0.10")).toBe(10);
    expect(parseAmountToMinorUnits("10.999")).toBeNull();
    expect(parseAmountToMinorUnits("0")).toBeNull();
  });

  it("summarizes the selected month, calendar week, day, and year", () => {
    const entries: ExpenseEntry[] = [
      makeExpense({ id: "1", amount_minor: 350, spent_on: "2026-03-18", payment_method: "Cash" }),
      makeExpense({ id: "2", amount_minor: 700, spent_on: "2026-03-16", payment_method: "Cash" }),
      makeExpense({ id: "3", amount_minor: 200, spent_on: "2026-03-15", payment_method: "Cash" }),
      makeExpense({ id: "4", amount_minor: 500, spent_on: "2026-02-28", payment_method: "Cash" }),
      makeExpense({ id: "5", amount_minor: 1000, spent_on: "2026-01-03", payment_method: "Cash" }),
      makeExpense({
        id: "6",
        amount_minor: 900,
        spent_on: "2026-03-17",
        payment_method: "Cash",
        deleted_at: "2026-03-18T12:00:00Z",
      }),
    ];

    expect(summarizeExpenses(entries, "2026-03", "2026-03-18")).toEqual({
      todayTotalMinor: 350,
      weekTotalMinor: 1050,
      monthTotalMinor: 1250,
      yearTotalMinor: 2750,
      previousMonthTotalMinor: 500,
    });
    expect(monthBounds("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthBounds("2024-02")).toEqual({ start: "2024-02-01", end: "2024-02-29" });
    expect(monthTotalsForYear(entries, 2026).slice(0, 3)).toEqual([
      { month: "2026-01", amountMinor: 1000 },
      { month: "2026-02", amountMinor: 500 },
      { month: "2026-03", amountMinor: 1250 },
    ]);
  });

  it("warns at eighty percent and marks the full limit as exceeded", () => {
    expect(budgetStatus(7999, 10000).level).toBe("normal");
    expect(budgetStatus(8000, 10000).level).toBe("approaching");
    expect(budgetStatus(10000, 10000).level).toBe("exceeded");
    expect(budgetStatus(12000, 10000).remainingMinor).toBe(0);
  });

  it("computes overall and category budgets with alert prioritization", () => {
    const foodId = DEFAULT_CATEGORIES[0]!.id;
    const travelId = DEFAULT_CATEGORIES[7]!.id;
    const entries: ExpenseEntry[] = [
      makeExpense({ id: "1", amount_minor: 8500, category_id: foodId, spent_on: "2026-12-01" }),
      makeExpense({ id: "2", amount_minor: 12000, category_id: travelId, spent_on: "2026-12-01" }),
    ];
    const budgets: BudgetEntry[] = [
      {
        id: "b1",
        user_id: "u1",
        category_id: null,
        budget_month: monthKeyToBudgetDate("2026-12"),
        amount_minor: 25000,
        created_at: "",
        updated_at: "",
      },
      {
        id: "b2",
        user_id: "u1",
        category_id: foodId,
        budget_month: "2026-12-01",
        amount_minor: 10000,
        created_at: "",
        updated_at: "",
      },
      {
        id: "b3",
        user_id: "u1",
        category_id: travelId,
        budget_month: "2026-12-01",
        amount_minor: 10000,
        created_at: "",
        updated_at: "",
      },
    ];

    const summary = evaluateBudgetAlerts(entries, DEFAULT_CATEGORIES, budgets, "2026-12");
    expect(budgetDateToMonthKey(budgets[0]!.budget_month)).toBe("2026-12");
    expect(summary.overallSpentMinor).toBe(20500);
    expect(summary.overallStatus?.level).toBe("approaching");
    expect(summary.alerts.map((a) => [a.label, a.status.level])).toEqual([
      ["Travel", "exceeded"],
      ["Food & Dining", "approaching"],
      ["Overall monthly budget", "approaching"],
    ]);
  });

  it("breaks down, filters, and groups transactions by date", () => {
    const foodId = DEFAULT_CATEGORIES[0]!.id;
    const shoppingId = DEFAULT_CATEGORIES[2]!.id;
    const entries: ExpenseEntry[] = [
      makeExpense({
        id: "1",
        amount_minor: 15000,
        category_id: foodId,
        spent_on: "2026-12-01",
        payment_method: "UPI",
        note: "Dinner",
      }),
      makeExpense({
        id: "2",
        amount_minor: 5000,
        category_id: shoppingId,
        spent_on: "2026-11-30",
        payment_method: "Card",
        note: "Notebook",
      }),
      makeExpense({
        id: "3",
        amount_minor: 5000,
        category_id: foodId,
        spent_on: "2026-12-01",
        payment_method: "Cash",
        note: "Coffee",
      }),
    ];

    const breakdown = summarizeByCategory(entries, DEFAULT_CATEGORIES, "2026-12");
    expect(breakdown[0]?.name).toBe("Food & Dining");
    expect(breakdown[0]?.amountMinor).toBe(20000);
    expect(breakdown[0]?.percentage).toBe(100);

    const filtered = filterExpenses(entries, DEFAULT_CATEGORIES, {
      searchQuery: "coffee",
      paymentMethod: "Cash",
    });
    expect(filtered.map((item) => item.id)).toEqual(["3"]);

    const grouped = groupExpensesByDate(
      filterExpenses(entries, DEFAULT_CATEGORIES, { sortBy: "date_desc" }),
      "2026-12-01",
    );
    expect(grouped.map((g) => ({ label: g.label, totalMinor: g.totalMinor }))).toEqual([
      { label: "Today", totalMinor: 20000 },
      { label: "Yesterday", totalMinor: 5000 },
    ]);
  });

  it("builds and validates backup JSON and exports CSV", () => {
    const customCategory: CategoryEntry = {
      id: "c1000000-0000-4000-8000-000000000099",
      user_id: "u1",
      name: "Pets",
      icon_key: "paw-print",
      color_key: "teal",
      created_at: "2026-12-01T00:00:00.000Z",
    };
    const expense = makeExpense({
      id: "e1000000-0000-4000-8000-000000000001",
      category_id: customCategory.id,
      note: 'Treats, "chew"',
    });

    const payload = buildBackupPayload({
      categories: [...DEFAULT_CATEGORIES, customCategory],
      expenses: [expense],
      budgets: [],
    });
    expect(payload.categories).toHaveLength(1);
    expect(payload.expenses).toHaveLength(1);

    const valid = validateAndParseBackup(JSON.stringify(payload));
    expect(valid.ok).toBe(true);

    const invalidJson = validateAndParseBackup("{bad");
    expect(invalidJson.ok).toBe(false);

    const invalidAmount = validateAndParseBackup(
      JSON.stringify({ ...payload, expenses: [{ ...expense, amount_minor: -10 }] }),
    );
    expect(invalidAmount.ok).toBe(false);

    const csv = expensesToCsv([expense], [...DEFAULT_CATEGORIES, customCategory]);
    expect(csv).toContain('"Treats, ""chew"""');
    expect(csv).toContain("50.00");

    let seq = 0;
    const importedCsv = validateAndParseCsvImport(csv, DEFAULT_CATEGORIES, () => {
      seq += 1;
      return `00000000-0000-4000-8000-00000000000${seq}`;
    });
    expect(importedCsv.ok).toBe(true);
    if (importedCsv.ok) {
      expect(importedCsv.data.categories).toHaveLength(1);
      expect(importedCsv.data.categories[0]?.name).toBe("Pets");
      expect(importedCsv.data.expenses[0]?.amount_minor).toBe(5000);
      expect(importedCsv.data.expenses[0]?.note).toBe('Treats, "chew"');
    }

    const badCsv = validateAndParseCsvImport(
      "Date,Amount\nnot-a-date,100",
      DEFAULT_CATEGORIES,
      () => "00000000-0000-4000-8000-000000000099",
    );
    expect(badCsv.ok).toBe(false);
  });
});
