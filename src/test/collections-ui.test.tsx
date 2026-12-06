import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CollectionFormDialog } from "@/components/expense-tracker/collection-form-dialog";
import { CollectionsView } from "@/components/expense-tracker/collections-view";
import type { CollectionEntry } from "@/lib/expense-domain";

function makeRecord(overrides: Partial<CollectionEntry> = {}): CollectionEntry {
  return {
    id: "d1000000-0000-4000-8000-000000000001",
    name: "Rahul Sharma",
    amount_minor: 50000,
    status: "pending",
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("Amount to Collect UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("displays summary totals, filters by status, and toggles payment status", () => {
    const onToggleStatus = vi.fn();
    const onEditRecord = vi.fn();
    const records: CollectionEntry[] = [
      makeRecord({ id: "r1", name: "Rahul", amount_minor: 50000, status: "pending" }),
      makeRecord({ id: "r2", name: "Priya", amount_minor: 120000, status: "paid" }),
    ];

    render(
      <CollectionsView
        collections={records}
        currency="INR"
        onAddRecord={vi.fn()}
        onEditRecord={onEditRecord}
        onDeleteRecord={vi.fn()}
        onToggleStatus={onToggleStatus}
      />,
    );

    expect(screen.getByText("Amount to Collect")).toBeInTheDocument();
    expect(screen.getByText("₹1,700.00")).toBeInTheDocument();
    expect(screen.getAllByText("₹1,200.00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("₹500.00").length).toBeGreaterThanOrEqual(1);

    // Pending filter
    fireEvent.click(screen.getByRole("tab", { name: /Pending/i }));
    expect(screen.getByText("Rahul")).toBeInTheDocument();
    expect(screen.queryByText("Priya")).not.toBeInTheDocument();

    // Paid filter
    fireEvent.click(screen.getByRole("tab", { name: /Paid/i }));
    expect(screen.getByText("Priya")).toBeInTheDocument();
    expect(screen.queryByText("Rahul")).not.toBeInTheDocument();

    // Toggle Paid back to Pending
    fireEvent.click(screen.getByRole("button", { name: /Mark Pending/i }));
    expect(onToggleStatus).toHaveBeenCalledWith(records[1]);

    // Back to All and mark Pending as Paid + edit
    fireEvent.click(screen.getByRole("tab", { name: /All/i }));
    fireEvent.click(screen.getByRole("button", { name: /Mark as Paid/i }));
    expect(onToggleStatus).toHaveBeenCalledWith(records[0]);

    fireEvent.click(screen.getByRole("button", { name: "Edit Rahul" }));
    expect(onEditRecord).toHaveBeenCalledWith(records[0]);
  });

  it("asks for confirmation before deleting a collection record", () => {
    const onDeleteRecord = vi.fn();
    const record = makeRecord({ id: "r1", name: "Kiran", amount_minor: 35000 });

    render(
      <CollectionsView
        collections={[record]}
        currency="INR"
        onAddRecord={vi.fn()}
        onEditRecord={vi.fn()}
        onDeleteRecord={onDeleteRecord}
        onToggleStatus={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete Kiran" }));
    expect(screen.getByText("Delete collection record?")).toBeInTheDocument();
    expect(onDeleteRecord).not.toHaveBeenCalled();

    // Cancel preserves record
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onDeleteRecord).not.toHaveBeenCalled();

    // Confirm deletion
    fireEvent.click(screen.getByRole("button", { name: "Delete Kiran" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDeleteRecord).toHaveBeenCalledWith(record);
  });

  it("validates name, amount, and duplicates in CollectionFormDialog", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const existing = [
      makeRecord({ id: "r1", name: "Sneha", amount_minor: 20000, status: "pending" }),
    ];

    render(
      <CollectionFormDialog
        open={true}
        onOpenChange={vi.fn()}
        editingRecord={null}
        existingRecords={existing}
        onSave={onSave}
      />,
    );

    // Empty name error
    fireEvent.change(screen.getByLabelText("Amount to collect"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/person's name/i);
    expect(onSave).not.toHaveBeenCalled();

    // Zero amount error
    fireEvent.change(screen.getByLabelText("Person's name"), { target: { value: "Vikram" } });
    fireEvent.change(screen.getByLabelText("Amount to collect"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/greater than 0/i);
    expect(onSave).not.toHaveBeenCalled();

    // Duplicate pending person error
    fireEvent.change(screen.getByLabelText("Person's name"), { target: { value: "sneha" } });
    fireEvent.change(screen.getByLabelText("Amount to collect"), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already exists/i);
    expect(onSave).not.toHaveBeenCalled();

    // Valid record defaults to pending
    fireEvent.change(screen.getByLabelText("Person's name"), { target: { value: "Vikram" } });
    fireEvent.change(screen.getByLabelText("Amount to collect"), { target: { value: "450.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Add record" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        name: "Vikram",
        amountMinor: 45050,
        status: "pending",
      });
    });
  });
});
