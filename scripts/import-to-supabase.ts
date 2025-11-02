import postgres from 'postgres';
import { readFileSync } from 'fs';

const sql = postgres(process.env.SUPABASE_DATABASE_URL!, { max: 10 });

// Fix invalid dates from Turso
function fixDate(dateStr: any): string | null {
  if (!dateStr) return null;
  
  try {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    
    // If year is unreasonable (before 1900 or after 2100), use current date
    if (year < 1900 || year > 2100 || isNaN(year)) {
      console.warn('  ⚠️  Fixed invalid date:', dateStr, '-> using NOW()');
      return new Date().toISOString();
    }
    
    return date.toISOString();
  } catch {
    console.warn('  ⚠️  Fixed corrupted date:', dateStr, '-> using NOW()');
    return new Date().toISOString();
  }
}

interface BackupData {
  data: {
    users: any[];
    clients: any[];
    serviceOrders: any[];
    budgets: any[];
    financialRecords: any[];
    paymentRequests: any[];
    schedules: any[];
    auditLogs: any[];
    companySettings?: any[];
    invoices?: any[];
    refreshTokens?: any[];
  };
}

async function importData() {
  console.log('📦 Loading backup data...');
  
  const backupFile = 'migration-backup/turso-export-2025-11-02T19-53-09.448Z.json';
  const backupFile_data: BackupData = JSON.parse(readFileSync(backupFile, 'utf-8'));
  const backup = backupFile_data.data;
  
  console.log('\n📊 Backup contains:');
  console.log('  - Users:', backup.users?.length || 0);
  console.log('  - Clients:', backup.clients?.length || 0);
  console.log('  - Service Orders:', backup.serviceOrders?.length || 0);
  console.log('  - Budgets:', backup.budgets?.length || 0);
  console.log('  - Financial Records:', backup.financialRecords?.length || 0);
  console.log('  - Payment Requests:', backup.paymentRequests?.length || 0);
  console.log('  - Schedules:', backup.schedules?.length || 0);
  console.log('  - Audit Logs:', backup.auditLogs?.length || 0);
  console.log('  - Company Settings:', backup.companySettings?.length || 0);
  console.log('  - Invoices:', backup.invoices?.length || 0);
  console.log('  - Refresh Tokens:', backup.refreshTokens?.length || 0);

  try {
    // Import in order (respecting foreign keys)
    
    // 1. Users
    if (backup.users?.length > 0) {
      console.log('\n📥 Importing users...');
      for (const user of backup.users) {
        await sql`
          INSERT INTO users (
            id, username, password, name, role, client_access,
            fiscal_name, nif, fiscal_address, postal_code, city, country,
            invoice_email, created_at
          ) VALUES (
            ${user.id}, ${user.username}, ${user.password}, ${user.name},
            ${user.role}, ${user.clientAccess}, ${user.fiscalName}, ${user.nif},
            ${user.fiscalAddress}, ${user.postalCode}, ${user.city}, ${user.country},
            ${user.invoiceEmail}, ${fixDate(user.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.users.length, 'users');
    }

    // 2. Clients
    if (backup.clients?.length > 0) {
      console.log('\n📥 Importing clients...');
      for (const client of backup.clients) {
        await sql`
          INSERT INTO clients (id, name, location, created_at)
          VALUES (${client.id}, ${client.name}, ${client.location}, ${fixDate(client.createdAt)})
        `;
      }
      console.log('  ✅ Imported', backup.clients.length, 'clients');
    }

    // 3. Refresh Tokens
    if (backup.refreshTokens?.length > 0) {
      console.log('\n📥 Importing refresh tokens...');
      for (const token of backup.refreshTokens) {
        await sql`
          INSERT INTO refresh_tokens (id, user_id, token, expires_at, created_at)
          VALUES (${token.id}, ${token.userId}, ${token.token}, ${fixDate(token.expiresAt)}, ${fixDate(token.createdAt)})
        `;
      }
      console.log('  ✅ Imported', backup.refreshTokens.length, 'refresh tokens');
    }

    // 4. Service Orders
    if (backup.serviceOrders?.length > 0) {
      console.log('\n📥 Importing service orders...');
      for (const so of backup.serviceOrders) {
        await sql`
          INSERT INTO service_orders (
            id, client_id, technician_id, vehicle, plate, chassis, service_type,
            worked_parts, aw_count, service_value, admin_value, status, date,
            images, notes, created_at
          ) VALUES (
            ${so.id}, ${so.clientId}, ${so.technicianId}, ${so.vehicle}, ${so.plate},
            ${so.chassis}, ${so.serviceType}, ${so.workedParts}, ${so.awCount},
            ${so.serviceValue}, ${so.adminValue}, ${so.status}, ${fixDate(so.date)},
            ${so.images}, ${so.notes}, ${fixDate(so.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.serviceOrders.length, 'service orders');
    }

    // 5. Budgets
    if (backup.budgets?.length > 0) {
      console.log('\n📥 Importing budgets...');
      for (const budget of backup.budgets) {
        await sql`
          INSERT INTO budgets (
            id, date, client_id, vehicle, plate, chassis, vehicle_damage,
            vehicle_image, images, total_value, total_aw, status, public_token, created_at
          ) VALUES (
            ${budget.id}, ${fixDate(budget.date)}, ${budget.clientId}, ${budget.vehicle},
            ${budget.plate}, ${budget.chassis}, ${budget.vehicleDamage},
            ${budget.vehicleImage}, ${budget.images}, ${budget.totalValue},
            ${budget.totalAW}, ${budget.status}, ${budget.publicToken}, ${fixDate(budget.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.budgets.length, 'budgets');
    }

    // 6. Financial Records
    if (backup.financialRecords?.length > 0) {
      console.log('\n📥 Importing financial records...');
      for (const fr of backup.financialRecords) {
        await sql`
          INSERT INTO financial_records (
            id, type, amount, description, category, user_id, date, created_at
          ) VALUES (
            ${fr.id}, ${fr.type}, ${fr.amount}, ${fr.description}, ${fr.category},
            ${fr.userId}, ${fixDate(fr.date)}, ${fixDate(fr.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.financialRecords.length, 'financial records');
    }

    // 7. Payment Requests
    if (backup.paymentRequests?.length > 0) {
      console.log('\n📥 Importing payment requests...');
      for (const pr of backup.paymentRequests) {
        await sql`
          INSERT INTO payment_requests (
            id, technician_id, service_order_ids, total_amount, status, request_date,
            reviewed_by, review_date, notes, payment_date, payment_method,
            payment_proof, payment_notes, created_at
          ) VALUES (
            ${pr.id}, ${pr.technicianId}, ${pr.serviceOrderIds}, ${pr.totalAmount},
            ${pr.status}, ${fixDate(pr.requestDate)}, ${pr.reviewedBy}, ${fixDate(pr.reviewDate)},
            ${pr.notes}, ${fixDate(pr.paymentDate)}, ${pr.paymentMethod}, ${pr.paymentProof},
            ${pr.paymentNotes}, ${fixDate(pr.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.paymentRequests.length, 'payment requests');
    }

    // 8. Schedules
    if (backup.schedules?.length > 0) {
      console.log('\n📥 Importing schedules...');
      for (const schedule of backup.schedules) {
        await sql`
          INSERT INTO schedules (
            id, technician_id, client_id, date, period, service_type, vehicle,
            plate, location, notes, status, created_by, created_at, updated_at
          ) VALUES (
            ${schedule.id}, ${schedule.technicianId}, ${schedule.clientId},
            ${fixDate(schedule.date)}, ${schedule.period}, ${schedule.serviceType},
            ${schedule.vehicle}, ${schedule.plate}, ${schedule.location},
            ${schedule.notes}, ${schedule.status}, ${schedule.createdBy},
            ${fixDate(schedule.createdAt)}, ${fixDate(schedule.updatedAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.schedules.length, 'schedules');
    }

    // 9. Audit Logs
    if (backup.auditLogs?.length > 0) {
      console.log('\n📥 Importing audit logs...');
      for (const log of backup.auditLogs) {
        await sql`
          INSERT INTO audit_logs (
            id, entity_type, entity_id, action, user_id, changes, description, created_at
          ) VALUES (
            ${log.id}, ${log.entityType}, ${log.entityId}, ${log.action},
            ${log.userId}, ${log.changes}, ${log.description}, ${fixDate(log.createdAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.auditLogs.length, 'audit logs');
    }

    // 10. Company Settings
    if (backup.companySettings?.length > 0) {
      console.log('\n📥 Importing company settings...');
      for (const cs of backup.companySettings) {
        await sql`
          INSERT INTO company_settings (
            id, company_name, trade_name, nif, fiscal_address, postal_code, city, country,
            cae, email, phone, website, logo_url, invoice_prefix,
            next_invoice_number_ft, next_invoice_number_fr,
            next_invoice_number_nc, next_invoice_number_nd,
            default_vat_rate, vat_exemption_reason,
            atcud_validation_code_ft, atcud_series_ft,
            atcud_validation_code_fr, atcud_series_fr,
            atcud_validation_code_nc, atcud_series_nc,
            atcud_validation_code_nd, atcud_series_nd,
            certificate_password, bank_name, iban, swift,
            created_at, updated_at
          ) VALUES (
            ${cs.id}, ${cs.companyName}, ${cs.tradeName}, ${cs.nif}, ${cs.fiscalAddress},
            ${cs.postalCode}, ${cs.city}, ${cs.country}, ${cs.cae}, ${cs.email}, ${cs.phone},
            ${cs.website}, ${cs.logoUrl}, ${cs.invoicePrefix}, ${cs.nextInvoiceNumberFT},
            ${cs.nextInvoiceNumberFR}, ${cs.nextInvoiceNumberNC}, ${cs.nextInvoiceNumberND},
            ${cs.defaultVatRate}, ${cs.vatExemptionReason}, ${cs.atcudValidationCodeFT},
            ${cs.atcudSeriesFT}, ${cs.atcudValidationCodeFR}, ${cs.atcudSeriesFR},
            ${cs.atcudValidationCodeNC}, ${cs.atcudSeriesNC}, ${cs.atcudValidationCodeND},
            ${cs.atcudSeriesND}, ${cs.certificatePassword}, ${cs.bankName}, ${cs.iban},
            ${cs.swift}, ${fixDate(cs.createdAt)}, ${fixDate(cs.updatedAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.companySettings.length, 'company settings');
    }

    // 11. Invoices
    if (backup.invoices?.length > 0) {
      console.log('\n📥 Importing invoices...');
      for (const inv of backup.invoices) {
        await sql`
          INSERT INTO invoices (
            id, invoice_number, serie, year, sequential_number, manager_id,
            manager_fiscal_name, manager_nif, manager_address, manager_city,
            manager_postal_code, manager_country, manager_email, service_order_ids,
            items, subtotal, vat_rate, vat_amount, total, vat_exemption_reason,
            issue_date, due_date, payment_date, status, atcud, hash, qr_code,
            payment_method, payment_reference, pdf_path, notes, internal_notes,
            created_by, created_at, updated_at
          ) VALUES (
            ${inv.id}, ${inv.invoiceNumber}, ${inv.serie}, ${inv.year},
            ${inv.sequentialNumber}, ${inv.managerId}, ${inv.managerFiscalName},
            ${inv.managerNif}, ${inv.managerAddress}, ${inv.managerCity},
            ${inv.managerPostalCode}, ${inv.managerCountry}, ${inv.managerEmail},
            ${inv.serviceOrderIds}, ${inv.items}, ${inv.subtotal}, ${inv.vatRate},
            ${inv.vatAmount}, ${inv.total}, ${inv.vatExemptionReason}, ${fixDate(inv.issueDate)},
            ${fixDate(inv.dueDate)}, ${fixDate(inv.paymentDate)}, ${inv.status}, ${inv.atcud}, ${inv.hash},
            ${inv.qrCode}, ${inv.paymentMethod}, ${inv.paymentReference}, ${inv.pdfPath},
            ${inv.notes}, ${inv.internalNotes}, ${inv.createdBy}, ${fixDate(inv.createdAt)},
            ${fixDate(inv.updatedAt)}
          )
        `;
      }
      console.log('  ✅ Imported', backup.invoices.length, 'invoices');
    }

    // Fix sequences to continue from max ID
    console.log('\n🔧 Fixing sequences...');
    
    const tables = [
      'users', 'clients', 'service_orders', 'budgets', 'financial_records',
      'payment_requests', 'schedules', 'audit_logs', 'company_settings',
      'invoices', 'refresh_tokens'
    ];
    
    for (const table of tables) {
      await sql.unsafe(`
        SELECT setval(
          pg_get_serial_sequence('${table}', 'id'),
          COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1,
          false
        )
      `);
    }
    
    console.log('  ✅ Sequences fixed');

    console.log('\n🎉 All data imported successfully!');
    
  } catch (error) {
    console.error('\n❌ Import error:', error);
    throw error;
  } finally {
    await sql.end();
  }
}

importData().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
