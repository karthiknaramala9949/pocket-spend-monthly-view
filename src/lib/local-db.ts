import {
  DEFAULT_CATEGORIES,
  DEFAULT_CURRENCY,
  monthKeyToBudgetDate,
  normalizeCollectionName,
  type BackupPayload,
  type BudgetEntry,
  type CategoryEntry,
  type CollectionEntry,
  type ExpenseEntry,
  type SupportedCurrencyCode,
} from "./expense-domain";

export type ThemeMode = "light" | "dark" | "system";

export type AppPreferences = {
  theme: ThemeMode;
  currency: SupportedCurrencyCode;
};

export type LocalWorkspaceData = {
  categories: CategoryEntry[];
  expenses: ExpenseEntry[];
  budgets: BudgetEntry[];
  collections: CollectionEntry[];
  preferences: AppPreferences;
  storageEngine: "indexeddb" | "localstorage" | "memory";
};

const DB_NAME = "expenses-tracker-db";
const DB_VERSION = 2;
const STORE_CATEGORIES = "categories";
const STORE_EXPENSES = "expenses";
const STORE_BUDGETS = "budgets";
const STORE_COLLECTIONS = "collections";
const STORE_META = "meta";

const LEGACY_PREFS_KEY = "expenses-tracker:prefs:v1";
const LEGACY_WORKSPACE_KEY = "expenses-tracker:workspace:v1:local";
const FALLBACK_DATA_KEY = "expenses-tracker:idb-fallback:v1";
const INSTALL_BANNER_DISMISSED_KEY = "expenses-tracker:install-banner-dismissed:v1";

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: "system",
  currency: DEFAULT_CURRENCY,
};

export function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

function getSafeLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function mergeWithDefaultCategories(categories: readonly CategoryEntry[]): CategoryEntry[] {
  const byId = new Map<string, CategoryEntry>();
  for (const cat of DEFAULT_CATEGORIES) {
    byId.set(cat.id, cat);
  }
  for (const cat of categories) {
    byId.set(cat.id, cat);
  }
  return Array.from(byId.values());
}

export function createDefaultLocalData(): LocalWorkspaceData {
  return {
    categories: [...DEFAULT_CATEGORIES],
    expenses: [],
    budgets: [],
    collections: [],
    preferences: { ...DEFAULT_PREFERENCES },
    storageEngine: "memory",
  };
}

function normalizeCollectionRecord(
  input: Partial<CollectionEntry> | null | undefined,
): CollectionEntry | null {
  if (!input || typeof input.id !== "string" || !input.id) return null;
  const name = typeof input.name === "string" ? normalizeCollectionName(input.name) : "";
  if (!name) return null;
  const amountMinor = Number(input.amount_minor);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return null;
  const now = new Date().toISOString();
  return {
    id: input.id,
    name: name.slice(0, 80),
    amount_minor: amountMinor,
    status: input.status === "paid" ? "paid" : "pending",
    created_at: typeof input.created_at === "string" && input.created_at ? input.created_at : now,
    updated_at: typeof input.updated_at === "string" && input.updated_at ? input.updated_at : now,
  };
}

function sanitizeCollections(items: unknown): CollectionEntry[] {
  if (!Array.isArray(items)) return [];
  const normalized: CollectionEntry[] = [];
  for (const item of items) {
    const parsed = normalizeCollectionRecord(item as Partial<CollectionEntry>);
    if (parsed) normalized.push(parsed);
  }
  return normalized;
}

function normalizePreferences(input: Partial<AppPreferences> | null | undefined): AppPreferences {
  const theme: ThemeMode =
    input?.theme === "light" || input?.theme === "dark" || input?.theme === "system"
      ? input.theme
      : "system";
  const currency: SupportedCurrencyCode =
    input?.currency === "INR" ||
    input?.currency === "USD" ||
    input?.currency === "EUR" ||
    input?.currency === "GBP"
      ? input.currency
      : DEFAULT_CURRENCY;
  return { theme, currency };
}

