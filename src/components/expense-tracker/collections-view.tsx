import { memo, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  HandCoins,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  filterCollections,
  formatCurrency,
  summarizeCollections,
  type CollectionEntry,
  type CollectionFilter,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";

type CollectionsViewProps = {
  collections: readonly CollectionEntry[];
  currency: string;
  onAddRecord: () => void;
  onEditRecord: (record: CollectionEntry) => void;
  onDeleteRecord: (record: CollectionEntry) => void;
  onToggleStatus: (record: CollectionEntry) => void;
};

export const CollectionsView = memo(function CollectionsView({
  collections,
  currency,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
  onToggleStatus,
}: CollectionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<CollectionFilter>("all");
  const [pendingDelete, setPendingDelete] = useState<CollectionEntry | null>(null);

  const summary = useMemo(() => summarizeCollections(collections), [collections]);
  const filtered = useMemo(
    () => filterCollections(collections, statusFilter),
    [collections, statusFilter],
  );

  const filterOptions: Array<{ id: CollectionFilter; label: string; count: number }> = [
    { id: "all", label: "All", count: summary.totalCount },
    { id: "pending", label: "Pending", count: summary.pendingCount },
    { id: "paid", label: "Paid", count: summary.paidCount },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">Amount to Collect</h2>
          <p className="text-xs text-muted-foreground">Keep track of people who need to pay you.</p>
        </div>
        <Button type="button" onClick={onAddRecord} className="h-10 shadow-xs sm:h-9">
          <Plus className="mr-1.5 h-4 w-4" />
          Add Person
        </Button>
      </div>

      {/* Dashboard Summary (Total, Collected, Pending) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <Card className="border-primary/15 bg-gradient-to-br from-primary/8 via-card to-card">
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total Amount
            </p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
              {formatCurrency(summary.totalMinor, currency)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {summary.totalCount} {summary.totalCount === 1 ? "person" : "people"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20 bg-emerald-500/[0.04]">
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Amount Collected
            </p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight text-emerald-700 tabular-nums sm:text-2xl dark:text-emerald-300">
              {formatCurrency(summary.collectedMinor, currency)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {summary.paidCount} paid
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-500/25 bg-amber-500/[0.05]">
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Amount Pending
            </p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight text-amber-700 tabular-nums sm:text-2xl dark:text-amber-300">
              {formatCurrency(summary.pendingMinor, currency)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {summary.pendingCount} pending
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3">
          <div
            className="flex w-full gap-1.5 sm:w-auto"
            role="tablist"
            aria-label="Filter collection records"
          >
            {filterOptions.map((option) => {
              const active = statusFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(option.id)}
                  className={cn(
                    "inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-8 sm:flex-none",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span>{option.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums",
                      active
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-background text-foreground/80",
                    )}
                  >
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="hidden text-xs text-muted-foreground sm:inline">
            Showing <strong className="text-foreground tabular-nums">{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "record" : "records"}
          </span>
        </CardContent>
      </Card>

      {/* Records List or Empty State */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            {collections.length === 0 ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <HandCoins className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">No collection records yet</p>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Add a person&apos;s name and the amount they owe you to track pending and paid
                    collections.
                  </p>
                </div>
                <Button type="button" className="h-10 sm:h-9" onClick={onAddRecord}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Person
                </Button>
              </>
            ) : (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    {statusFilter === "pending" ? "No pending collections" : "No paid collections"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {statusFilter === "pending"
                      ? "All recorded amounts have been collected."
                      : "Mark a pending record as paid to see it here."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 sm:h-9"
                  onClick={() => setStatusFilter("all")}
                >
                  View all records
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y">
            {filtered.map((record) => {
              const isPaid = record.status === "paid";
              return (
                <div
                  key={record.id}
                  data-testid={`collection-row-${record.id}`}
                  className={cn(
                    "flex flex-col gap-3 px-3.5 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-4",
                    isPaid ? "bg-emerald-500/[0.03]" : "hover:bg-muted/25",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={cn(
                            "truncate text-sm font-semibold sm:text-base",
                            isPaid &&
                              "text-muted-foreground line-through decoration-muted-foreground/50",
                          )}
                        >
                          {record.name}
                        </p>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1 text-[11px] font-semibold",
                            isPaid
                              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                              : "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300",
                          )}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {isPaid ? "Paid" : "Pending"}
                        </Badge>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 text-base font-bold tabular-nums sm:text-lg",
                        isPaid ? "text-emerald-700 dark:text-emerald-300" : "text-foreground",
                      )}
                    >
                      {formatCurrency(record.amount_minor, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 sm:shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={isPaid ? "outline" : "default"}
                      onClick={() => onToggleStatus(record)}
                      className={cn(
                        "h-9 flex-1 text-xs sm:h-8 sm:flex-none",
                        !isPaid &&
                          "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500",
                      )}
                    >
                      {isPaid ? (
                        <>
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          Mark Pending
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          Mark as Paid
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                      onClick={() => onEditRecord(record)}
                      aria-label={`Edit ${record.name}`}
                      title={`Edit ${record.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:h-8 sm:w-8"
                      onClick={() => setPendingDelete(record)}
                      aria-label={`Delete ${record.name}`}
                      title={`Delete ${record.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete collection record?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `Are you sure you want to remove ${pendingDelete.name} (${formatCurrency(pendingDelete.amount_minor, currency)})? This cannot be undone.`
                : "Are you sure you want to delete this record?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDelete) {
                  onDeleteRecord(pendingDelete);
                  setPendingDelete(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});
