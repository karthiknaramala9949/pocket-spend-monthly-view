CREATE TABLE public.expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  icon_key text NOT NULL DEFAULT 'shapes',
  color_key text NOT NULL DEFAULT 'mint',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT expense_categories_name_length CHECK (char_length(name) BETWEEN 1 AND 48)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_categories TO authenticated;
GRANT ALL ON public.expense_categories TO service_role;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY expense_categories_select_visible ON public.expense_categories FOR SELECT TO authenticated USING (user_id IS NULL OR user_id = auth.uid());
CREATE POLICY expense_categories_insert_owner ON public.expense_categories FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY expense_categories_update_owner ON public.expense_categories FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY expense_categories_delete_owner ON public.expense_categories FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX expense_categories_user_idx ON public.expense_categories (user_id);

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  category_id uuid REFERENCES public.expense_categories(id) ON DELETE SET NULL,
  spent_on date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text NOT NULL DEFAULT 'Card',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY expenses_select_owner ON public.expenses FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY expenses_insert_owner ON public.expenses FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid()
  AND (category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.expense_categories AS c
    WHERE c.id = category_id AND (c.user_id IS NULL OR c.user_id = auth.uid())
  ))
);
CREATE POLICY expenses_update_owner ON public.expenses FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (
  user_id = auth.uid()
  AND (category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.expense_categories AS c
    WHERE c.id = category_id AND (c.user_id IS NULL OR c.user_id = auth.uid())
  ))
);
CREATE POLICY expenses_delete_owner ON public.expenses FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX expenses_user_date_idx ON public.expenses (user_id, spent_on DESC) WHERE deleted_at IS NULL;
CREATE INDEX expenses_user_category_idx ON public.expenses (user_id, category_id, spent_on DESC) WHERE deleted_at IS NULL;

CREATE TABLE public.expense_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  category_id uuid REFERENCES public.expense_categories(id) ON DELETE CASCADE,
  budget_month date NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_budgets TO authenticated;
GRANT ALL ON public.expense_budgets TO service_role;
ALTER TABLE public.expense_budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY expense_budgets_select_owner ON public.expense_budgets FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY expense_budgets_insert_owner ON public.expense_budgets FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid()
  AND (category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.expense_categories AS c
    WHERE c.id = category_id AND (c.user_id IS NULL OR c.user_id = auth.uid())
  ))
);
CREATE POLICY expense_budgets_update_owner ON public.expense_budgets FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (
  user_id = auth.uid()
  AND (category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.expense_categories AS c
    WHERE c.id = category_id AND (c.user_id IS NULL OR c.user_id = auth.uid())
  ))
);
CREATE POLICY expense_budgets_delete_owner ON public.expense_budgets FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE UNIQUE INDEX expense_budgets_overall_month_unique ON public.expense_budgets (user_id, budget_month) WHERE category_id IS NULL;
CREATE UNIQUE INDEX expense_budgets_category_month_unique ON public.expense_budgets (user_id, category_id, budget_month) WHERE category_id IS NOT NULL;

INSERT INTO public.expense_categories (id, name, icon_key, color_key) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'Food & Dining', 'utensils', 'coral'),
  ('a1000000-0000-4000-8000-000000000002', 'Transport & Fuel', 'car', 'teal'),
  ('a1000000-0000-4000-8000-000000000003', 'Shopping', 'shopping-bag', 'blue'),
  ('a1000000-0000-4000-8000-000000000004', 'Groceries', 'basket', 'leaf'),
  ('a1000000-0000-4000-8000-000000000005', 'Bills & Utilities', 'zap', 'amber'),
  ('a1000000-0000-4000-8000-000000000006', 'Entertainment', 'film', 'rose'),
  ('a1000000-0000-4000-8000-000000000007', 'Healthcare', 'heart-pulse', 'mint'),
  ('a1000000-0000-4000-8000-000000000008', 'Travel', 'plane', 'sky'),
  ('a1000000-0000-4000-8000-000000000009', 'Education', 'book-open', 'indigo'),
  ('a1000000-0000-4000-8000-000000000010', 'Other Expenses', 'shapes', 'slate');