export function savePreferencesCache(prefs: AppPreferences): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    // Keep lightweight prefs mirror in localStorage so no-flash head script reads theme synchronously.
    storage.setItem(LEGACY_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function isInstallBannerDismissed(): boolean {
  const storage = getSafeLocalStorage();
  if (!storage) return false;
  return storage.getItem(INSTALL_BANNER_DISMISSED_KEY) === "1";
}

export function dismissInstallBanner(): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(INSTALL_BANNER_DISMISSED_KEY, "1");
  } catch {
    // Ignore
  }
}

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
        db.createObjectStore(STORE_CATEGORIES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_EXPENSES)) {
        const expStore = db.createObjectStore(STORE_EXPENSES, { keyPath: "id" });
        expStore.createIndex("spent_on", "spent_on", { unique: false });
        expStore.createIndex("category_id", "category_id", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BUDGETS)) {
        const budgetStore = db.createObjectStore(STORE_BUDGETS, { keyPath: "id" });
        budgetStore.createIndex("budget_month", "budget_month", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_COLLECTIONS)) {
        const collectionStore = db.createObjectStore(STORE_COLLECTIONS, { keyPath: "id" });
        collectionStore.createIndex("status", "status", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

function runWriteTransaction(
  db: IDBDatabase,
  storeNames: string[],
  work: (tx: IDBTransaction) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    work(tx);
  });
}

function readFallbackLocalStorage(): LocalWorkspaceData {
  const storage = getSafeLocalStorage();
  if (!storage) return createDefaultLocalData();

  try {
    const rawFallback = storage.getItem(FALLBACK_DATA_KEY);
    const rawPrefs = storage.getItem(LEGACY_PREFS_KEY);
    const prefs = normalizePreferences(
      rawPrefs ? (JSON.parse(rawPrefs) as Partial<AppPreferences>) : null,
    );

    if (rawFallback) {
      const parsed = JSON.parse(rawFallback) as Partial<LocalWorkspaceData>;
      return {
        categories: mergeWithDefaultCategories(
          Array.isArray(parsed.categories) ? parsed.categories : [],
        ),
        expenses: Array.isArray(parsed.expenses)
          ? parsed.expenses.filter((item) => !item.deleted_at)
          : [],
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
        collections: sanitizeCollections(parsed.collections),
        preferences: normalizePreferences(parsed.preferences ?? prefs),
        storageEngine: "localstorage",
      };
    }

    const rawLegacy = storage.getItem(LEGACY_WORKSPACE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as Partial<{
        categories: CategoryEntry[];
        expenses: ExpenseEntry[];
        budgets: BudgetEntry[];
        collections: CollectionEntry[];
      }>;
      return {
        categories: mergeWithDefaultCategories(
          Array.isArray(legacy.categories) ? legacy.categories : [],
        ),
        expenses: Array.isArray(legacy.expenses)
          ? legacy.expenses.filter((item) => !item.deleted_at)
          : [],
        budgets: Array.isArray(legacy.budgets) ? legacy.budgets : [],
        collections: sanitizeCollections(legacy.collections),
        preferences: prefs,
        storageEngine: "localstorage",
      };
    }

    return {
      ...createDefaultLocalData(),
      preferences: prefs,
      storageEngine: "localstorage",
    };
  } catch {
    return { ...createDefaultLocalData(), storageEngine: "localstorage" };
  }
}

function writeFallbackLocalStorage(data: LocalWorkspaceData): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(
      FALLBACK_DATA_KEY,
      JSON.stringify({
        categories: data.categories,
        expenses: data.expenses,
        budgets: data.budgets,
        collections: data.collections,
        preferences: data.preferences,
      }),
    );
    savePreferencesCache(data.preferences);
  } catch {
    // Ignore quota errors
  }
}

