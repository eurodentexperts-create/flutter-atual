import { createClient } from '@libsql/client';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

async function addPaymentFields() {
  // Determine database URL and auth token
  const isLocal = fs.existsSync('local.db') && !process.env.TURSO_DATABASE_URL;
  const dbUrl = isLocal 
    ? 'file:local.db' 
    : process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || 'file:local.db';
  
  const authToken = isLocal ? undefined : process.env.TURSO_AUTH_TOKEN;
  
  console.log(`Connecting to: ${isLocal ? 'local.db (SQLite)' : 'Turso (remote)'}`);
  
  const db = createClient({
    url: dbUrl,
    authToken,
  });

  console.log('Adding payment fields to payment_requests table...');

  try {
    // Add payment_date column
    await db.execute(`
      ALTER TABLE payment_requests ADD COLUMN payment_date INTEGER
    `);
    console.log('✓ Added payment_date column');
  } catch (e: any) {
    if (e.message?.includes('duplicate column name')) {
      console.log('✓ payment_date column already exists');
    } else {
      console.error('Error adding payment_date:', e.message);
    }
  }

  try {
    // Add payment_method column
    await db.execute(`
      ALTER TABLE payment_requests ADD COLUMN payment_method TEXT
    `);
    console.log('✓ Added payment_method column');
  } catch (e: any) {
    if (e.message?.includes('duplicate column name')) {
      console.log('✓ payment_method column already exists');
    } else {
      console.error('Error adding payment_method:', e.message);
    }
  }

  try {
    // Add payment_proof column
    await db.execute(`
      ALTER TABLE payment_requests ADD COLUMN payment_proof TEXT
    `);
    console.log('✓ Added payment_proof column');
  } catch (e: any) {
    if (e.message?.includes('duplicate column name')) {
      console.log('✓ payment_proof column already exists');
    } else {
      console.error('Error adding payment_proof:', e.message);
    }
  }

  try {
    // Add payment_notes column
    await db.execute(`
      ALTER TABLE payment_requests ADD COLUMN payment_notes TEXT
    `);
    console.log('✓ Added payment_notes column');
  } catch (e: any) {
    if (e.message?.includes('duplicate column name')) {
      console.log('✓ payment_notes column already exists');
    } else {
      console.error('Error adding payment_notes:', e.message);
    }
  }

  console.log('\n✅ Migration completed successfully!');
  
  db.close();
}

addPaymentFields().catch(console.error);
