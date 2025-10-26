-- Add missing columns to company_settings table (safe - preserves all existing data)
-- SQLite ignores ALTER TABLE ADD COLUMN if column already exists (will show error but not fail)

ALTER TABLE company_settings ADD COLUMN cae TEXT;