export async function loadLocalDatabase(): Promise<LocalWorkspaceData> {
  if (!hasIndexedDb()) {
    return readFallbackLocalStorage();
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    const [categories, expenses, budgets, collections, metaRows] = await Promise.all([
      readAllFromStore<CategoryEntry>(db, STORE_CATEGORIES),
      readAllFromStore<ExpenseEntry>(db, STORE_EXPENSES),
      readAllFromStore<BudgetEntry>(db, STORE_BUDGETS),
      readAllFromStore<CollectionEntry>(db, STORE_COLLECTIONS),
      readAllFromStore<{ key: string; value: unknown }>(db, STORE_META),
    ]);

    const metaMap = new Map(metaRows.map((row) => [row.key, row.value]));
    const seeded = metaMap.get("seeded_v1") === true;

    if (!seeded) {
      // Seed defaults and migrate any existing localStorage data once.
      const legacy = readFallbackLocalStorage();
      const initialCategories = mergeWithDefaultCategories([...legacy.categories, ...categories]);
      const initialExpenses = expenses.length > 0 ? expenses : legacy.expenses;
      const initialBudgets = budgets.length > 0 ? budgets : legacy.budgets;
      const initialCollections = sanitizeCollections(
        collections.length > 0 ? collections : legacy.collections,
      );
      const initialPrefs = normalizePreferences(
        (metaMap.get("preferences") as Partial<AppPreferences> | undefined) ?? legacy.preferences,
      );

      await runWriteTransaction(
        db,
        [STORE_CATEGORIES, STORE_EXPENSES, STORE_BUDGETS, STORE_COLLECTIONS, STORE_META],
        (tx) => {
          const catStore = tx.objectStore(STORE_CATEGORIES);
          for (const cat of initialCategories) catStore.put(cat);

          const expStore = tx.objectStore(STORE_EXPENSES);
          for (const exp of initialExpenses) {
            if (!exp.deleted_at) expStore.put(exp);
          }

          const budgetStore = tx.objectStore(STORE_BUDGETS);
          for (const budget of initialBudgets) budgetStore.put(budget);

          const collectionStore = tx.objectStore(STORE_COLLECTIONS);
          for (const collection of initialCollections) collectionStore.put(collection);

          const metaStore = tx.objectStore(STORE_META);
          metaStore.put({ key: "preferences", value: initialPrefs });
          metaStore.put({ key: "seeded_v1", value: true });
        },
      );

      savePreferencesCache(initialPrefs);

      return {
        categories: initialCategories,
        expenses: initialExpenses.filter((e) => !e.deleted_at),
        budgets: initialBudgets,
        collections: initialCollections,
        preferences: initialPrefs,
        storageEngine: "indexeddb",
      };
    }

    const prefs = normalizePreferences(
      metaMap.get("preferences") as Partial<AppPreferences> | undefined,
    );
    savePreferencesCache(prefs);

    return {
      categories: mergeWithDefaultCategories(categories),
      expenses: expenses.filter((e) => !e.deleted_at),
      budgets,
      collections: sanitizeCollections(collections),
      preferences: prefs,
      storageEngine: "indexeddb",
    };
  } catch (error) {
    console.warn("[LocalDB] Falling back to localStorage:", error);
    return readFallbackLocalStorage();
  } finally {
    db?.close();
  }
}

export async function putExpenseInDb(expense: ExpenseEntry): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    const idx = current.expenses.findIndex((e) => e.id === expense.id);
    const nextExpenses =
      idx >= 0
        ? current.expenses.map((e) => (e.id === expense.id ? expense : e))
        : [expense, ...current.expenses];
    writeFallbackLocalStorage({ ...current, expenses: nextExpenses });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_EXPENSES], (tx) => {
      tx.objectStore(STORE_EXPENSES).put(expense);
    });
  } finally {
    db.close();
  }
}

export async function deleteExpenseFromDb(expenseId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({
      ...current,
      expenses: current.expenses.filter((e) => e.id !== expenseId),
    });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_EXPENSES], (tx) => {
      tx.objectStore(STORE_EXPENSES).delete(expenseId);
    });
  } finally {
    db.close();
  }
}

export async function putCategoryInDb(category: CategoryEntry): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    const idx = current.categories.findIndex((c) => c.id === category.id);
    const nextCategories =
      idx >= 0
        ? current.categories.map((c) => (c.id === category.id ? category : c))
        : [...current.categories, category];
    writeFallbackLocalStorage({ ...current, categories: nextCategories });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_CATEGORIES], (tx) => {
      tx.objectStore(STORE_CATEGORIES).put(category);
    });
  } finally {
    db.close();
  }
}

