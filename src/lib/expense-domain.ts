import { z } from "zod";

export const APP_NAME = "Expenses Tracker";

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

export type CollectionStatus = "pending" | "paid";

export type CollectionEntry = {
  id: string;
  name: string;
  amount_minor: number;
  status: CollectionStatus;
  created_at: string;
  updated_at: string;
};

export type CollectionFilter = "all" | CollectionStatus;

export type CollectionSummary = {
  totalMinor: number;
  collectedMinor: number;
  pendingMinor: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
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

export type CategoryBreakdownItem = {
  categoryId: string | null;
  category: CategoryEntry | null;
  name: string;
  iconKey: string;
  colorKey: string;
  amountMinor: number;
  count: number;
  percentage: number;
};

export type PaymentMethodBreakdownItem = {
  method: string;
  amountMinor: number;
  count: number;
  percentage: number;
};

export type ExpenseSortBy = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

export type ExpenseFilterOptions = {
  searchQuery?: string;
  categoryId?: string;
  paymentMethod?: string;
  monthKey?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: ExpenseSortBy;
};

export type GroupedExpensesByDate = {
  date: string;
  label: string;
  totalMinor: number;
  items: ExpenseEntry[];
};

export type BudgetAlertItem = {
  id: string;
  categoryId: string | null;
  label: string;
  spentMinor: number;
  limitMinor: number;
  status: BudgetStatus;
};

export const DEFAULT_CURRENCY = "INR";
export const BUDGET_WARNING_PERCENT = 80;
export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Bank Transfer", "Other"] as const;

export const SUPPORTED_CURRENCIES = [
  { code: "INR", label: "Indian Rupee (₹)", locale: "en-IN" },
  { code: "USD", label: "US Dollar ($)", locale: "en-US" },
  { code: "EUR", label: "Euro (€)", locale: "en-IE" },
  { code: "GBP", label: "British Pound (£)", locale: "en-GB" },
] as const;

export type SupportedCurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export const DEFAULT_CATEGORIES: readonly CategoryEntry[] = [
  {
    id: "a1000000-0000-4000-8000-000000000001",
    user_id: null,
    name: "Food & Dining",
    icon_key: "utensils",
    color_key: "coral",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000002",
    user_id: null,
    name: "Transport & Fuel",
    icon_key: "car",
    color_key: "teal",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000003",
    user_id: null,
    name: "Shopping",
    icon_key: "shopping-bag",
    color_key: "blue",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000004",
    user_id: null,
    name: "Groceries",
    icon_key: "basket",
    color_key: "leaf",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000005",
    user_id: null,
    name: "Bills & Utilities",
    icon_key: "zap",
    color_key: "amber",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000006",
    user_id: null,
    name: "Entertainment",
    icon_key: "film",
    color_key: "rose",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000007",
    user_id: null,
    name: "Healthcare",
    icon_key: "heart-pulse",
    color_key: "mint",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000008",
    user_id: null,
    name: "Travel",
    icon_key: "plane",
    color_key: "sky",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000009",
    user_id: null,
    name: "Education",
    icon_key: "book-open",
    color_key: "indigo",
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "a1000000-0000-4000-8000-000000000010",
    user_id: null,
    name: "Other Expenses",
    icon_key: "shapes",
    color_key: "slate",
    created_at: "2026-01-01T00:00:00.000Z",
  },
];

export function parseAmountToMinorUnits(input: string): number | null {
  const value = input.trim().replace(/,/g, "");
  if (!/^\d+(?:\.\d{0,2})?$/.test(value)) return null;

  const [whole = "0", fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= 100_000_000_000 ? amount : null;
}

export function normalizeCollectionName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function collectionNameKey(name: string): string {
  return normalizeCollectionName(name).toLowerCase();
}

export function validateCollectionInput(
  input: { name: string; amountInput: string; status: CollectionStatus },
  existing: readonly CollectionEntry[],
  editingId?: string | null,
):
  | { ok: true; name: string; amountMinor: number; status: CollectionStatus }
  | { ok: false; error: string } {
  const cleanName = normalizeCollectionName(input.name);
  if (!cleanName) {
    return { ok: false, error: "Enter the person's name." };
  }
  if (cleanName.length > 80) {
    return { ok: false, error: "Person's name must be 80 characters or fewer." };
  }

  const amountMinor = parseAmountToMinorUnits(input.amountInput);
  if (!amountMinor) {
    return {
      ok: false,
      error: "Enter a valid amount greater than 0 (up to 2 decimal places).",
    };
  }

  const nameKey = collectionNameKey(cleanName);
  const conflictingPending =
    input.status === "pending"
      ? existing.find(
          (item) =>
            item.id !== editingId &&
            item.status === "pending" &&
            collectionNameKey(item.name) === nameKey,
        )
      : undefined;

  if (conflictingPending) {
    return {
      ok: false,
      error: `A pending record for "${conflictingPending.name}" already exists. Edit that record instead.`,
    };
  }

  if (!editingId) {
    const exactDuplicate = existing.find(
      (item) =>
        item.status === input.status &&
        item.amount_minor === amountMinor &&
        collectionNameKey(item.name) === nameKey,
    );
    if (exactDuplicate) {
      return {
        ok: false,
        error: `A ${input.status} record for "${exactDuplicate.name}" with the same amount already exists.`,
      };
    }
  }

  return { ok: true, name: cleanName, amountMinor, status: input.status };
}

export function summarizeCollections(records: readonly CollectionEntry[]): CollectionSummary {
  let totalMinor = 0;
  let collectedMinor = 0;
  let pendingMinor = 0;
  let paidCount = 0;
  let pendingCount = 0;

  for (const record of records) {
    totalMinor += record.amount_minor;
    if (record.status === "paid") {
      collectedMinor += record.amount_minor;
      paidCount += 1;
    } else {
      pendingMinor += record.amount_minor;
      pendingCount += 1;
    }
  }

  return {
    totalMinor,
    collectedMinor,
    pendingMinor,
    totalCount: records.length,
    paidCount,
    pendingCount,
  };
}

export function filterCollections(
  records: readonly CollectionEntry[],
  filter: CollectionFilter,
): CollectionEntry[] {
  const filtered =
    filter === "all" ? [...records] : records.filter((record) => record.status === filter);

  return filtered.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "pending" ? -1 : 1;
    }
    return b.created_at.localeCompare(a.created_at) || a.name.localeCompare(b.name);
  });
}

