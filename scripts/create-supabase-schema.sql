-- GSA Database Schema for PostgreSQL (Supabase)
-- Drop existing tables if any (in reverse order of dependencies)
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS company_settings CASCADE;
DROP TABLE IF EXISTS schedules CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS payment_requests CASCADE;
DROP TABLE IF EXISTS financial_records CASCADE;
DROP TABLE IF EXISTS budgets CASCADE;
DROP TABLE IF EXISTS service_orders CASCADE;
DROP TABLE IF EXISTS refresh_tokens CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  client_access TEXT,
  fiscal_name TEXT,
  nif TEXT,
  fiscal_address TEXT,
  postal_code TEXT,
  city TEXT,
  country TEXT,
  invoice_email TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create clients table
CREATE TABLE clients (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create refresh_tokens table
CREATE TABLE refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMP
);

-- Create service_orders table
CREATE TABLE service_orders (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  technician_id INTEGER NOT NULL REFERENCES users(id),
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  service_type TEXT NOT NULL,
  worked_parts TEXT,
  aw_count REAL,
  service_value REAL,
  admin_value REAL,
  status TEXT NOT NULL DEFAULT 'in_progress',
  date TIMESTAMP NOT NULL,
  images TEXT,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create budgets table
CREATE TABLE budgets (
  id SERIAL PRIMARY KEY,
  date TIMESTAMP NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  vehicle_damage TEXT,
  vehicle_image TEXT,
  images TEXT,
  total_value REAL,
  total_aw REAL,
  status TEXT NOT NULL DEFAULT 'draft',
  public_token TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create financial_records table
CREATE TABLE financial_records (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  amount REAL NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  date TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create payment_requests table
CREATE TABLE payment_requests (
  id SERIAL PRIMARY KEY,
  technician_id INTEGER NOT NULL REFERENCES users(id),
  service_order_ids TEXT NOT NULL,
  total_amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  request_date TIMESTAMP NOT NULL DEFAULT NOW(),
  reviewed_by INTEGER REFERENCES users(id),
  review_date TIMESTAMP,
  notes TEXT,
  payment_date TIMESTAMP,
  payment_method TEXT,
  payment_proof TEXT,
  payment_notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create audit_logs table
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  changes TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create schedules table
CREATE TABLE schedules (
  id SERIAL PRIMARY KEY,
  technician_id INTEGER NOT NULL REFERENCES users(id),
  client_id INTEGER NOT NULL REFERENCES clients(id),
  date TIMESTAMP NOT NULL,
  period TEXT NOT NULL,
  service_type TEXT NOT NULL,
  vehicle TEXT NOT NULL,
  plate TEXT,
  location TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create company_settings table
CREATE TABLE company_settings (
  id SERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  trade_name TEXT,
  nif TEXT NOT NULL,
  fiscal_address TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'PT',
  cae TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  logo_url TEXT,
  invoice_prefix TEXT,
  next_invoice_number_ft INTEGER NOT NULL DEFAULT 1,
  next_invoice_number_fr INTEGER NOT NULL DEFAULT 1,
  next_invoice_number_nc INTEGER NOT NULL DEFAULT 1,
  next_invoice_number_nd INTEGER NOT NULL DEFAULT 1,
  default_vat_rate REAL NOT NULL DEFAULT 0,
  vat_exemption_reason TEXT DEFAULT 'Art.º 40º do CIVA',
  atcud_validation_code_ft TEXT,
  atcud_series_ft TEXT DEFAULT 'GSA-FT2025',
  atcud_validation_code_fr TEXT,
  atcud_series_fr TEXT DEFAULT 'GSA-FR2025',
  atcud_validation_code_nc TEXT,
  atcud_series_nc TEXT DEFAULT 'GSA-NC2025',
  atcud_validation_code_nd TEXT,
  atcud_series_nd TEXT DEFAULT 'GSA-ND2025',
  certificate_password TEXT,
  bank_name TEXT,
  iban TEXT,
  swift TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create invoices table
CREATE TABLE invoices (
  id SERIAL PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  serie TEXT NOT NULL DEFAULT 'FT',
  year INTEGER NOT NULL,
  sequential_number INTEGER NOT NULL,
  manager_id INTEGER NOT NULL REFERENCES users(id),
  manager_fiscal_name TEXT NOT NULL,
  manager_nif TEXT NOT NULL,
  manager_address TEXT NOT NULL,
  manager_city TEXT NOT NULL,
  manager_postal_code TEXT,
  manager_country TEXT NOT NULL,
  manager_email TEXT,
  service_order_ids TEXT NOT NULL,
  items TEXT NOT NULL,
  subtotal REAL NOT NULL,
  vat_rate REAL NOT NULL DEFAULT 0,
  vat_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  vat_exemption_reason TEXT,
  issue_date TIMESTAMP NOT NULL,
  due_date TIMESTAMP,
  payment_date TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'draft',
  atcud TEXT,
  hash TEXT,
  qr_code TEXT,
  payment_method TEXT,
  payment_reference TEXT,
  pdf_path TEXT,
  notes TEXT,
  internal_notes TEXT,
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indices for performance
CREATE INDEX client_id_idx ON service_orders(client_id);
CREATE INDEX technician_id_idx ON service_orders(technician_id);
CREATE INDEX status_date_idx ON service_orders(status, date);

CREATE INDEX budgets_client_id_idx ON budgets(client_id);

CREATE INDEX financial_user_id_idx ON financial_records(user_id);

CREATE INDEX payment_technician_id_idx ON payment_requests(technician_id);
CREATE INDEX payment_reviewed_by_idx ON payment_requests(reviewed_by);

CREATE INDEX audit_user_id_idx ON audit_logs(user_id);
CREATE INDEX entity_type_id_idx ON audit_logs(entity_type, entity_id);

CREATE INDEX schedules_client_id_idx ON schedules(client_id);
CREATE INDEX schedules_technician_id_idx ON schedules(technician_id);
CREATE INDEX schedules_created_by_idx ON schedules(created_by);

CREATE INDEX invoices_manager_id_idx ON invoices(manager_id);
CREATE INDEX invoices_created_by_idx ON invoices(created_by);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens(user_id);
