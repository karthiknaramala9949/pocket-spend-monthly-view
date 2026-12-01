import { memo, useMemo, useState } from "react";
import { Plus, RotateCcw, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PAYMENT_METHODS,
  filterExpenses,
  formatCurrency,
  groupExpensesByDate,
  monthLabel,
  type CategoryEntry,
  type ExpenseEntry,
  type ExpenseSortBy,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";
import { CategoryIconBadge } from "./category-meta";

type TransactionsViewProps = {
  expenses: readonly ExpenseEntry[];
  categories: readonly CategoryEntry[];
  monthKey: string;
  today: string;
  currency: string;
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseEntry) => void;
  onDeleteExpense: (expense: ExpenseEntry) => void;
};

export const TransactionsView = memo(function TransactionsView({
  expenses,
  categories,
  monthKey,
  today,
  currency,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [scopePeriod, setScopePeriod] = useState<"month" | "all">("month");
  const [sortBy, setSortBy] = useState<ExpenseSortBy>("date_desc");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const categoryMap = useMemo(() => new Map(categories.map((cat) => [cat.id, cat])), [categories]);

  const paymentOptions = useMemo(() => {
    const set = new Set<string>(PAYMENT_METHODS);
    for (const exp of expenses) {
      if (!exp.deleted_at && exp.payment_method.trim()) {
        set.add(exp.payment_method.trim());
      }
    }
    return Array.from(set);
  }, [expenses]);

  const filtered = useMemo(
    () =>
      filterExpenses(expenses, categories, {
        searchQuery,
        categoryId: categoryFilter,
        paymentMethod: paymentFilter,
        monthKey: scopePeriod === "month" ? monthKey : "all",
        sortBy,
      }),
    [
      expenses,
      categories,
      searchQuery,
      categoryFilter,
      paymentFilter,
      scopePeriod,
      monthKey,
      sortBy,
    ],
  );

  const grouped = useMemo(() => groupExpensesByDate(filtered, today), [filtered, today]);
  const totalMinor = useMemo(
    () => filtered.reduce((sum, item) => sum + item.amount_minor, 0),
    [filtered],
  );

  const activeSelectFiltersCount =
    (categoryFilter !== "all" ? 1 : 0) +
    (paymentFilter !== "all" ? 1 : 0) +
    (sortBy !== "date_desc" ? 1 : 0);

  const hasActiveFilters =
    searchQuery.trim() !== "" || scopePeriod !== "month" || activeSelectFiltersCount > 0;

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setScopePeriod("month");
    setSortBy("date_desc");
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                enterKeyHint="search"
                placeholder="Search note, category, method..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Button
              type="button"
              variant={mobileFiltersOpen || activeSelectFiltersCount > 0 ? "secondary" : "outline"}
              className="h-10 shrink-0 px-3 sm:hidden"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              aria-label="Toggle transaction filters"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {activeSelectFiltersCount > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {activeSelectFiltersCount}
                </span>
              )}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              className="h-9 flex-1 sm:h-8 sm:flex-none"
              variant={scopePeriod === "month" ? "default" : "outline"}
              onClick={() => setScopePeriod("month")}
            >
              {monthLabel(monthKey).split(" ")[0]}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 flex-1 sm:h-8 sm:flex-none"
              variant={scopePeriod === "all" ? "default" : "outline"}
              onClick={() => setScopePeriod("all")}
            >
              All time
            </Button>
          </div>

          <div
            className={cn(
              "grid grid-cols-1 gap-2 sm:grid sm:grid-cols-3",
              mobileFiltersOpen ? "grid" : "hidden",
            )}
          >
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
                <SelectItem value="uncategorized">Uncategorized</SelectItem>
              </SelectContent>
            </Select>

            <Select value={paymentFilter} onValueChange={setPaymentFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All payment methods" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payment methods</SelectItem>
                {paymentOptions.map((method) => (
                  <SelectItem key={method} value={method}>
                    {method}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as ExpenseSortBy)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date_desc">Newest first</SelectItem>
                <SelectItem value="date_asc">Oldest first</SelectItem>
                <SelectItem value="amount_desc">Highest amount</SelectItem>
                <SelectItem value="amount_asc">Lowest amount</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs text-muted-foreground">
            <span>
              <strong className="text-foreground">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "entry" : "entries"} ·{" "}
              <strong className="text-foreground tabular-nums">
                {formatCurrency(totalMinor, currency)}
              </strong>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-7 items-center gap-1 rounded-md px-1.5 font-medium text-primary hover:bg-primary/10"
              >
                <RotateCcw className="h-3 w-3" />
                Reset filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {grouped.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-sm font-medium">
              {hasActiveFilters
                ? "No transactions match these filters"
                : `No expenses in ${monthLabel(monthKey)}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilters
                ? "Try clearing search or switching to All time."
                : "Tap Add Expense to log your first transaction."}
            </p>
            {hasActiveFilters ? (
              <Button className="h-10 sm:h-9" variant="outline" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : (
              <Button className="h-10 sm:h-9" onClick={onAddExpense}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Expense
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {grouped.map((group) => (
            <Card key={group.date} className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b bg-muted/35 px-3.5 py-2 text-xs font-semibold sm:px-4">
                <span className="truncate">{group.label}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatCurrency(group.totalMinor, currency)}
                </span>
              </div>
              <div className="divide-y">
                {group.items.map((expense) => {
                  const category = expense.category_id
                    ? (categoryMap.get(expense.category_id) ?? null)
                    : null;
                  return (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 transition-colors active:bg-muted/50 hover:bg-muted/25 sm:px-4"
                    >
                      <button
                        type="button"
                        onClick={() => onEditExpense(expense)}
                        className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 text-left sm:gap-3"
                      >
                        <CategoryIconBadge
                          iconKey={category?.icon_key ?? "shapes"}
                          colorKey={category?.color_key ?? "slate"}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-medium">
                              {expense.note || category?.name || "Uncategorized"}
                            </p>
                            <span className="shrink-0 text-sm font-semibold tabular-nums">
                              {formatCurrency(expense.amount_minor, currency)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="truncate">{category?.name ?? "Uncategorized"}</span>
                            <span>·</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                              {expense.payment_method}
                            </span>
                          </div>
                        </div>
                      </button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
                        onClick={() => onDeleteExpense(expense)}
                        aria-label="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
});