export function formatMinorToInput(amountMinor: number): string {
  const whole = Math.floor(amountMinor / 100);
  const fraction = amountMinor % 100;
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}

export function formatCurrency(amountMinor: number, currency = DEFAULT_CURRENCY): string {
  const matched = SUPPORTED_CURRENCIES.find((item) => item.code === currency);
  const locale = matched?.locale ?? "en-IN";
  return new Intl.NumberFormat(locale, {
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

export function shiftLocalDate(dateKey: string, deltaDays: number): string {
  const [yearText = "0", monthText = "1", dayText = "1"] = dateKey.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText), 12);
  date.setDate(date.getDate() + deltaDays);
  return formatLocalDate(date);
}

export function monthKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthKeyToBudgetDate(monthKey: string): string {
  return `${monthKey.slice(0, 7)}-01`;
}

export function budgetDateToMonthKey(budgetMonth: string): string {
  return budgetMonth.slice(0, 7);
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

export function nextMonthKey(monthKey: string): string {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  const next = new Date(Number(yearText), Number(monthText), 1);
  return monthKeyFromDate(next);
}

export function monthLabel(monthKey: string): string {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(Number(yearText), Number(monthText) - 1, 1, 12),
  );
}

export function shortMonthLabel(monthKey: string): string {
  const [yearText = "0", monthText = "1"] = monthKey.split("-");
  return new Intl.DateTimeFormat("en-IN", { month: "short" }).format(
    new Date(Number(yearText), Number(monthText) - 1, 1, 12),
  );
}

export function friendlyDateLabel(dateKey: string, today: string): string {
  if (dateKey === today) return "Today";
  if (dateKey === shiftLocalDate(today, -1)) return "Yesterday";
  const [yearText = "0", monthText = "1", dayText = "1"] = dateKey.split("-");
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Number(yearText), Number(monthText) - 1, Number(dayText), 12));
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
    level:
      percentage >= 100
        ? "exceeded"
        : percentage >= BUDGET_WARNING_PERCENT
          ? "approaching"
          : "normal",
  };
}

