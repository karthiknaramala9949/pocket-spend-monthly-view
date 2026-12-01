export type ExpenseEntry = {
  id: string;
  amount_minor: number;
  category_id: string | null;
  spent_on: string;
  payment_method: string;
  note: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  user_id: string;
};

export type CategoryEntry = {
  id: string;
  user_id: string | null;
  name: string;
  icon_key: string;
  color_key: string;
  created_at: string;
};

export type BudgetEntry = {
  id: string;
  user_id: string;
  category_id: string | null;
  budget_month: string;
  amount_minor: number;
  created_at: string;
  updated_at: string;
};

export type ExpenseSummary = {
  todayTotalMinor: number;
  weekTotalMinor: number;
  monthTotalMinor: number;
  yearTotalMinor: number;
  previousMonthTotalMinor: number;
};

export type BudgetLevel = "normal" | "approaching" | "exceeded";

export type BudgetStatus = {
  percentage: number;
  progress: number;
  remainingMinor: number;
  level: BudgetLevel;
};

export const DEFAULT_CURRENCY = "INR";
export const BUDGET_WARNING_PERCENT = 80;

export function parseAmountToMinorUnits(input: string): number | null {
  const value = input.trim();
  if (!/^\d+(?:\.\d{0,2})?$/.test(value)) return null;

  const [whole = "0", fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function formatCurrency(amountMinor: number, currency = DEFAULT_CURRENCY): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthBounds(monthKey: string): { start: string; end: string } {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${yearText}-${monthText}-01`,
    end: `${yearText}-${monthText}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function previousMonthKey(monthKey: string): string {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  const previous = new Date(Number(yearText), Number(monthText) - 2, 1);
  return monthKeyFromDate(previous);
}

export function monthLabel(monthKey: string): string {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(Number(yearText), Number(monthText) - 1, 1, 12),
  );
}

export function weekBounds(dateKey: string): { start: string; end: string } {
  const [yearText = "0", monthText = "1", dayText = "1"] = dateKey.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText), 12);
  const daysSinceMonday = (date.getDay() + 6) % 7;
  const start = new Date(date);
  start.setDate(date.getDate() - daysSinceMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: formatLocalDate(start), end: formatLocalDate(end) };
}

function sumExpenses(expenses: readonly ExpenseEntry[], start: string, end: string): number {
  return expenses.reduce((total, expense) => {
    if (expense.deleted_at || expense.spent_on < start || expense.spent_on > end) return total;
    return total + expense.amount_minor;
  }, 0);
}

export function summarizeExpenses(
  expenses: readonly ExpenseEntry[],
  monthKey: string,
  today: string,
): ExpenseSummary {
  const { start, end } = monthBounds(monthKey);
  const { start: previousStart, end: previousEnd } = monthBounds(previousMonthKey(monthKey));
  const { start: weekStart, end: weekEnd } = weekBounds(today);
  const yearStart = `${monthKey.slice(0, 4)}-01-01`;
  const yearEnd = `${monthKey.slice(0, 4)}-12-31`;

  return {
    todayTotalMinor: sumExpenses(expenses, today, today),
    weekTotalMinor: sumExpenses(expenses, weekStart, weekEnd),
    monthTotalMinor: sumExpenses(expenses, start, end),
    yearTotalMinor: sumExpenses(expenses, yearStart, yearEnd),
    previousMonthTotalMinor: sumExpenses(expenses, previousStart, previousEnd),
  };
}

export function dailyTotals(
  expenses: readonly ExpenseEntry[],
  start: string,
  end: string,
): Array<{ date: string; amountMinor: number }> {
  const totals = new Map<string, number>();
  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);

  for (const expense of expenses) {
    if (expense.deleted_at || expense.spent_on < start || expense.spent_on > end) continue;
    totals.set(expense.spent_on, (totals.get(expense.spent_on) ?? 0) + expense.amount_minor);
  }

  const result: Array<{ date: string; amountMinor: number }> = [];
  for (const date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
    const key = formatLocalDate(date);
    result.push({ date: key, amountMinor: totals.get(key) ?? 0 });
  }
  return result;
}

export function monthTotalsForYear(
  expenses: readonly ExpenseEntry[],
  year: number,
): Array<{ month: string; amountMinor: number }> {
  return Array.from({ length: 12 }, (_, index) => {
    const monthKey = `${year}-${String(index + 1).padStart(2, "0")}`;
    const bounds = monthBounds(monthKey);
    return { month: monthKey, amountMinor: sumExpenses(expenses, bounds.start, bounds.end) };
  });
}

export function budgetStatus(spentMinor: number, limitMinor: number): BudgetStatus {
  const percentage = limitMinor > 0 ? (spentMinor / limitMinor) * 100 : 0;
  return {
    percentage,
    progress: Math.min(percentage, 100),
    remainingMinor: Math.max(limitMinor - spentMinor, 0),
    level: percentage >= 100 ? "exceeded" : percentage >= BUDGET_WARNING_PERCENT ? "approaching" : "normal",
  };
}