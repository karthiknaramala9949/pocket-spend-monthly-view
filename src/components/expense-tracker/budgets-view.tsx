import { memo, useState } from "react";
import { AlertTriangle, CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  evaluateBudgetAlerts,
  formatCurrency,
  formatMinorToInput,
  monthLabel,
  parseAmountToMinorUnits,
  type BudgetEntry,
  type CategoryEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";
import { CATEGORY_COLOR_MAP, CATEGORY_ICON_MAP, CategoryIconBadge } from "./category-meta";

type BudgetsViewProps = {
  expenses: readonly ExpenseEntry[];
  categories: readonly CategoryEntry[];
  budgets: readonly BudgetEntry[];
  monthKey: string;
  currency: string;
  onSaveBudget: (categoryId: string | null, amountMinor: number) => void;
  onDeleteBudget: (budget: BudgetEntry) => void;
  onCreateCategory: (input: { name: string; iconKey: string; colorKey: string }) => CategoryEntry;
  onUpdateCategory: (
    category: CategoryEntry,
    updates: { name: string; iconKey: string; colorKey: string },
  ) => void;
  onDeleteCategory: (category: CategoryEntry) => void;
};

export const BudgetsView = memo(function BudgetsView({
  expenses,
  categories,
  budgets,
  monthKey,
  currency,
  onSaveBudget,
  onDeleteBudget,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}: BudgetsViewProps) {
  const budgetSummary = evaluateBudgetAlerts(expenses, categories, budgets, monthKey);

  const [overallInput, setOverallInput] = useState(
    budgetSummary.overallBudget ? formatMinorToInput(budgetSummary.overallBudget.amount_minor) : "",
  );
  const [editingOverall, setEditingOverall] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(categories[0]?.id ?? "");
  const [categoryBudgetInput, setCategoryBudgetInput] = useState("");
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const [categoryName, setCategoryName] = useState("");
  const [categoryIcon, setCategoryIcon] = useState("tag");
  const [categoryColor, setCategoryColor] = useState("teal");
  const [editingCategory, setEditingCategory] = useState<CategoryEntry | null>(null);

  const handleSaveOverall = (event: React.FormEvent) => {
    event.preventDefault();
    const amountMinor = parseAmountToMinorUnits(overallInput);
    if (!amountMinor) {
      setBudgetError("Enter a valid monthly budget greater than 0.");
      return;
    }
    setBudgetError(null);
    onSaveBudget(null, amountMinor);
    setEditingOverall(false);
  };

  const handleSaveCategoryBudget = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedCategoryId) return;
    const amountMinor = parseAmountToMinorUnits(categoryBudgetInput);
    if (!amountMinor) {
      setBudgetError("Enter a valid category budget greater than 0.");
      return;
    }
    setBudgetError(null);
    onSaveBudget(selectedCategoryId, amountMinor);
    setCategoryBudgetInput("");
  };

  const handleSubmitCategory = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = categoryName.trim();
    if (!trimmed) return;
    if (editingCategory) {
      onUpdateCategory(editingCategory, {
        name: trimmed.slice(0, 48),
        iconKey: categoryIcon,
        colorKey: categoryColor,
      });
      setEditingCategory(null);
    } else {
      onCreateCategory({
        name: trimmed.slice(0, 48),
        iconKey: categoryIcon,
        colorKey: categoryColor,
      });
    }
    setCategoryName("");
  };

  const customCategories = categories.filter((c) => c.user_id !== null);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {budgetError && (
        <p className="rounded-xl bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
          {budgetError}
        </p>
      )}

      {/* Overall monthly budget */}
      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Overall Monthly Budget · {monthLabel(monthKey)}
              </CardTitle>
              <CardDescription>
                Triggers alerts at 80% (approaching) and 100% (exceeded).
              </CardDescription>
            </div>
            {budgetSummary.overallBudget && !editingOverall && (
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  className="h-9 sm:h-8"
                  variant="outline"
                  onClick={() => {
                    setOverallInput(formatMinorToInput(budgetSummary.overallBudget!.amount_minor));
                    setEditingOverall(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-9 text-destructive hover:text-destructive sm:h-8"
                  onClick={() => onDeleteBudget(budgetSummary.overallBudget!)}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
          {budgetSummary.overallBudget && budgetSummary.overallStatus && !editingOverall ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xl font-bold tabular-nums sm:text-2xl">
                  {formatCurrency(budgetSummary.overallSpentMinor, currency)}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    of {formatCurrency(budgetSummary.overallBudget.amount_minor, currency)}
                  </span>
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    budgetSummary.overallStatus.level === "exceeded"
                      ? "bg-destructive/12 text-destructive"
                      : budgetSummary.overallStatus.level === "approaching"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                  )}
                >
                  {budgetSummary.overallStatus.level === "normal" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {Math.round(budgetSummary.overallStatus.percentage)}% used
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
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
              <p className="text-xs text-muted-foreground">
                {budgetSummary.overallStatus.level === "exceeded"
                  ? `Exceeded by ${formatCurrency(
                      budgetSummary.overallSpentMinor - budgetSummary.overallBudget.amount_minor,
                      currency,
                    )}`
                  : `${formatCurrency(budgetSummary.overallStatus.remainingMinor, currency)} remaining for ${monthLabel(monthKey)}`}
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSaveOverall}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="overall-budget-input">Monthly limit</Label>
                <Input
                  id="overall-budget-input"
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="done"
                  placeholder="e.g. 25000"
                  value={overallInput}
                  onChange={(e) => setOverallInput(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="h-10 flex-1 sm:h-9 sm:flex-none">
                  Save overall budget
                </Button>
                {editingOverall && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 sm:h-9"
                    onClick={() => setEditingOverall(false)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Per-category budgets */}
      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
          <CardTitle className="text-base">Category Budgets · {monthLabel(monthKey)}</CardTitle>
          <CardDescription>
            Set limits for specific categories to catch overspending early.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
          <form
            onSubmit={handleSaveCategoryBudget}
            className="grid grid-cols-1 gap-2.5 rounded-xl border bg-muted/30 p-3 sm:grid-cols-[1fr_160px_auto]"
          >
            <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              placeholder="Limit amount"
              value={categoryBudgetInput}
              onChange={(e) => setCategoryBudgetInput(e.target.value)}
            />
            <Button type="submit" className="h-10 w-full sm:h-9 sm:w-auto">
              <Plus className="mr-1.5 h-4 w-4" />
              Set Limit
            </Button>
          </form>

          {budgetSummary.categoryBudgets.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No category budgets configured for {monthLabel(monthKey)} yet.
            </p>
          ) : (
            <div className="space-y-3">
              {budgetSummary.categoryBudgets.map(({ budget, category, spentMinor, status }) => (
                <div key={budget.id} className="space-y-2 rounded-xl border p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CategoryIconBadge
                        iconKey={category?.icon_key ?? "shapes"}
                        colorKey={category?.color_key ?? "slate"}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {category?.name ?? "Category"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground tabular-nums">
                          {formatCurrency(spentMinor, currency)} /{" "}
                          {formatCurrency(budget.amount_minor, currency)} (
                          {Math.round(status.percentage)}%)
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          status.level === "exceeded"
                            ? "bg-destructive/12 text-destructive"
                            : status.level === "approaching"
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                        )}
                      >
                        {status.level === "exceeded"
                          ? "Exceeded"
                          : status.level === "approaching"
                            ? "80%+ Alert"
                            : "On track"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          if (budget.category_id) setSelectedCategoryId(budget.category_id);
                          setCategoryBudgetInput(formatMinorToInput(budget.amount_minor));
                        }}
                        aria-label="Edit category budget"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                        onClick={() => onDeleteBudget(budget)}
                        aria-label="Delete category budget"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        status.level === "exceeded"
                          ? "bg-destructive"
                          : status.level === "approaching"
                            ? "bg-amber-500"
                            : "bg-primary",
                      )}
                      style={{ width: `${status.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Custom Categories Manager */}
      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
          <CardTitle className="text-base">Custom Categories</CardTitle>
          <CardDescription>
            Standard categories are built in. Add your own categories for recurring needs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
          <form
            onSubmit={handleSubmitCategory}
            className="space-y-3 rounded-xl border bg-muted/30 p-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Category name (e.g. Subscriptions, Rent)"
                maxLength={48}
                enterKeyHint="done"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="min-w-0 flex-1"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  className="h-10 flex-1 sm:h-9 sm:flex-none"
                  disabled={!categoryName.trim()}
                >
                  {editingCategory ? "Update category" : "Add category"}
                </Button>
                {editingCategory && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 sm:h-9"
                    onClick={() => {
                      setEditingCategory(null);
                      setCategoryName("");
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_ICON_MAP).map(([key, item]) => {
                const Icon = item.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryIcon(key)}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl border transition-colors md:h-8 md:w-8",
                      categoryIcon === key
                        ? "border-primary bg-primary/15 text-primary"
                        : "bg-background text-muted-foreground hover:text-foreground",
                    )}
                    title={item.label}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_COLOR_MAP).map(([key, color]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryColor(key)}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform",
                    color.barClass,
                    categoryColor === key
                      ? "scale-110 border-foreground"
                      : "border-transparent opacity-75 hover:opacity-100",
                  )}
                  aria-label={color.label}
                />
              ))}
            </div>
          </form>

          {customCategories.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground">
              No custom categories yet. Create one above whenever you need a dedicated bucket.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CategoryIconBadge iconKey={cat.icon_key} colorKey={cat.color_key} size="sm" />
                    <span className="truncate text-sm font-medium">{cat.name}</span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setEditingCategory(cat);
                        setCategoryName(cat.name);
                        setCategoryIcon(cat.icon_key);
                        setCategoryColor(cat.color_key);
                      }}
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      onClick={() => onDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
});
