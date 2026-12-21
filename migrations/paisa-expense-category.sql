ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE shared_expenses ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE personal_expense_undo ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE group_expense_undo ADD COLUMN IF NOT EXISTS paisa_category text;
