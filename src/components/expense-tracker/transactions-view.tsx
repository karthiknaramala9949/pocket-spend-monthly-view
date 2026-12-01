import { useMemo, useState } from "react";
import { Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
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

export function TransactionsView({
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

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    paymentFilter !== "all" ||
    scopePeriod !== "month" ||
    sortBy !== "date_desc";

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setScopePeriod("month");
    setSortBy("date_desc");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search note, category, or method..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={scopePeriod === "month" ? "default" : "outline"}
                onClick={() => setScopePeriod("month")}
              >
                {monthLabel(monthKey).split(" ")[0]}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={scopePeriod === "all" ? "default" : "outline"}
                onClick={() => setScopePeriod("all")}
              >
                All time
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
              Showing <strong className="text-foreground">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "transaction" : "transactions"} · Total{" "}
              <strong className="text-foreground tabular-nums">
                {formatCurrency(totalMinor, currency)}
              </strong>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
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
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : (
              <Button size="sm" onClick={onAddExpense}>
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
              <div className="flex items-center justify-between border-b bg-muted/35 px-4 py-2 text-xs font-semibold">
                <span>{group.label}</span>
                <span className="tabular-nums text-muted-foreground">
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
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/25"
                    >
                      <button
                        type="button"
                        onClick={() => onEditExpense(expense)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <CategoryIconBadge
                          iconKey={category?.icon_key ?? "shapes"}
                          colorKey={category?.color_key ?? "slate"}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {expense.note || category?.name || "Uncategorized"}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{category?.name ?? "Uncategorized"}</span>
                            <span>·</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                              {expense.payment_method}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="mr-1 text-sm font-semibold tabular-nums">
                          {formatCurrency(expense.amount_minor, currency)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => onEditExpense(expense)}
                          aria-label="Edit expense"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => onDeleteExpense(expense)}
                          aria-label="Delete expense"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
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
}
