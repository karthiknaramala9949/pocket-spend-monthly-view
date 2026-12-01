import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BudgetsView } from "@/components/expense-tracker/budgets-view";
import { OverviewView } from "@/components/expense-tracker/overview-view";
import { TransactionsView } from "@/components/expense-tracker/transactions-view";
import { DEFAULT_CATEGORIES, type BudgetEntry, type ExpenseEntry } from "@/lib/expense-domain";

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

  it("shows monthly totals, remaining budget, and 80% warning alert on Overview", () => {
    const expenses = [makeExpense({ amount_minor: 85000 })];
    const budgets: BudgetEntry[] = [
      {
        id: "b1000000-0000-4000-8000-000000000001",
        user_id: "local",
        category_id: null,
        budget_month: "2026-12-01",
        amount_minor: 100000,
        created_at: "2026-12-01T00:00:00.000Z",
        updated_at: "2026-12-01T00:00:00.000Z",
      },
    ];

    render(
      <OverviewView
        expenses={expenses}
        categories={DEFAULT_CATEGORIES}
        budgets={budgets}
        monthKey="2026-12"
        today="2026-12-01"
        currency="INR"
        onAddExpense={vi.fn()}
        onEditExpense={vi.fn()}
        onNavigateTab={vi.fn()}
      />,
    );

    expect(screen.getByText(/Monthly Budget \(85% used\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Approaching budget limit \(80%\+\)/i)).toBeInTheDocument();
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

    const searchInput = screen.getByPlaceholderText(/Search note, category, or method/i);
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    expect(screen.getByText("Morning coffee")).toBeInTheDocument();
    expect(screen.queryByText("Metro pass")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete expense" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete.mock.calls[0]?.[0]?.id).toBe("e1");
  });

  it("saves overall budget and creates custom categories in BudgetsView", async () => {
    const onSaveBudget = vi.fn();
    const onCreateCategory = vi.fn((input) => ({
      id: "c1",
      user_id: "local",
      name: input.name,
      icon_key: input.iconKey,
      color_key: input.colorKey,
      created_at: "2026-12-01T00:00:00.000Z",
    }));

    render(
      <BudgetsView
        expenses={[]}
        categories={DEFAULT_CATEGORIES}
        budgets={[]}
        monthKey="2026-12"
        currency="INR"
        onSaveBudget={onSaveBudget}
        onDeleteBudget={vi.fn()}
        onCreateCategory={onCreateCategory}
        onUpdateCategory={vi.fn()}
        onDeleteCategory={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Monthly limit"), { target: { value: "25000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save overall budget" }));
    expect(onSaveBudget).toHaveBeenCalledWith(null, 2500000);

    fireEvent.change(screen.getByPlaceholderText(/Category name/i), {
      target: { value: "Subscriptions" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add category" }));

    await waitFor(() => {
      expect(onCreateCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Subscriptions" }),
      );
    });
  });
});