export async function deleteCategoryFromDb(categoryId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({
      ...current,
      categories: current.categories.filter((c) => c.id !== categoryId || c.user_id === null),
      expenses: current.expenses.map((e) =>
        e.category_id === categoryId ? { ...e, category_id: null } : e,
      ),
      budgets: current.budgets.filter((b) => b.category_id !== categoryId),
    });
    return;
  }

  const db = await openDatabase();
  try {
    const [allExpenses, allBudgets] = await Promise.all([
      readAllFromStore<ExpenseEntry>(db, STORE_EXPENSES),
      readAllFromStore<BudgetEntry>(db, STORE_BUDGETS),
    ]);
    await runWriteTransaction(db, [STORE_CATEGORIES, STORE_EXPENSES, STORE_BUDGETS], (tx) => {
      tx.objectStore(STORE_CATEGORIES).delete(categoryId);
      const expStore = tx.objectStore(STORE_EXPENSES);
      for (const exp of allExpenses) {
        if (exp.category_id === categoryId) {
          expStore.put({ ...exp, category_id: null });
        }
      }
      const budgetStore = tx.objectStore(STORE_BUDGETS);
      for (const b of allBudgets) {
        if (b.category_id === categoryId) {
          budgetStore.delete(b.id);
        }
      }
    });
  } finally {
    db.close();
  }
}

export async function putBudgetInDb(budget: BudgetEntry): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    const idx = current.budgets.findIndex((b) => b.id === budget.id);
    const nextBudgets =
      idx >= 0
        ? current.budgets.map((b) => (b.id === budget.id ? budget : b))
        : [...current.budgets, budget];
    writeFallbackLocalStorage({ ...current, budgets: nextBudgets });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_BUDGETS], (tx) => {
      tx.objectStore(STORE_BUDGETS).put(budget);
    });
  } finally {
    db.close();
  }
}

export async function deleteBudgetFromDb(budgetId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({
      ...current,
      budgets: current.budgets.filter((b) => b.id !== budgetId),
    });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_BUDGETS], (tx) => {
      tx.objectStore(STORE_BUDGETS).delete(budgetId);
    });
  } finally {
    db.close();
  }
}

export async function putCollectionInDb(record: CollectionEntry): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    const idx = current.collections.findIndex((c) => c.id === record.id);
    const nextCollections =
      idx >= 0
        ? current.collections.map((c) => (c.id === record.id ? record : c))
        : [record, ...current.collections];
    writeFallbackLocalStorage({ ...current, collections: nextCollections });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_COLLECTIONS], (tx) => {
      tx.objectStore(STORE_COLLECTIONS).put(record);
    });
  } finally {
    db.close();
  }
}

export async function deleteCollectionFromDb(recordId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({
      ...current,
      collections: current.collections.filter((c) => c.id !== recordId),
    });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_COLLECTIONS], (tx) => {
      tx.objectStore(STORE_COLLECTIONS).delete(recordId);
    });
  } finally {
    db.close();
  }
}

export async function savePreferencesInDb(prefs: AppPreferences): Promise<void> {
  savePreferencesCache(prefs);
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({ ...current, preferences: prefs });
    return;
  }

  const db = await openDatabase();
  try {
    await runWriteTransaction(db, [STORE_META], (tx) => {
      tx.objectStore(STORE_META).put({ key: "preferences", value: prefs });
    });
  } finally {
    db.close();
  }
}

