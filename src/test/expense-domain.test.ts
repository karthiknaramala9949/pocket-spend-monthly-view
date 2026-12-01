import { describe, expect, it } from "vitest";

import {
  budgetStatus,
  monthBounds,
  parseAmountToMinorUnits,
  summarizeExpenses,
  type ExpenseEntry,
} from "@/lib/expense-domain";

describe("expense calculations", () => {
  it("converts decimal amounts into exact minor units", () => {
    expect(parseAmountToMinorUnits("120.50")).toBe(12050);
    expect(parseAmountToMinorUnits("0.10")).toBe(10);
    expect(parseAmountToMinorUnits("10.999")).toBeNull();
    expect(parseAmountToMinorUnits("0")).toBeNull();
  });

  it("summarizes the selected month, calendar week, day, and year", () => {
    const entries: ExpenseEntry[] = [
      { id: "1", amount_minor: 350, category_id: null, spent_on: "2026-03-18", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: null, user_id: "user" },
      { id: "2", amount_minor: 700, category_id: null, spent_on: "2026-03-16", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: null, user_id: "user" },
      { id: "3", amount_minor: 200, category_id: null, spent_on: "2026-03-15", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: null, user_id: "user" },
      { id: "4", amount_minor: 500, category_id: null, spent_on: "2026-02-28", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: null, user_id: "user" },
      { id: "5", amount_minor: 1000, category_id: null, spent_on: "2026-01-03", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: null, user_id: "user" },
      { id: "6", amount_minor: 900, category_id: null, spent_on: "2026-03-17", payment_method: "Cash", note: "", created_at: "", updated_at: "", deleted_at: "2026-03-18T12:00:00Z", user_id: "user" },
    ];

    expect(summarizeExpenses(entries, "2026-03", "2026-03-18")).toEqual({
      todayTotalMinor: 350,
      weekTotalMinor: 1050,
      monthTotalMinor: 1250,
      yearTotalMinor: 2250,
      previousMonthTotalMinor: 500,
    });
    expect(monthBounds("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });

  it("warns at eighty percent and marks the full limit as exceeded", () => {
    expect(budgetStatus(7999, 10000).level).toBe("normal");
    expect(budgetStatus(8000, 10000).level).toBe("approaching");
    expect(budgetStatus(10000, 10000).level).toBe("exceeded");
    expect(budgetStatus(12000, 10000).remainingMinor).toBe(0);
  });
});