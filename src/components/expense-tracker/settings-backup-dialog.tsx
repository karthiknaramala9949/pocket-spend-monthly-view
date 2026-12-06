import { useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  Monitor,
  Moon,
  Share,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  APP_NAME,
  SUPPORTED_CURRENCIES,
  buildBackupPayload,
  expensesToCsv,
  formatLocalDate,
  validateAndParseBackup,
  validateAndParseCsvImport,
  type BackupPayload,
  type BudgetEntry,
  type CategoryEntry,
  type CollectionEntry,
  type ExpenseEntry,
  type SupportedCurrencyCode,
} from "@/lib/expense-domain";
import { generateUuid, type AppPreferences, type ThemeMode } from "@/lib/local-db";
import { usePwaInstall } from "@/lib/pwa";
import { cn } from "@/lib/utils";

type SettingsBackupDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: AppPreferences;
  onUpdatePreferences: (next: AppPreferences) => void;
  categories: readonly CategoryEntry[];
  expenses: readonly ExpenseEntry[];
  budgets: readonly BudgetEntry[];
  collections?: readonly CollectionEntry[];
  storageEngine: "indexeddb" | "localstorage" | "memory";
  storagePersisted: boolean;
  storageUsageBytes: number | null;
  onRestoreBackup: (payload: BackupPayload, mode: "merge" | "replace") => Promise<void>;
};

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "Active";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsBackupDialog({
  open,
  onOpenChange,
  preferences,
  onUpdatePreferences,
  categories,
  expenses,
  budgets,
  collections = [],
  storageEngine,
  storagePersisted,
  storageUsageBytes,
  onRestoreBackup,
}: SettingsBackupDialogProps) {
  const isMobile = useIsMobile();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstall();

  const [pendingImport, setPendingImport] = useState<{
    format: "json" | "csv";
    payload: BackupPayload;
  } | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleExportJson = () => {
    const payload = buildBackupPayload({ categories, expenses, budgets, collections });
    const stamp = formatLocalDate(new Date());
    downloadFile(
      JSON.stringify(payload, null, 2),
      `expenses-tracker-backup-${stamp}.json`,
      "application/json",
    );
    toast.success("Full JSON backup downloaded");
  };

  const handleExportCsv = () => {
    const csv = expensesToCsv(expenses, categories);
    const stamp = formatLocalDate(new Date());
    downloadFile(csv, `expenses-tracker-${stamp}.csv`, "text/csv;charset=utf-8");
    toast.success("Expenses CSV exported");
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const text = await file.text();
    const isCsv =
      file.name.toLowerCase().endsWith(".csv") ||
      file.type === "text/csv" ||
      (!text.trimStart().startsWith("{") && text.includes(","));

    if (isCsv) {
      const parsedCsv = validateAndParseCsvImport(text, categories, generateUuid);
      if (!parsedCsv.ok) {
        setPendingImport(null);
        setRestoreError(parsedCsv.error);
        return;
      }
      setRestoreError(null);
      setPendingImport({ format: "csv", payload: parsedCsv.data });
      return;
    }

    const validatedJson = validateAndParseBackup(text);
    if (!validatedJson.ok) {
      setPendingImport(null);
      setRestoreError(validatedJson.error);
      return;
    }
    setRestoreError(null);
    setPendingImport({ format: "json", payload: validatedJson.data });
  };

  const applyRestore = async (mode: "merge" | "replace") => {
    if (!pendingImport) return;
    setRestoring(true);
    try {
      await onRestoreBackup(pendingImport.payload, mode);
      setPendingImport(null);
      toast.success(
        mode === "replace"
          ? "Device database replaced from backup"
          : "Backup imported and merged locally",
      );
    } finally {
      setRestoring(false);
    }
  };

  const activeExpensesCount = expenses.filter((e) => !e.deleted_at).length;

  const content = (
    <div className="space-y-4 px-1 pb-2">
      {/* Private On-Device Storage Info */}
      <div className="space-y-2.5 rounded-xl border bg-muted/25 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">On-Device Database</h3>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Private & Offline
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="min-w-0 rounded-lg border bg-background p-2">
            <p className="text-muted-foreground">Engine</p>
            <p className="mt-0.5 truncate font-semibold">
              {storageEngine === "indexeddb" ? "IndexedDB" : "Local Storage"}
            </p>
          </div>
          <div className="min-w-0 rounded-lg border bg-background p-2">
            <p className="text-muted-foreground">Records</p>
            <p className="mt-0.5 truncate font-semibold tabular-nums">
              {activeExpensesCount} exp · {budgets.length} bdg · {collections.length} col
            </p>
          </div>
          <div className="min-w-0 rounded-lg border bg-background p-2">
            <p className="text-muted-foreground">Persistence</p>
            <p className="mt-0.5 flex items-center gap-1 truncate font-semibold">
              <HardDrive className="h-3 w-3 shrink-0 text-primary" />
              <span className="truncate">
                {storagePersisted ? "Pinned" : formatBytes(storageUsageBytes)}
              </span>
            </p>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Data persists across app restarts and phone reboots. Export a backup before uninstalling
          the app or clearing browser/app data.
        </p>
      </div>

      {/* Backup Export & Import (JSON + CSV) */}
      <div className="space-y-3 rounded-xl border p-3.5">
        <div>
          <h3 className="text-sm font-semibold">Backup & Restore (JSON / CSV)</h3>
          <p className="text-xs text-muted-foreground">
            Export your expenses, categories, and budgets to a file, or import a JSON/CSV backup
            anytime.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 md:h-9"
            onClick={handleExportJson}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button type="button" variant="outline" className="h-10 md:h-9" onClick={handleExportCsv}>
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="secondary"
          className="h-10 w-full md:h-9"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="mr-1.5 h-3.5 w-3.5" />
          Import JSON or CSV backup
        </Button>

        {restoreError && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {restoreError}
          </p>
        )}

        {pendingImport && (
          <div className="space-y-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3">
            <p className="text-xs font-medium text-foreground">
              Validated {pendingImport.format.toUpperCase()} import:{" "}
              {pendingImport.payload.expenses.length} expenses
              {pendingImport.payload.categories.length > 0
                ? `, ${pendingImport.payload.categories.length} categories`
                : ""}
              {pendingImport.payload.budgets.length > 0
                ? `, ${pendingImport.payload.budgets.length} budgets`
                : ""}
              .
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="h-9"
                disabled={restoring}
                onClick={() => void applyRestore("merge")}
              >
                Merge with current
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-9"
                variant="destructive"
                disabled={restoring}
                onClick={() => void applyRestore("replace")}
              >
                Replace all
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-9"
                variant="ghost"
                disabled={restoring}
                onClick={() => setPendingImport(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Appearance & Currency */}
      <div className="space-y-3 rounded-xl border p-3.5">
        <h3 className="text-sm font-semibold">Appearance & Currency</h3>
        <div className="space-y-1.5">
          <Label>Theme</Label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Monitor },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, theme: id as ThemeMode })}
                className={cn(
                  "flex min-h-10 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-colors",
                  preferences.theme === id
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="currency-select">Currency</Label>
          <Select
            value={preferences.currency}
            onValueChange={(val) =>
              onUpdatePreferences({
                ...preferences,
                currency: val as SupportedCurrencyCode,
              })
            }
          >
            <SelectTrigger id="currency-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_CURRENCIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Install on Smartphone */}
      <div className="space-y-2 rounded-xl border p-3.5">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Install on Android & iOS</h3>
        </div>
        {isInstalled ? (
          <p className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {APP_NAME} is installed as a standalone mobile app on this device.
          </p>
        ) : canPromptInstall ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Install {APP_NAME} on your home screen to launch full-screen and use completely
              offline.
            </p>
            <Button
              type="button"
              className="h-10 w-full sm:w-auto"
              onClick={() => void promptInstall()}
            >
              Install {APP_NAME}
            </Button>
          </div>
        ) : isIos ? (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Share className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              On iPhone/iPad Safari, tap <strong>Share</strong> and select{" "}
              <strong>Add to Home Screen</strong>.
            </span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            On Android Chrome/Edge, open the browser menu (⋮) and tap <strong>Install app</strong>{" "}
            or <strong>Add to Home screen</strong>.
          </p>
        )}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90dvh] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <DrawerHeader className="px-1 text-left">
            <DrawerTitle>Device Storage, Backup & Install</DrawerTitle>
            <DrawerDescription>
              All financial records are saved privately on this device—no server or account
              required.
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto overscroll-contain">{content}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Device Storage, Backup & Install</DialogTitle>
          <DialogDescription>
            All financial records are saved privately on this device—no server or account required.
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
