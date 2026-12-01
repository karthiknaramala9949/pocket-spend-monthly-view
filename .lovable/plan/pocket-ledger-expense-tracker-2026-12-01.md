# Pocket Ledger Expense Tracker

## Build
- Replace the starter home screen with a polished, mobile-first personal expense tracker and bottom navigation for Overview, Transactions, Insights, and Budgets.
- Provide fast add/edit/delete expense entry with amount, standard/custom category, date, payment method, and description; organize transactions by date and support practical search and filters.
- Show current-month totals, daily/weekly summaries, remaining budget, category breakdowns, highest categories, recent expenses, and monthly/yearly trend comparisons.
- Add overall and per-category budgets with clear usage indicators and in-app warnings at 80% and 100% usage.
- Add dependable backup export and validated restore, plus light/dark appearance and smartphone installation support.

## Data and offline behavior
- Enable Lovable Cloud for private, user-owned expense, category, and budget records.
- Use a device-side offline store and pending-change queue so previously loaded records remain viewable and new expenses can be recorded without a connection; sync queued changes when online.
- Protect cloud records per account and make backup/restore available from the app.

## Technical approach
- Keep the experience in the existing TanStack Start home route; use focused domain helpers and UI modules.
- Use a Cloud-managed database schema with owner-scoped access, created through Lovable's database workflow rather than hand-authored migration files.
- Implement the offline app shell with the project's PWA guidance, including preview-safe service-worker registration and a manifest with matching app icons.
- Add focused tests for totals, date ranges, category budgets, and budget warning thresholds.

## Validation
- Check the current mobile viewport and a desktop viewport, then exercise adding, editing, filtering, deleting, budgeting, backup/restore, and offline entry.
- Run the relevant tests and confirm the latest preview build reports no errors.
