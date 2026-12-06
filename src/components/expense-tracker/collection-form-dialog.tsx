import { useEffect, useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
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
  formatMinorToInput,
  validateCollectionInput,
  type CollectionEntry,
  type CollectionStatus,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";

export type CollectionFormValues = {
  name: string;
  amountMinor: number;
  status: CollectionStatus;
};

type CollectionFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRecord: CollectionEntry | null;
  existingRecords: readonly CollectionEntry[];
  onSave: (values: CollectionFormValues) => Promise<boolean> | boolean;
};

export function CollectionFormDialog({
  open,
  onOpenChange,
  editingRecord,
  existingRecords,
  onSave,
}: CollectionFormDialogProps) {
  const isMobile = useIsMobile();

  const [name, setName] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [status, setStatus] = useState<CollectionStatus>("pending");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);
    if (editingRecord) {
      setName(editingRecord.name);
      setAmountInput(formatMinorToInput(editingRecord.amount_minor));
      setStatus(editingRecord.status);
    } else {
      setName("");
      setAmountInput("");
      setStatus("pending");
    }
  }, [open, editingRecord]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validateCollectionInput(
      { name, amountInput, status },
      existingRecords,
      editingRecord?.id ?? null,
    );

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const saved = await onSave({
        name: validation.name,
        amountMinor: validation.amountMinor,
        status: validation.status,
      });
      if (saved) {
        onOpenChange(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formBody = (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 px-1 pb-2" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="collection-name-input">Person&apos;s name</Label>
        <Input
          id="collection-name-input"
          type="text"
          autoCapitalize="words"
          enterKeyHint="next"
          autoFocus={!isMobile}
          maxLength={80}
          placeholder="e.g. Rahul Sharma"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="collection-amount-input">Amount to collect</Label>
        <Input
          id="collection-amount-input"
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          placeholder="0.00"
          value={amountInput}
          onChange={(e) => {
            setAmountInput(e.target.value);
            if (error) setError(null);
          }}
          className="h-12 text-xl font-semibold tracking-tight tabular-nums"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Payment status</Label>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment status">
          <button
            type="button"
            role="radio"
            aria-checked={status === "pending"}
            onClick={() => {
              setStatus("pending");
              if (error) setError(null);
            }}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
              status === "pending"
                ? "border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            Pending
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={status === "paid"}
            onClick={() => {
              setStatus("paid");
              if (error) setError(null);
            }}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
              status === "paid"
                ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Paid
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-2 sm:justify-end">
        <Button
          type="button"
          variant="ghost"
          className="h-11 flex-1 sm:h-9 sm:flex-none"
          onClick={() => onOpenChange(false)}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" className="h-11 flex-1 sm:h-9 sm:flex-none" disabled={submitting}>
          {editingRecord ? "Update record" : "Add record"}
        </Button>
      </div>
    </form>
  );

  const title = editingRecord ? "Edit Collection Record" : "Add Person to Collect";
  const description = editingRecord
    ? "Update the person's name, amount, or payment status."
    : "Enter the person's name and the amount they need to pay.";

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90dvh] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <DrawerHeader className="px-1 text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto overscroll-contain">{formBody}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {formBody}
      </DialogContent>
    </Dialog>
  );
}
