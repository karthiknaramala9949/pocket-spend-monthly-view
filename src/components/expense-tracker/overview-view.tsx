import { memo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  evaluateBudgetAlerts,
  formatCurrency,
  friendlyDateLabel,
  monthBounds,
  monthLabel,
  summarizeByCategory,
  summarizeExpenses,
  type BudgetEntry,
  type CategoryEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";
import { CategoryIconBadge, getCategoryColor } from "./category-meta";

type OverviewViewProps = {
  expenses: readonly ExpenseEntry[];
  categories: readonly CategoryEntry[];
  budgets: readonly BudgetEntry[];
  monthKey: string;
  today: string;
  currency: string;
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseEntry) => void;
  onNavigateTab: (tab: "overview" | "transactions" | "insights" | "budgets") => void;
};

export const OverviewView = memo(function OverviewView({
  expenses,
  categories,
  budgets,
  monthKey,
  today,
  currency,
  onAddExpense,
  onEditExpense,
  onNavigateTab,
}: OverviewViewProps) {
  const summary = summarizeExpenses(expenses, monthKey, today);
  const categoryBreakdown = summarizeByCategory(expenses, categories, monthKey);
  const budgetSummary = evaluateBudgetAlerts(expenses, categories, budgets, monthKey);

  const { start, end } = monthBounds(monthKey);
  const monthExpenses = expenses
    .filter((e) => !e.deleted_at && e.spent_on >= start && e.spent_on <= end)
    .sort(
      (a, b) => b.spent_on.localeCompare(a.spent_on) || b.created_at.localeCompare(a.created_at),
    );

  const recentExpenses = monthExpenses.slice(0, 6);
  const topCategories = categoryBreakdown.slice(0, 5);
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  const deltaMinor = summary.monthTotalMinor - summary.previousMonthTotalMinor;
  const deltaPercent =
    summary.previousMonthTotalMinor > 0
      ? Math.round((deltaMinor / summary.previousMonthTotalMinor) * 100)
      : null;

  const isCurrentMonth = today.slice(0, 7) === monthKey;
  const daysElapsed = isCurrentMonth
    ? Math.max(Number(today.slice(8, 10)), 1)
    : Number(end.slice(8, 10));
  const dailyAvgMinor = Math.round(summary.monthTotalMinor / daysElapsed);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Hero monthly card */}
      <Card className="overflow-hidden border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card shadow-sm">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
                {monthLabel(monthKey)} Spend
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                <h2 className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                  {formatCurrency(summary.monthTotalMinor, currency)}
                </h2>
                {deltaPercent !== null && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      deltaMinor > 0
                        ? "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                        : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                    )}
                  >
                    {deltaMinor > 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {deltaPercent > 0 ? `+${deltaPercent}%` : `${deltaPercent}%`} vs last month
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Daily average:{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(dailyAvgMinor, currency)}
                </span>
                /day · {monthExpenses.length} {monthExpenses.length === 1 ? "expense" : "expenses"}
              </p>
            </div>

            <Button onClick={onAddExpense} className="hidden shadow-xs md:inline-flex">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Expense
            </Button>
          </div>

          {/* Overall Budget strip */}
          <div className="mt-4 rounded-xl border bg-background/80 p-3 backdrop-blur-xs sm:mt-5 sm:p-3.5">
            {budgetSummary.overallBudget && budgetSummary.overallStatus ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">
                    Monthly Budget ({Math.round(budgetSummary.overallStatus.percentage)}% used)
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {budgetSummary.overallStatus.level === "exceeded" ? (
                      <span className="font-semibold text-destructive">
                        Over by{" "}
                        {formatCurrency(
                          budgetSummary.overallSpentMinor -
                            budgetSummary.overallBudget.amount_minor,
                          currency,
                        )}
                      </span>
                    ) : (
                      <span>
                        <strong className="text-foreground">
                          {formatCurrency(budgetSummary.overallStatus.remainingMinor, currency)}
                        </strong>{" "}
                        left of {formatCurrency(budgetSummary.overallBudget.amount_minor, currency)}
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      budgetSummary.overallStatus.level === "exceeded"
                        ? "bg-destructive"
                        : budgetSummary.overallStatus.level === "approaching"
                          ? "bg-amber-500"
                          : "bg-primary",
                    )}
                    style={{ width: `${budgetSummary.overallStatus.progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                  <Wallet className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">
                    No monthly budget set for {monthLabel(monthKey)}.
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 sm:h-8"
                  onClick={() => onNavigateTab("budgets")}
                >
                  Set monthly budget
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Budget Warnings Banner */}
      {budgetSummary.alerts.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigateTab("budgets")}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-left transition-colors active:scale-[0.99] hover:bg-amber-500/15"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0 space-y-0.5 text-xs">
              <p className="font-semibold text-foreground">
                {budgetSummary.alerts.some((a) => a.status.level === "exceeded")
                  ? "Budget limit exceeded"
                  : "Approaching budget limit (80%+)"}
              </p>
              <p className="truncate text-muted-foreground">
                {budgetSummary.alerts
                  .slice(0, 3)
                  .map((alert) => `${alert.label} (${Math.round(alert.status.percentage)}%)`)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <span className="shrink-0 text-xs font-semibold text-primary">Review</span>
        </button>
      )}

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">Today</p>
            <p className="mt-1 truncate text-base font-bold tabular-nums sm:text-xl">
              {formatCurrency(summary.todayTotalMinor, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">This Week</p>
            <p className="mt-1 truncate text-base font-bold tabular-nums sm:text-xl">
              {formatCurrency(summary.weekTotalMinor, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">Last Month</p>
            <p className="mt-1 truncate text-base font-bold tabular-nums sm:text-xl">
              {formatCurrency(summary.previousMonthTotalMinor, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
              {monthKey.slice(0, 4)} Total
            </p>
            <p className="mt-1 truncate text-base font-bold tabular-nums sm:text-xl">
              {formatCurrency(summary.yearTotalMinor, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category breakdown + Recent expenses */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between px-4 pt-4 pb-2.5 sm:px-6 sm:pt-5 sm:pb-3">
            <CardTitle className="text-base">Highest Categories</CardTitle>
            <button
              type="button"
              onClick={() => onNavigateTab("insights")}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-primary hover:bg-primary/10"
            >
              Insights
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
            {topCategories.length === 0 ? (
              <div className="py-7 text-center text-sm text-muted-foreground">
                No expenses recorded for {monthLabel(monthKey)} yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {topCategories.map((item) => {
                  const color = getCategoryColor(item.colorKey);
                  return (
                    <div key={item.categoryId ?? "uncategorized"} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CategoryIconBadge
                            iconKey={item.iconKey}
                            colorKey={item.colorKey}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{item.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {item.count} {item.count === 1 ? "entry" : "entries"} ·{" "}
                              {Math.round(item.percentage)}%
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {formatCurrency(item.amountMinor, currency)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", color.barClass)}
                          style={{ width: `${Math.min(item.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between px-4 pt-4 pb-2.5 sm:px-6 sm:pt-5 sm:pb-3">
            <CardTitle className="text-base">Recent Expenses</CardTitle>
            <button
              type="button"
              onClick={() => onNavigateTab("transactions")}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-primary hover:bg-primary/10"
            >
              See all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
            {recentExpenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-7 text-center">
                <CalendarDays className="h-8 w-8 text-muted-foreground/60" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Start tracking your daily spends</p>
                  <p className="text-xs text-muted-foreground">
                    Add your first expense to see totals, category trends, and budgets.
                  </p>
                </div>
                <Button className="h-10 sm:h-9" onClick={onAddExpense}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Expense
                </Button>
              </div>
            ) : (
              <div className="-mx-2 divide-y">
                {recentExpenses.map((expense) => {
                  const category = expense.category_id
                    ? (categoryMap.get(expense.category_id) ?? null)
                    : null;
                  return (
                    <button
                      key={expense.id}
                      type="button"
                      onClick={() => onEditExpense(expense)}
                      className="flex min-h-13 w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition-colors active:bg-muted/70 hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CategoryIconBadge
                          iconKey={category?.icon_key ?? "shapes"}
                          colorKey={category?.color_key ?? "slate"}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {expense.note || category?.name || "Uncategorized"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {category?.name ?? "Uncategorized"} ·{" "}
                            {friendlyDateLabel(expense.spent_on, today)} · {expense.payment_method}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {formatCurrency(expense.amount_minor, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
});
