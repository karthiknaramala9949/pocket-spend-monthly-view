import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CATEGORIES, type BudgetEntry, type ExpenseEntry } from "@/lib/expense-domain";
import {
  buildRestoredLocalData,
  deleteBudgetFromDb,
  deleteCategoryFromDb,
  deleteExpenseFromDb,
  loadLocalDatabase,
  putBudgetInDb,
  putCategoryInDb,
  putExpenseInDb,
  replaceAllDataInDb,
  savePreferencesInDb,
} from "@/lib/local-db";

describe("local device database persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists expenses, categories, budgets, and preferences across reloads", async () => {
    const customCat = {
      id: "c1000000-0000-4000-8000-000000000050",
      user_id: "local",
      name: "Subscriptions",
      icon_key: "smartphone",
      color_key: "indigo",
      created_at: "2026-12-01T00:00:00.000Z",
    };
    const expense: ExpenseEntry = {
      id: "e1000000-0000-4000-8000-000000000050",
      amount_minor: 49900,
      category_id: customCat.id,
      spent_on: "2026-12-01",
      payment_method: "UPI",
      note: "Cloud backup drive",
      created_at: "2026-12-01T08:00:00.000Z",
      updated_at: "2026-12-01T08:00:00.000Z",
      deleted_at: null,
      user_id: "local",
    };
    const budget: BudgetEntry = {
      id: "b1000000-0000-4000-8000-000000000050",
      user_id: "local",
      category_id: null,
      budget_month: "2026-12-01",
      amount_minor: 2000000,
      created_at: "2026-12-01T08:00:00.000Z",
      updated_at: "2026-12-01T08:00:00.000Z",
    };

    await putCategoryInDb(customCat);
    await putExpenseInDb(expense);
    await putBudgetInDb(budget);
    await savePreferencesInDb({ theme: "dark", currency: "USD" });

    const reloaded = await loadLocalDatabase();
    expect(reloaded.categories.some((c) => c.id === customCat.id)).toBe(true);
    expect(reloaded.expenses).toHaveLength(1);
    expect(reloaded.expenses[0]?.note).toBe("Cloud backup drive");
    expect(reloaded.budgets).toHaveLength(1);
    expect(reloaded.preferences).toEqual({ theme: "dark", currency: "USD" });

    await deleteExpenseFromDb(expense.id);
    await deleteBudgetFromDb(budget.id);
    await deleteCategoryFromDb(customCat.id);

    const afterDelete = await loadLocalDatabase();
    expect(afterDelete.expenses).toHaveLength(0);
    expect(afterDelete.budgets).toHaveLength(0);
    expect(afterDelete.categories.some((c) => c.id === customCat.id)).toBe(false);
    expect(afterDelete.categories.length).toBeGreaterThanOrEqual(DEFAULT_CATEGORIES.length);
  });

  it("merges and replaces local data cleanly during backup restore", async () => {
    const existing: ExpenseEntry = {
      id: "e1000000-0000-4000-8000-000000000010",
      amount_minor: 1000,
      category_id: DEFAULT_CATEGORIES[0]!.id,
      spent_on: "2026-12-01",
      payment_method: "Cash",
      note: "Existing",
      created_at: "2026-12-01T08:00:00.000Z",
      updated_at: "2026-12-01T08:00:00.000Z",
      deleted_at: null,
      user_id: "local",
    };
    const imported: ExpenseEntry = {
      id: "e1000000-0000-4000-8000-000000000011",
      amount_minor: 2500,
      category_id: DEFAULT_CATEGORIES[1]!.id,
      spent_on: "2026-12-01",
      payment_method: "UPI",
      note: "Imported",
      created_at: "2026-12-01T09:00:00.000Z",
      updated_at: "2026-12-01T09:00:00.000Z",
      deleted_at: null,
      user_id: "local",
    };

    const current = {
      categories: [...DEFAULT_CATEGORIES],
      expenses: [existing],
      budgets: [],
    };
    const backup = {
      version: 1 as const,
      exported_at: "2026-12-01T10:00:00.000Z",
      categories: [],
      expenses: [imported],
      budgets: [],
    };

    const merged = buildRestoredLocalData(current, backup, "merge");
    expect(merged.expenses).toHaveLength(2);

    const replaced = buildRestoredLocalData(current, backup, "replace");
    expect(replaced.expenses).toHaveLength(1);
    expect(replaced.expenses[0]?.id).toBe(imported.id);

    await replaceAllDataInDb(replaced);
    const loaded = await loadLocalDatabase();
    expect(loaded.expenses).toHaveLength(1);
    expect(loaded.expenses[0]?.note).toBe("Imported");
  });
});
