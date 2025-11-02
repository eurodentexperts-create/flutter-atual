import { createClient } from '@libsql/client';

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

async function createTables() {
  console.log('Creating database tables...\n');

  const tables = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Clients table
    `CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Service orders table
    `CREATE TABLE IF NOT EXISTS service_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      date INTEGER NOT NULL,
      images TEXT,
      notes TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Budgets table
    `CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date INTEGER NOT NULL,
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
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Financial records table
    `CREATE TABLE IF NOT EXISTS financial_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      category TEXT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      date INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Payment requests table
    `CREATE TABLE IF NOT EXISTS payment_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technician_id INTEGER NOT NULL REFERENCES users(id),
      service_order_ids TEXT NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      request_date INTEGER NOT NULL DEFAULT (unixepoch()),
      reviewed_by INTEGER REFERENCES users(id),
      review_date INTEGER,
      notes TEXT,
      payment_date INTEGER,
      payment_method TEXT,
      payment_proof TEXT,
      payment_notes TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Audit logs table
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id),
      changes TEXT,
      description TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Schedules table
    `CREATE TABLE IF NOT EXISTS schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technician_id INTEGER NOT NULL REFERENCES users(id),
      client_id INTEGER NOT NULL REFERENCES clients(id),
      date INTEGER NOT NULL,
      period TEXT NOT NULL,
      service_type TEXT NOT NULL,
      vehicle TEXT NOT NULL,
      plate TEXT,
      location TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'scheduled',
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Company settings table
    `CREATE TABLE IF NOT EXISTS company_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Invoices table
    `CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      issue_date INTEGER NOT NULL,
      due_date INTEGER,
      payment_date INTEGER,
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
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`,

    // Refresh tokens table
    `CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      revoked_at INTEGER
    )`,
  ];

  // Create indices
  const indices = [
    'CREATE INDEX IF NOT EXISTS client_id_idx ON service_orders(client_id)',
    'CREATE INDEX IF NOT EXISTS technician_id_idx ON service_orders(technician_id)',
    'CREATE INDEX IF NOT EXISTS status_date_idx ON service_orders(status, date)',
    'CREATE INDEX IF NOT EXISTS budget_client_id_idx ON budgets(client_id)',
    'CREATE INDEX IF NOT EXISTS financial_user_id_idx ON financial_records(user_id)',
    'CREATE INDEX IF NOT EXISTS payment_technician_id_idx ON payment_requests(technician_id)',
    'CREATE INDEX IF NOT EXISTS payment_reviewed_by_idx ON payment_requests(reviewed_by)',
    'CREATE INDEX IF NOT EXISTS audit_user_id_idx ON audit_logs(user_id)',
    'CREATE INDEX IF NOT EXISTS audit_entity_type_id_idx ON audit_logs(entity_type, entity_id)',
    'CREATE INDEX IF NOT EXISTS schedule_client_id_idx ON schedules(client_id)',
    'CREATE INDEX IF NOT EXISTS schedule_technician_id_idx ON schedules(technician_id)',
    'CREATE INDEX IF NOT EXISTS schedule_created_by_idx ON schedules(created_by)',
    'CREATE INDEX IF NOT EXISTS invoice_manager_id_idx ON invoices(manager_id)',
    'CREATE INDEX IF NOT EXISTS invoice_created_by_idx ON invoices(created_by)',
    'CREATE INDEX IF NOT EXISTS refresh_token_user_id_idx ON refresh_tokens(user_id)',
  ];

  try {
    // Create tables
    for (const tableSQL of tables) {
      const tableName = tableSQL.match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1];
      console.log(`Creating table: ${tableName}`);
      await client.execute(tableSQL);
    }

    console.log('\n✓ All tables created successfully');

    // Create indices
    console.log('\nCreating indices...');
    for (const indexSQL of indices) {
      await client.execute(indexSQL);
    }

    console.log('✓ All indices created successfully\n');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  }
}

createTables()
  .then(() => {
    console.log('✅ Database schema initialized successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Failed to initialize database schema:', error);
    process.exit(1);
  });