export function buildRestoredLocalData(
  current: Pick<LocalWorkspaceData, "categories" | "expenses" | "budgets"> & {
    collections?: CollectionEntry[];
  },
  backup: BackupPayload,
  mode: "merge" | "replace",
): Pick<LocalWorkspaceData, "categories" | "expenses" | "budgets" | "collections"> {
  const baseCategories = mode === "replace" ? [...DEFAULT_CATEGORIES] : [...current.categories];
  const baseExpenses = mode === "replace" ? [] : [...current.expenses];
  const baseBudgets = mode === "replace" ? [] : [...current.budgets];
  const baseCollections =
    mode === "replace" && backup.collections !== undefined ? [] : [...(current.collections ?? [])];

  const defaultIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
  const customCategories: CategoryEntry[] = backup.categories
    .filter((cat) => !defaultIds.has(cat.id))
    .map((cat) => ({
      ...cat,
      user_id: "local",
    }));

  const validCategoryIds = new Set([
    ...DEFAULT_CATEGORIES.map((c) => c.id),
    ...baseCategories.map((c) => c.id),
    ...customCategories.map((c) => c.id),
  ]);

  const restoredExpenses: ExpenseEntry[] = backup.expenses.map((exp) => ({
    ...exp,
    user_id: "local",
    deleted_at: null,
    category_id: exp.category_id && validCategoryIds.has(exp.category_id) ? exp.category_id : null,
  }));

  const restoredBudgets: BudgetEntry[] = backup.budgets
    .filter((b) => b.category_id === null || validCategoryIds.has(b.category_id))
    .map((b) => ({
      ...b,
      user_id: "local",
      budget_month: monthKeyToBudgetDate(b.budget_month),
    }));

  const categoryMap = new Map(baseCategories.map((c) => [c.id, c]));
  for (const cat of customCategories) categoryMap.set(cat.id, cat);

  const expenseMap = new Map(baseExpenses.map((e) => [e.id, e]));
  for (const exp of restoredExpenses) expenseMap.set(exp.id, exp);

  const budgetMap = new Map(
    baseBudgets.map((b) => [`${b.budget_month}:${b.category_id ?? "overall"}`, b]),
  );
  for (const b of restoredBudgets) {
    budgetMap.set(`${b.budget_month}:${b.category_id ?? "overall"}`, b);
  }

  const collectionMap = new Map(baseCollections.map((c) => [c.id, c]));
  for (const item of backup.collections ?? []) {
    collectionMap.set(item.id, item);
  }

  return {
    categories: mergeWithDefaultCategories(Array.from(categoryMap.values())),
    expenses: Array.from(expenseMap.values()),
    budgets: Array.from(budgetMap.values()),
    collections: Array.from(collectionMap.values()),
  };
}

export async function replaceAllDataInDb(
  next: Pick<LocalWorkspaceData, "categories" | "expenses" | "budgets"> & {
    collections?: CollectionEntry[];
  },
): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readFallbackLocalStorage();
    writeFallbackLocalStorage({
      ...current,
      categories: mergeWithDefaultCategories(next.categories),
      expenses: next.expenses,
      budgets: next.budgets,
      collections: next.collections ?? current.collections,
    });
    return;
  }

  const db = await openDatabase();
  try {
    const stores = next.collections
      ? [STORE_CATEGORIES, STORE_EXPENSES, STORE_BUDGETS, STORE_COLLECTIONS]
      : [STORE_CATEGORIES, STORE_EXPENSES, STORE_BUDGETS];
    await runWriteTransaction(db, stores, (tx) => {
      const catStore = tx.objectStore(STORE_CATEGORIES);
      catStore.clear();
      for (const cat of mergeWithDefaultCategories(next.categories)) {
        catStore.put(cat);
      }

      const expStore = tx.objectStore(STORE_EXPENSES);
      expStore.clear();
      for (const exp of next.expenses) {
        if (!exp.deleted_at) expStore.put(exp);
      }

      const budgetStore = tx.objectStore(STORE_BUDGETS);
      budgetStore.clear();
      for (const budget of next.budgets) {
        budgetStore.put(budget);
      }

      if (next.collections) {
        const collectionStore = tx.objectStore(STORE_COLLECTIONS);
        collectionStore.clear();
        for (const item of next.collections) {
          collectionStore.put(item);
        }
      }
    });
  } finally {
    db.close();
  }
}

export async function ensurePersistentStorage(): Promise<{
  persisted: boolean;
  usageBytes: number | null;
}> {
  if (typeof navigator === "undefined" || !navigator.storage) {
    return { persisted: false, usageBytes: null };
  }

  let persisted = false;
  try {
    if (typeof navigator.storage.persisted === "function") {
      persisted = await navigator.storage.persisted();
    }
    if (!persisted && typeof navigator.storage.persist === "function") {
      persisted = await navigator.storage.persist();
    }
  } catch {
    persisted = false;
  }

  let usageBytes: number | null = null;
  try {
    if (typeof navigator.storage.estimate === "function") {
      const estimate = await navigator.storage.estimate();
      usageBytes = typeof estimate.usage === "number" ? estimate.usage : null;
    }
  } catch {
    usageBytes = null;
  }

  return { persisted, usageBytes };
}
