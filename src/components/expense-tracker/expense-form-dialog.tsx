import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  DEFAULT_CATEGORIES,
  PAYMENT_METHODS,
  formatLocalDate,
  formatMinorToInput,
  parseAmountToMinorUnits,
  shiftLocalDate,
  type CategoryEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";
import { CATEGORY_COLOR_MAP, CATEGORY_ICON_MAP, CategoryIconBadge } from "./category-meta";

export type ExpenseFormValues = {
  amountMinor: number;
  categoryId: string | null;
  spentOn: string;
  paymentMethod: string;
  note: string;
};

type ExpenseFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: readonly CategoryEntry[];
  editingExpense: ExpenseEntry | null;
  defaultDate: string;
  onSave: (values: ExpenseFormValues, keepOpen?: boolean) => void;
  onDelete?: (expense: ExpenseEntry) => void;
  onCreateCategory: (input: { name: string; iconKey: string; colorKey: string }) => CategoryEntry;
};

export function ExpenseFormDialog({
  open,
  onOpenChange,
  categories,
  editingExpense,
  defaultDate,
  onSave,
  onDelete,
  onCreateCategory,
}: ExpenseFormDialogProps) {
  const isMobile = useIsMobile();
  const today = formatLocalDate(new Date());
  const yesterday = shiftLocalDate(today, -1);

  const [amountInput, setAmountInput] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(DEFAULT_CATEGORIES[0]!.id);
  const [spentOn, setSpentOn] = useState(defaultDate || today);
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("tag");
  const [newCategoryColor, setNewCategoryColor] = useState("teal");

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAddingCategory(false);
    setNewCategoryName("");
    if (editingExpense) {
      setAmountInput(formatMinorToInput(editingExpense.amount_minor));
      setCategoryId(editingExpense.category_id);
      setSpentOn(editingExpense.spent_on);
      setPaymentMethod(editingExpense.payment_method || "Card");
      setNote(editingExpense.note);
    } else {
      setAmountInput("");
      setCategoryId(categories[0]?.id ?? null);
      setSpentOn(defaultDate || today);
      setPaymentMethod("UPI");
      setNote("");
    }
  }, [open, editingExpense, defaultDate, today, categories]);

  const handleQuickAddAmount = (delta: number) => {
    const current = parseAmountToMinorUnits(amountInput) ?? 0;
    setAmountInput(formatMinorToInput(current + delta * 100));
    setError(null);
  };

  const handleCreateInlineCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = onCreateCategory({
      name: trimmed.slice(0, 48),
      iconKey: newCategoryIcon,
      colorKey: newCategoryColor,
    });
    setCategoryId(created.id);
    setNewCategoryName("");
    setAddingCategory(false);
  };

  const submitForm = (keepOpen = false) => {
    const amountMinor = parseAmountToMinorUnits(amountInput);
    if (!amountMinor) {
      setError("Enter a valid amount greater than 0 (up to 2 decimal places).");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)) {
      setError("Pick a valid date.");
      return;
    }

    onSave(
      {
        amountMinor,
        categoryId,
        spentOn,
        paymentMethod: paymentMethod.trim() || "Card",
        note: note.trim(),
      },
      keepOpen,
    );

    if (keepOpen) {
      setAmountInput("");
      setNote("");
      setError(null);
    }
  };

  const formBody = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitForm(false);
      }}
      className="space-y-4 px-1 pb-2"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="expense-amount-input">Amount</Label>
          <div className="flex gap-1.5">
            {[50, 100, 500].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickAddAmount(preset)}
                className="rounded-full border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                +{preset}
              </button>
            ))}
          </div>
        </div>
        <Input
          id="expense-amount-input"
          type="text"
          inputMode="decimal"
          autoFocus
          placeholder="0.00"
          value={amountInput}
          onChange={(e) => {
            setAmountInput(e.target.value);
            if (error) setError(null);
          }}
          className="h-14 text-2xl font-semibold tracking-tight tabular-nums"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Category</Label>
          <button
            type="button"
            onClick={() => setAddingCategory((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            {addingCategory ? "Cancel" : "New category"}
          </button>
        </div>

        {addingCategory && (
          <div className="space-y-2.5 rounded-xl border bg-muted/40 p-3">
            <div className="flex gap-2">
              <Input
                placeholder="Category name (e.g. Subscriptions)"
                maxLength={48}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                onClick={handleCreateInlineCategory}
                disabled={!newCategoryName.trim()}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CATEGORY_ICON_MAP)
                .slice(0, 10)
                .map(([key, item]) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNewCategoryIcon(key)}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
                        newCategoryIcon === key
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
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CATEGORY_COLOR_MAP).map(([key, color]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setNewCategoryColor(key)}
                  className={cn(
                    "h-6 w-6 rounded-full border-2 transition-transform",
                    color.barClass,
                    newCategoryColor === key
                      ? "scale-110 border-foreground"
                      : "border-transparent opacity-75 hover:opacity-100",
                  )}
                  aria-label={color.label}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all",
                  active
                    ? "border-primary bg-primary/10 text-foreground shadow-xs"
                    : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <CategoryIconBadge iconKey={cat.icon_key} colorKey={cat.color_key} size="sm" />
                <span className="truncate">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="expense-date-input">Date</Label>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSpentOn(today)}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
                  spentOn === today
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSpentOn(yesterday)}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
                  spentOn === yesterday
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                Yesterday
              </button>
            </div>
          </div>
          <Input
            id="expense-date-input"
            type="date"
            value={spentOn}
            onChange={(e) => setSpentOn(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-note-input">Description</Label>
          <Input
            id="expense-note-input"
            type="text"
            placeholder="Coffee, metro, groceries..."
            maxLength={240}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Payment method</Label>
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_METHODS.map((method) => {
            const active = paymentMethod === method;
            return (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {method}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {editingExpense && onDelete ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              onDelete(editingExpense);
              onOpenChange(false);
            }}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Delete
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => submitForm(true)}
            className="text-xs"
          >
            Save & add another
          </Button>
        )}

        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{editingExpense ? "Update expense" : "Save expense"}</Button>
        </div>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh] px-4 pb-6">
          <DrawerHeader className="px-1 text-left">
            <DrawerTitle>{editingExpense ? "Edit Expense" : "Add Expense"}</DrawerTitle>
            <DrawerDescription>
              {editingExpense
                ? "Update amount, category, date, or note."
                : "Record a spend in seconds — works online or offline."}
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto">{formBody}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editingExpense ? "Edit Expense" : "Add Expense"}</DialogTitle>
          <DialogDescription>
            {editingExpense
              ? "Update amount, category, date, or note."
              : "Record a spend in seconds — works online or offline."}
          </DialogDescription>
        </DialogHeader>
        {formBody}
      </DialogContent>
    </Dialog>
  );
}
