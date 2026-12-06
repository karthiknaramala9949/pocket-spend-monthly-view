import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExpenseFormDialog } from "@/components/expense-tracker/expense-form-dialog";
import { OverviewView } from "@/components/expense-tracker/overview-view";
import { TransactionsView } from "@/components/expense-tracker/transactions-view";
import { DEFAULT_CATEGORIES, type ExpenseEntry } from "@/lib/expense-domain";

function makeExpense(overrides: Partial<ExpenseEntry> = {}): ExpenseEntry {
  return {
    id: "e1000000-0000-4000-8000-000000000001",
    amount_minor: 25000,
    category_id: DEFAULT_CATEGORIES[0]!.id,
    spent_on: "2026-12-01",
    payment_method: "UPI",
    note: "Team lunch",
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
    deleted_at: null,
    user_id: "local",
    ...overrides,
  };
}

describe("Expenses Tracker UI views", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows monthly totals, highest categories, and recent expenses on Overview", () => {
    const expenses = [makeExpense({ amount_minor: 85000 })];

    render(
      <OverviewView
        expenses={expenses}
        categories={DEFAULT_CATEGORIES}
        monthKey="2026-12"
        today="2026-12-01"
        currency="INR"
        onAddExpense={vi.fn()}
        onEditExpense={vi.fn()}
        onNavigateTab={vi.fn()}
      />,
    );

    expect(screen.getByText(/December 2026 Spend/i)).toBeInTheDocument();
    expect(screen.getAllByText("₹850.00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Team lunch")).toBeInTheDocument();
  });

  it("filters transactions by search query and supports delete action", () => {
    const onDelete = vi.fn();
    const expenses = [
      makeExpense({ id: "e1", note: "Morning coffee", amount_minor: 12000 }),
      makeExpense({ id: "e2", note: "Metro pass", amount_minor: 50000, payment_method: "Card" }),
    ];

    render(
      <TransactionsView
        expenses={expenses}
        categories={DEFAULT_CATEGORIES}
        monthKey="2026-12"
        today="2026-12-01"
        currency="INR"
        onAddExpense={vi.fn()}
        onEditExpense={vi.fn()}
        onDeleteExpense={onDelete}
      />,
    );

    const searchInput = screen.getByPlaceholderText(/Search note, category/i);
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    expect(screen.getByText("Morning coffee")).toBeInTheDocument();
    expect(screen.queryByText("Metro pass")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete expense" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete.mock.calls[0]?.[0]?.id).toBe("e1");
  });

  it("creates custom categories inline and saves expenses in ExpenseFormDialog", async () => {
    const onSave = vi.fn();
    const onCreateCategory = vi.fn((input) => ({
      id: "c1",
      user_id: "local",
      name: input.name,
      icon_key: input.iconKey,
      color_key: input.colorKey,
      created_at: "2026-12-01T00:00:00.000Z",
    }));

    render(
      <ExpenseFormDialog
        open={true}
        onOpenChange={vi.fn()}
        categories={DEFAULT_CATEGORIES}
        editingExpense={null}
        defaultDate="2026-12-01"
        onSave={onSave}
        onCreateCategory={onCreateCategory}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /New category/i }));
    fireEvent.change(screen.getByPlaceholderText(/Category name/i), {
      target: { value: "Subscriptions" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(() => {
      expect(onCreateCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Subscriptions" }),
      );
    });

    fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "250" } });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 25000, spentOn: "2026-12-01" }),
      false,
    );
  });
});
