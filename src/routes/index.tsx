import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  HandCoins,
  HardDrive,
  LayoutDashboard,
  ListOrdered,
  Moon,
  PiggyBank,
  Plus,
  Settings,
  Share,
  Sun,
  X,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BudgetsView } from "@/components/expense-tracker/budgets-view";
import {
  CollectionFormDialog,
  type CollectionFormValues,
} from "@/components/expense-tracker/collection-form-dialog";
import { CollectionsView } from "@/components/expense-tracker/collections-view";
import {
  ExpenseFormDialog,
  type ExpenseFormValues,
} from "@/components/expense-tracker/expense-form-dialog";
import { OverviewView } from "@/components/expense-tracker/overview-view";
import { SettingsBackupDialog } from "@/components/expense-tracker/settings-backup-dialog";
import { TransactionsView } from "@/components/expense-tracker/transactions-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  APP_NAME,
  evaluateBudgetAlerts,
  formatLocalDate,
  formatMinorToInput,
  monthKeyFromDate,
  monthKeyToBudgetDate,
  monthLabel,
  nextMonthKey,
  previousMonthKey,
  validateCollectionInput,
  type BackupPayload,
  type BudgetEntry,
  type CategoryEntry,
  type CollectionEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";
import {
  buildRestoredLocalData,
  createDefaultLocalData,
  deleteBudgetFromDb,
  deleteCategoryFromDb,
  deleteCollectionFromDb,
  deleteExpenseFromDb,
  dismissInstallBanner,
  ensurePersistentStorage,
  generateUuid,
  isInstallBannerDismissed,
  loadLocalDatabase,
  putBudgetInDb,
  putCategoryInDb,
  putCollectionInDb,
  putExpenseInDb,
  replaceAllDataInDb,
  savePreferencesInDb,
  type AppPreferences,
  type LocalWorkspaceData,
} from "@/lib/local-db";
import { applyThemePreference, usePwaInstall } from "@/lib/pwa";
import { cn } from "@/lib/utils";

const InsightsView = lazy(() =>
  import("@/components/expense-tracker/insights-view").then((m) => ({
    default: m.InsightsView,
  })),
);

type ActiveTab = "overview" | "transactions" | "collect" | "insights" | "budgets";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: APP_NAME },
      {
        name: "description",
        content:
          "Private offline-first personal expense tracker stored locally on your device with budgets, insights, and JSON/CSV backup.",
      },
    ],
  }),
  component: ExpensesTrackerPage,
});

function InsightsSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading insights">
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function ExpensesTrackerPage() {
  const [hydrated, setHydrated] = useState(false);
  const [today, setToday] = useState(() => formatLocalDate(new Date()));
  const [monthKey, setMonthKey] = useState(() => monthKeyFromDate(new Date()));
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");

  const [data, setData] = useState<LocalWorkspaceData>(() => createDefaultLocalData());
  const [storagePersisted, setStoragePersisted] = useState(false);
  const [storageUsageBytes, setStorageUsageBytes] = useState<number | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(true);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<CollectionEntry | null>(null);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);

  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstall();

  useEffect(() => {
    const localToday = formatLocalDate(new Date());
    setToday(localToday);
    setMonthKey(localToday.slice(0, 7));
    setBannerDismissed(isInstallBannerDismissed());

    // Handle PWA home-screen shortcut (?action=add)
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "add") {
      setExpenseModalOpen(true);
    }

    let mounted = true;
    loadLocalDatabase()
      .then((loaded) => {
        if (!mounted) return;
        setData(loaded);
        applyThemePreference(loaded.preferences.theme);
        setHydrated(true);
      })
      .catch((error) => {
        console.error("[LocalDB] Failed to initialize:", error);
        if (mounted) setHydrated(true);
      });

    ensurePersistentStorage()
      .then((info) => {
        if (!mounted) return;
        setStoragePersisted(info.persisted);
        setStorageUsageBytes(info.usageBytes);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || data.preferences.theme !== "system" || typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyThemePreference("system");
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [hydrated, data.preferences.theme]);

  const updatePreferences = useCallback((next: AppPreferences) => {
    setData((prev) => ({ ...prev, preferences: next }));
    applyThemePreference(next.theme);
    void savePreferencesInDb(next);
  }, []);

  const toggleQuickTheme = useCallback(() => {
    const isCurrentlyDark =
      typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    updatePreferences({ ...data.preferences, theme: isCurrentlyDark ? "light" : "dark" });
  }, [data.preferences, updatePreferences]);

  const checkBudgetThresholdsAfterChange = (
    nextExpenses: readonly ExpenseEntry[],
    nextCategories: readonly CategoryEntry[],
    nextBudgets: readonly BudgetEntry[],
    targetMonthKey: string,
  ) => {
    const evaluation = evaluateBudgetAlerts(
      nextExpenses,
      nextCategories,
      nextBudgets,
      targetMonthKey,
    );
    const exceeded = evaluation.alerts.filter((a) => a.status.level === "exceeded");
    const approaching = evaluation.alerts.filter((a) => a.status.level === "approaching");
    if (exceeded.length > 0) {
      toast.error(
        `Budget exceeded: ${exceeded.map((a) => `${a.label} (${Math.round(a.status.percentage)}%)`).join(", ")}`,
      );
    } else if (approaching.length > 0) {
      toast.warning(
        `Approaching budget limit: ${approaching.map((a) => `${a.label} (${Math.round(a.status.percentage)}%)`).join(", ")}`,
      );
    }
  };

  const handleOpenAddExpense = useCallback(() => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  }, []);

  const handleOpenEditExpense = useCallback((expense: ExpenseEntry) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  }, []);

  const handleSaveExpense = (values: ExpenseFormValues, keepOpen = false) => {
    const now = new Date().toISOString();
    const entry: ExpenseEntry = editingExpense
      ? {
          ...editingExpense,
          amount_minor: values.amountMinor,
          category_id: values.categoryId,
          spent_on: values.spentOn,
          payment_method: values.paymentMethod,
          note: values.note,
          updated_at: now,
        }
      : {
          id: generateUuid(),
          user_id: "local",
          amount_minor: values.amountMinor,
          category_id: values.categoryId,
          spent_on: values.spentOn,
          payment_method: values.paymentMethod,
          note: values.note,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        };

    const nextExpenses = editingExpense
      ? data.expenses.map((item) => (item.id === entry.id ? entry : item))
      : [entry, ...data.expenses];

    setData((prev) => ({ ...prev, expenses: nextExpenses }));
    void putExpenseInDb(entry);

    toast.success(editingExpense ? "Expense updated" : "Expense saved to device");
    checkBudgetThresholdsAfterChange(
      nextExpenses,
      data.categories,
      data.budgets,
      values.spentOn.slice(0, 7),
    );

    if (!keepOpen) {
      setExpenseModalOpen(false);
      setEditingExpense(null);
    }
  };

  const handleDeleteExpense = useCallback((expense: ExpenseEntry) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== expense.id),
    }));
    void deleteExpenseFromDb(expense.id);

    toast("Expense deleted", {
      action: {
        label: "Undo",
        onClick: () => {
          const restored: ExpenseEntry = {
            ...expense,
            deleted_at: null,
            updated_at: new Date().toISOString(),
          };
          setData((prev) => ({
            ...prev,
            expenses: [restored, ...prev.expenses],
          }));
          void putExpenseInDb(restored);
        },
      },
    });
  }, []);

  const handleCreateCategory = useCallback(
    (input: { name: string; iconKey: string; colorKey: string }): CategoryEntry => {
      const created: CategoryEntry = {
        id: generateUuid(),
        user_id: "local",
        name: input.name,
        icon_key: input.iconKey,
        color_key: input.colorKey,
        created_at: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        categories: [...prev.categories, created],
      }));
      void putCategoryInDb(created);
      toast.success(`Category "${created.name}" added`);
      return created;
    },
    [],
  );

  const handleUpdateCategory = useCallback(
    (category: CategoryEntry, updates: { name: string; iconKey: string; colorKey: string }) => {
      const updated: CategoryEntry = {
        ...category,
        name: updates.name,
        icon_key: updates.iconKey,
        color_key: updates.colorKey,
      };
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((item) => (item.id === updated.id ? updated : item)),
      }));
      void putCategoryInDb(updated);
      toast.success(`Category "${updated.name}" updated`);
    },
    [],
  );

  const handleDeleteCategory = useCallback((category: CategoryEntry) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== category.id || c.user_id === null),
      expenses: prev.expenses.map((e) =>
        e.category_id === category.id ? { ...e, category_id: null } : e,
      ),
      budgets: prev.budgets.filter((b) => b.category_id !== category.id),
    }));
    void deleteCategoryFromDb(category.id);
    toast.success(`Category "${category.name}" removed`);
  }, []);

  const handleSaveBudget = useCallback(
    (categoryId: string | null, amountMinor: number) => {
      const now = new Date().toISOString();
      const budgetDate = monthKeyToBudgetDate(monthKey);
      const existing = data.budgets.find(
        (b) => b.budget_month === budgetDate && b.category_id === categoryId,
      );

      const budget: BudgetEntry = existing
        ? { ...existing, amount_minor: amountMinor, updated_at: now }
        : {
            id: generateUuid(),
            user_id: "local",
            category_id: categoryId,
            budget_month: budgetDate,
            amount_minor: amountMinor,
            created_at: now,
            updated_at: now,
          };

      const nextBudgets = existing
        ? data.budgets.map((b) => (b.id === budget.id ? budget : b))
        : [...data.budgets, budget];

      setData((prev) => ({ ...prev, budgets: nextBudgets }));
      void putBudgetInDb(budget);
      toast.success(categoryId ? "Category budget saved" : "Monthly budget saved");
      checkBudgetThresholdsAfterChange(data.expenses, data.categories, nextBudgets, monthKey);
    },
    [data.budgets, data.categories, data.expenses, monthKey],
  );

  const handleDeleteBudget = useCallback((budget: BudgetEntry) => {
    setData((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.id !== budget.id),
    }));
    void deleteBudgetFromDb(budget.id);
    toast.success("Budget removed");
  }, []);

  const handleRestoreBackup = async (payload: BackupPayload, mode: "merge" | "replace") => {
    const restored = buildRestoredLocalData(data, payload, mode);
    await replaceAllDataInDb(restored);
    setData((prev) => ({
      ...prev,
      categories: restored.categories,
      expenses: restored.expenses,
      budgets: restored.budgets,
      collections: restored.collections,
    }));
  };

  const handleOpenAddCollection = useCallback(() => {
    setEditingCollection(null);
    setCollectionModalOpen(true);
  }, []);

  const handleOpenEditCollection = useCallback((record: CollectionEntry) => {
    setEditingCollection(record);
    setCollectionModalOpen(true);
  }, []);

  const handleSaveCollection = useCallback(
    async (values: CollectionFormValues): Promise<boolean> => {
      const now = new Date().toISOString();
      const entry: CollectionEntry = editingCollection
        ? {
            ...editingCollection,
            name: values.name,
            amount_minor: values.amountMinor,
            status: values.status,
            updated_at: now,
          }
        : {
            id: generateUuid(),
            name: values.name,
            amount_minor: values.amountMinor,
            status: values.status,
            created_at: now,
            updated_at: now,
          };

      try {
        await putCollectionInDb(entry);
        setData((prev) => ({
          ...prev,
          collections: editingCollection
            ? prev.collections.map((item) => (item.id === entry.id ? entry : item))
            : [entry, ...prev.collections],
        }));
        toast.success(editingCollection ? "Collection record updated" : "Collection record added");
        setEditingCollection(null);
        return true;
      } catch (error) {
        console.error("[LocalDB] Failed saving collection record:", error);
        toast.error("Could not save collection record to device storage.");
        return false;
      }
    },
    [editingCollection],
  );

  const handleDeleteCollection = useCallback(async (record: CollectionEntry) => {
    try {
      await deleteCollectionFromDb(record.id);
      setData((prev) => ({
        ...prev,
        collections: prev.collections.filter((item) => item.id !== record.id),
      }));
      toast.success(`Deleted ${record.name}`);
    } catch (error) {
      console.error("[LocalDB] Failed deleting collection record:", error);
      toast.error("Could not delete collection record from device storage.");
    }
  }, []);

  const handleToggleCollectionStatus = useCallback(
    async (record: CollectionEntry) => {
      const nextStatus = record.status === "paid" ? "pending" : "paid";
      const validation = validateCollectionInput(
        {
          name: record.name,
          amountInput: formatMinorToInput(record.amount_minor),
          status: nextStatus,
        },
        data.collections,
        record.id,
      );
      if (!validation.ok) {
        toast.error(validation.error);
        return;
      }

      const updated: CollectionEntry = {
        ...record,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };

      try {
        await putCollectionInDb(updated);
        setData((prev) => ({
          ...prev,
          collections: prev.collections.map((item) => (item.id === updated.id ? updated : item)),
        }));
        toast.success(
          nextStatus === "paid"
            ? `Marked ${record.name} as Paid`
            : `Marked ${record.name} as Pending`,
        );
      } catch (error) {
        console.error("[LocalDB] Failed updating collection status:", error);
        toast.error("Could not update payment status on device storage.");
      }
    },
    [data.collections],
  );

  const defaultExpenseDate = monthKey === today.slice(0, 7) ? today : `${monthKey}-01`;
  const currentMonthKey = today.slice(0, 7);
  const showInstallBanner = !bannerDismissed && !isInstalled && (canPromptInstall || isIos);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: "overview", label: "Overview", mobileLabel: "Overview", icon: LayoutDashboard },
    { id: "transactions", label: "Transactions", mobileLabel: "Spends", icon: ListOrdered },
    { id: "collect", label: "Amount to Collect", mobileLabel: "Collect", icon: HandCoins },
    { id: "insights", label: "Insights", mobileLabel: "Insights", icon: BarChart3 },
    { id: "budgets", label: "Budgets", mobileLabel: "Budgets", icon: PiggyBank },
  ];

  return (
    <div className="min-h-dvh bg-background pb-24 max-md:landscape:pb-16 md:pb-10">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur-md">
        <div className="px-safe mx-auto flex max-w-5xl items-center justify-between gap-2 py-2.5 max-md:landscape:py-1.5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icons/icon.svg"
              alt=""
              className="h-9 w-9 shrink-0 rounded-xl shadow-xs max-md:landscape:h-8 max-md:landscape:w-8"
            />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">{APP_NAME}</h1>
              <button
                type="button"
                onClick={() => setSettingsDialogOpen(true)}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground max-md:landscape:hidden"
              >
                <HardDrive className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">Stored privately on device · Offline ready</span>
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {canPromptInstall && !isInstalled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void promptInstall()}
                className="hidden sm:inline-flex"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Install App
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 md:h-9 md:w-9"
              onClick={toggleQuickTheme}
              aria-label="Toggle light or dark theme"
              title="Toggle light or dark theme"
            >
              <Sun className="h-4 w-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
              <Moon className="absolute h-4 w-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 md:h-9 md:w-9"
              onClick={() => setSettingsDialogOpen(true)}
              aria-label="Backup, storage, and settings"
              title="Backup, storage, and settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Month switcher & Desktop Navigation */}
        <div className="px-safe mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 border-t py-1.5 max-md:landscape:py-1 sm:py-2">
          <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 sm:h-8 sm:w-8"
              onClick={() => setMonthKey((prev) => previousMonthKey(prev))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <button
              type="button"
              onClick={() => setMonthKey(currentMonthKey)}
              className="min-w-[132px] rounded-lg px-2 py-1.5 text-center text-sm font-semibold transition-colors hover:bg-muted sm:min-w-[144px] sm:py-1"
              title={monthKey !== currentMonthKey ? "Jump back to current month" : "Current month"}
            >
              {monthLabel(monthKey)}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 sm:h-8 sm:w-8"
              onClick={() => setMonthKey((prev) => nextMonthKey(prev))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            {monthKey !== currentMonthKey && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-primary sm:h-7"
                onClick={() => setMonthKey(currentMonthKey)}
              >
                Today
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-label={item.label}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors lg:px-3",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className={item.id === "collect" ? "lg:hidden" : "hidden"}>
                      {item.mobileLabel}
                    </span>
                    <span className={item.id === "collect" ? "hidden lg:inline" : ""}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            <Button
              type="button"
              size="sm"
              className="hidden md:inline-flex"
              onClick={handleOpenAddExpense}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Expense
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-safe mx-auto max-w-5xl space-y-3.5 py-3.5 sm:space-y-4 sm:py-6">
        {showInstallBanner && (
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-primary/25 bg-primary/8 px-3.5 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              {isIos ? (
                <Share className="h-4 w-4 shrink-0 text-primary" />
              ) : (
                <Download className="h-4 w-4 shrink-0 text-primary" />
              )}
              <span className="min-w-0">
                {isIos ? (
                  <>
                    Install on iPhone: tap <strong>Share</strong> then{" "}
                    <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    Install <strong>{APP_NAME}</strong> on your phone for instant offline access.
                  </>
                )}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {canPromptInstall && (
                <Button size="sm" className="h-8 px-3 text-xs" onClick={() => void promptInstall()}>
                  Install
                </Button>
              )}
              <button
                type="button"
                aria-label="Dismiss install prompt"
                onClick={() => {
                  dismissInstallBanner();
                  setBannerDismissed(true);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewView
            expenses={data.expenses}
            categories={data.categories}
            budgets={data.budgets}
            monthKey={monthKey}
            today={today}
            currency={data.preferences.currency}
            onAddExpense={handleOpenAddExpense}
            onEditExpense={handleOpenEditExpense}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === "transactions" && (
          <TransactionsView
            expenses={data.expenses}
            categories={data.categories}
            monthKey={monthKey}
            today={today}
            currency={data.preferences.currency}
            onAddExpense={handleOpenAddExpense}
            onEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === "collect" && (
          <CollectionsView
            collections={data.collections}
            currency={data.preferences.currency}
            onAddRecord={handleOpenAddCollection}
            onEditRecord={handleOpenEditCollection}
            onDeleteRecord={(record) => void handleDeleteCollection(record)}
            onToggleStatus={(record) => void handleToggleCollectionStatus(record)}
          />
        )}

        {activeTab === "insights" && (
          <Suspense fallback={<InsightsSkeleton />}>
            <InsightsView
              expenses={data.expenses}
              categories={data.categories}
              monthKey={monthKey}
              currency={data.preferences.currency}
            />
          </Suspense>
        )}

        {activeTab === "budgets" && (
          <BudgetsView
            expenses={data.expenses}
            categories={data.categories}
            budgets={data.budgets}
            monthKey={monthKey}
            currency={data.preferences.currency}
            onSaveBudget={handleSaveBudget}
            onDeleteBudget={handleDeleteBudget}
            onCreateCategory={handleCreateCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}
      </main>

      {/* Mobile Quick Add FAB */}
      <button
        type="button"
        onClick={activeTab === "collect" ? handleOpenAddCollection : handleOpenAddExpense}
        aria-label={activeTab === "collect" ? "Add Person" : "Add Expense"}
        className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-30 flex h-13 w-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95 md:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md md:hidden"
      >
        <div className="px-safe mx-auto grid max-w-lg grid-cols-5 items-center py-1 max-md:landscape:py-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-all active:scale-95 max-md:landscape:min-h-10",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
                    active && "bg-primary/12",
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      <ExpenseFormDialog
        open={expenseModalOpen}
        onOpenChange={(open) => {
          setExpenseModalOpen(open);
          if (!open) setEditingExpense(null);
        }}
        categories={data.categories}
        editingExpense={editingExpense}
        defaultDate={defaultExpenseDate}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
        onCreateCategory={handleCreateCategory}
      />

      <CollectionFormDialog
        open={collectionModalOpen}
        onOpenChange={(open) => {
          setCollectionModalOpen(open);
          if (!open) setEditingCollection(null);
        }}
        editingRecord={editingCollection}
        existingRecords={data.collections}
        onSave={handleSaveCollection}
      />

      <SettingsBackupDialog
        open={settingsDialogOpen}
        onOpenChange={setSettingsDialogOpen}
        preferences={data.preferences}
        onUpdatePreferences={updatePreferences}
        categories={data.categories}
        expenses={data.expenses}
        budgets={data.budgets}
        collections={data.collections}
        storageEngine={data.storageEngine}
        storagePersisted={storagePersisted}
        storageUsageBytes={storageUsageBytes}
        onRestoreBackup={handleRestoreBackup}
      />
    </div>
  );
}