export function summarizeByCategory(
  expenses: readonly ExpenseEntry[],
  categories: readonly CategoryEntry[],
  monthKey: string,
): CategoryBreakdownItem[] {
  const { start, end } = monthBounds(monthKey);
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
  const buckets = new Map<
    string,
    { categoryId: string | null; amountMinor: number; count: number }
  >();

  let totalMinor = 0;
  for (const expense of expenses) {
    if (expense.deleted_at || expense.spent_on < start || expense.spent_on > end) continue;
    const key = expense.category_id ?? "__uncategorized__";
    const existing = buckets.get(key);
    if (existing) {
      existing.amountMinor += expense.amount_minor;
      existing.count += 1;
    } else {
      buckets.set(key, {
        categoryId: expense.category_id,
        amountMinor: expense.amount_minor,
        count: 1,
      });
    }
    totalMinor += expense.amount_minor;
  }

  return Array.from(buckets.values())
    .map((bucket) => {
      const category = bucket.categoryId ? (categoryMap.get(bucket.categoryId) ?? null) : null;
      return {
        categoryId: bucket.categoryId,
        category,
        name: category?.name ?? "Uncategorized",
        iconKey: category?.icon_key ?? "shapes",
        colorKey: category?.color_key ?? "slate",
        amountMinor: bucket.amountMinor,
        count: bucket.count,
        percentage: totalMinor > 0 ? (bucket.amountMinor / totalMinor) * 100 : 0,
      };
    })
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export function summarizeByPaymentMethod(
  expenses: readonly ExpenseEntry[],
  monthKey: string,
): PaymentMethodBreakdownItem[] {
  const { start, end } = monthBounds(monthKey);
  const buckets = new Map<string, { amountMinor: number; count: number }>();

  let totalMinor = 0;
  for (const expense of expenses) {
    if (expense.deleted_at || expense.spent_on < start || expense.spent_on > end) continue;
    const method = expense.payment_method.trim() || "Other";
    const existing = buckets.get(method);
    if (existing) {
      existing.amountMinor += expense.amount_minor;
      existing.count += 1;
    } else {
      buckets.set(method, { amountMinor: expense.amount_minor, count: 1 });
    }
    totalMinor += expense.amount_minor;
  }

  return Array.from(buckets.entries())
    .map(([method, data]) => ({
      method,
      amountMinor: data.amountMinor,
      count: data.count,
      percentage: totalMinor > 0 ? (data.amountMinor / totalMinor) * 100 : 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export function filterExpenses(
  expenses: readonly ExpenseEntry[],
  categories: readonly CategoryEntry[],
  filters: ExpenseFilterOptions = {},
): ExpenseEntry[] {
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat.name.toLowerCase()]));
  const query = filters.searchQuery?.trim().toLowerCase() ?? "";
  const monthFilter =
    filters.monthKey && filters.monthKey !== "all" ? monthBounds(filters.monthKey) : null;

  const filtered = expenses.filter((expense) => {
    if (expense.deleted_at) return false;
    if (
      monthFilter &&
      (expense.spent_on < monthFilter.start || expense.spent_on > monthFilter.end)
    ) {
      return false;
    }
    if (filters.dateFrom && expense.spent_on < filters.dateFrom) return false;
    if (filters.dateTo && expense.spent_on > filters.dateTo) return false;

    if (filters.categoryId && filters.categoryId !== "all") {
      if (filters.categoryId === "uncategorized") {
        if (expense.category_id !== null) return false;
      } else if (expense.category_id !== filters.categoryId) {
        return false;
      }
    }

    if (filters.paymentMethod && filters.paymentMethod !== "all") {
      if (expense.payment_method !== filters.paymentMethod) return false;
    }

    if (query) {
      const categoryName = expense.category_id ? (categoryMap.get(expense.category_id) ?? "") : "";
      const haystack = `${expense.note} ${expense.payment_method} ${categoryName}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const sortBy = filters.sortBy ?? "date_desc";
  return [...filtered].sort((a, b) => {
    if (sortBy === "amount_desc") {
      return b.amount_minor - a.amount_minor || b.spent_on.localeCompare(a.spent_on);
    }
    if (sortBy === "amount_asc") {
      return a.amount_minor - b.amount_minor || b.spent_on.localeCompare(a.spent_on);
    }
    if (sortBy === "date_asc") {
      return a.spent_on.localeCompare(b.spent_on) || a.created_at.localeCompare(b.created_at);
    }
    return b.spent_on.localeCompare(a.spent_on) || b.created_at.localeCompare(a.created_at);
  });
}

export function groupExpensesByDate(
  expenses: readonly ExpenseEntry[],
  today: string,
): GroupedExpensesByDate[] {
  const groups = new Map<string, ExpenseEntry[]>();
  for (const expense of expenses) {
    if (expense.deleted_at) continue;
    const list = groups.get(expense.spent_on);
    if (list) list.push(expense);
    else groups.set(expense.spent_on, [expense]);
  }

  return Array.from(groups.entries()).map(([date, items]) => ({
    date,
    label: friendlyDateLabel(date, today),
    totalMinor: items.reduce((sum, item) => sum + item.amount_minor, 0),
    items,
  }));
}

export function evaluateBudgetAlerts(
  expenses: readonly ExpenseEntry[],
  categories: readonly CategoryEntry[],
  budgets: readonly BudgetEntry[],
  monthKey: string,
): {
  overallBudget: BudgetEntry | null;
  overallStatus: BudgetStatus | null;
  overallSpentMinor: number;
  categoryBudgets: Array<{
    budget: BudgetEntry;
    category: CategoryEntry | null;
    spentMinor: number;
    status: BudgetStatus;
  }>;
  alerts: BudgetAlertItem[];
} {
  const budgetDate = monthKeyToBudgetDate(monthKey);
  const { start, end } = monthBounds(monthKey);
  const monthBudgets = budgets.filter(
    (b) => budgetDateToMonthKey(b.budget_month) === budgetDateToMonthKey(budgetDate),
  );
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  let overallSpentMinor = 0;
  const spentByCategory = new Map<string, number>();

  for (const expense of expenses) {
    if (expense.deleted_at || expense.spent_on < start || expense.spent_on > end) continue;
    overallSpentMinor += expense.amount_minor;
    if (expense.category_id) {
      spentByCategory.set(
        expense.category_id,
        (spentByCategory.get(expense.category_id) ?? 0) + expense.amount_minor,
      );
    }
  }

  const overallBudget = monthBudgets.find((b) => b.category_id === null) ?? null;
  const overallStatus = overallBudget
    ? budgetStatus(overallSpentMinor, overallBudget.amount_minor)
    : null;

  const categoryBudgets = monthBudgets
    .filter((b) => b.category_id !== null)
    .map((budget) => {
      const spentMinor = budget.category_id ? (spentByCategory.get(budget.category_id) ?? 0) : 0;
      const category = budget.category_id ? (categoryMap.get(budget.category_id) ?? null) : null;
      return {
        budget,
        category,
        spentMinor,
        status: budgetStatus(spentMinor, budget.amount_minor),
      };
    })
    .sort((a, b) => b.status.percentage - a.status.percentage);

  const alerts: BudgetAlertItem[] = [];
  if (overallBudget && overallStatus && overallStatus.level !== "normal") {
    alerts.push({
      id: overallBudget.id,
      categoryId: null,
      label: "Overall monthly budget",
      spentMinor: overallSpentMinor,
      limitMinor: overallBudget.amount_minor,
      status: overallStatus,
    });
  }

  for (const item of categoryBudgets) {
    if (item.status.level !== "normal") {
      alerts.push({
        id: item.budget.id,
        categoryId: item.budget.category_id,
        label: item.category?.name ?? "Category budget",
        spentMinor: item.spentMinor,
        limitMinor: item.budget.amount_minor,
        status: item.status,
      });
    }
  }

  alerts.sort((a, b) => b.status.percentage - a.status.percentage);

  return { overallBudget, overallStatus, overallSpentMinor, categoryBudgets, alerts };
}

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const backupCategorySchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().nullable().optional().default(null),
  name: z.string().trim().min(1).max(48),
  icon_key: z.string().trim().min(1).max(40).default("shapes"),
  color_key: z.string().trim().min(1).max(40).default("mint"),
  created_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
});

const backupExpenseSchema = z.object({
  id: z.string().uuid(),
  amount_minor: z.number().int().positive().max(100_000_000_000),
  category_id: z.string().uuid().nullable().default(null),
  spent_on: z.string().regex(isoDateRegex, "Expense date must be YYYY-MM-DD"),
  payment_method: z.string().trim().min(1).max(48).default("Card"),
  note: z.string().max(500).default(""),
  created_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
  updated_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
  deleted_at: z.string().nullable().optional().default(null),
  user_id: z.string().optional().default("local"),
});

const backupBudgetSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().optional().default("local"),
  category_id: z.string().uuid().nullable().default(null),
  budget_month: z.string().regex(isoDateRegex, "Budget month must be YYYY-MM-DD"),
  amount_minor: z.number().int().positive().max(100_000_000_000),
  created_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
  updated_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
});

const backupCollectionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  amount_minor: z.number().int().positive().max(100_000_000_000),
  status: z.enum(["pending", "paid"]).default("pending"),
  created_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
  updated_at: z
    .string()
    .optional()
    .default(() => new Date().toISOString()),
});

export const backupPayloadSchema = z.object({
  app: z.string().optional(),
  version: z.literal(1),
  exported_at: z.string(),
  categories: z.array(backupCategorySchema),
  expenses: z.array(backupExpenseSchema),
  budgets: z.array(backupBudgetSchema),
  collections: z.array(backupCollectionSchema).optional(),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;

export function buildBackupPayload(data: {
  categories: readonly CategoryEntry[];
  expenses: readonly ExpenseEntry[];
  budgets: readonly BudgetEntry[];
  collections?: readonly CollectionEntry[];
}): BackupPayload {
  return {
    app: APP_NAME,
    version: 1,
    exported_at: new Date().toISOString(),
    categories: data.categories.filter((cat) => cat.user_id !== null),
    expenses: data.expenses.filter((exp) => !exp.deleted_at),
    budgets: [...data.budgets],
    ...(data.collections ? { collections: [...data.collections] } : {}),
  };
}

export function validateAndParseBackup(
  rawText: string,
): { ok: true; data: BackupPayload } | { ok: false; error: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON file. Choose an Expenses Tracker backup (.json)." };
  }

  const result = backupPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const location = firstIssue?.path.length ? `${firstIssue.path.join(".")}: ` : "";
    return {
      ok: false,
      error: `Backup validation failed (${location}${firstIssue?.message ?? "invalid format"}).`,
    };
  }

  return { ok: true, data: result.data };
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function expensesToCsv(
  expenses: readonly ExpenseEntry[],
  categories: readonly CategoryEntry[],
): string {
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat.name]));
  const header = ["Date", "Category", "Payment Method", "Amount", "Note"];
  const rows = expenses
    .filter((exp) => !exp.deleted_at)
    .map((exp) => [
      exp.spent_on,
      exp.category_id ? (categoryMap.get(exp.category_id) ?? "Uncategorized") : "Uncategorized",
      exp.payment_method,
      (exp.amount_minor / 100).toFixed(2),
      exp.note,
    ]);

  return [header, ...rows].map((row) => row.map(escapeCsvField).join(",")).join("\n");
}

function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

export function validateAndParseCsvImport(
  rawText: string,
  existingCategories: readonly CategoryEntry[],
  createId: () => string,
): { ok: true; data: BackupPayload } | { ok: false; error: string } {
  const rows = parseCsvRows(rawText);
  if (rows.length < 2) {
    return {
      ok: false,
      error: "CSV file must contain a header row and at least one expense row.",
    };
  }

  const headers = rows[0]!.map((h) => h.trim().toLowerCase());
  const dateIdx = headers.findIndex((h) => h === "date" || h === "spent_on" || h === "spent on");
  const amountIdx = headers.findIndex((h) => h === "amount" || h === "amount_minor");
  const categoryIdx = headers.findIndex((h) => h === "category");
  const paymentIdx = headers.findIndex(
    (h) => h === "payment method" || h === "payment_method" || h === "method",
  );
  const noteIdx = headers.findIndex((h) => h === "note" || h === "description" || h === "details");

  if (dateIdx === -1 || amountIdx === -1) {
    return {
      ok: false,
      error: 'CSV header must include at least "Date" and "Amount" columns.',
    };
  }

  const categoryByName = new Map<string, CategoryEntry>();
  for (const cat of existingCategories) {
    categoryByName.set(cat.name.trim().toLowerCase(), cat);
  }

  const newCategories: CategoryEntry[] = [];
  const expenses: ExpenseEntry[] = [];
  const now = new Date().toISOString();

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const cells = rows[rowIndex]!;
    const rawDate = (cells[dateIdx] ?? "").trim();
    if (!isoDateRegex.test(rawDate)) {
      return {
        ok: false,
        error: `Row ${rowIndex + 1}: invalid date "${rawDate}". Expected YYYY-MM-DD.`,
      };
    }

    const rawAmount = (cells[amountIdx] ?? "").trim().replace(/[₹$€£\s]/g, "");
    const amountMinor = parseAmountToMinorUnits(rawAmount);
    if (!amountMinor) {
      return {
        ok: false,
        error: `Row ${rowIndex + 1}: invalid amount "${cells[amountIdx] ?? ""}".`,
      };
    }

    const rawCategory = categoryIdx >= 0 ? (cells[categoryIdx] ?? "").trim() : "";
    let categoryId: string | null = null;
    if (rawCategory && rawCategory.toLowerCase() !== "uncategorized") {
      const normalized = rawCategory.toLowerCase();
      let matched = categoryByName.get(normalized);
      if (!matched) {
        matched = {
          id: createId(),
          user_id: "local",
          name: rawCategory.slice(0, 48),
          icon_key: "tag",
          color_key: "teal",
          created_at: now,
        };
        categoryByName.set(normalized, matched);
        newCategories.push(matched);
      }
      categoryId = matched.id;
    }

    const paymentMethod =
      paymentIdx >= 0 && (cells[paymentIdx] ?? "").trim()
        ? (cells[paymentIdx] ?? "").trim().slice(0, 48)
        : "Card";
    const note = noteIdx >= 0 ? (cells[noteIdx] ?? "").trim().slice(0, 500) : "";

    expenses.push({
      id: createId(),
      user_id: "local",
      amount_minor: amountMinor,
      category_id: categoryId,
      spent_on: rawDate,
      payment_method: paymentMethod,
      note,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });
  }

  return {
    ok: true,
    data: {
      app: APP_NAME,
      version: 1,
      exported_at: now,
      categories: newCategories,
      expenses,
      budgets: [],
    },
  };
}
