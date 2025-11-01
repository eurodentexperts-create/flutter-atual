import { createClient } from '@libsql/client';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

async function syncPaymentRequests() {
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

  console.log('Synchronizing payment requests with service orders...\n');

  try {
    // 1. Buscar todas as payment requests que não estão 'paid'
    const unpaidRequests = await db.execute(`
      SELECT id, status, service_order_ids, technician_id, total_amount 
      FROM payment_requests 
      WHERE status != 'paid'
      ORDER BY id
    `);
    
    console.log(`Found ${unpaidRequests.rows.length} payment requests that are not 'paid'\n`);
    
    let updatedCount = 0;
    
    for (const request of unpaidRequests.rows) {
      const requestId = request.id;
      const currentStatus = request.status;
      
      try {
        // Parse service order IDs
        const orderIds = JSON.parse(request.service_order_ids as string);
        
        if (!Array.isArray(orderIds) || orderIds.length === 0) {
          console.log(`⚠️  Request #${requestId}: No service orders found, skipping`);
          continue;
        }
        
        // 2. Verificar o status de cada OS
        let allPaid = true;
        const osStatuses: string[] = [];
        
        for (const orderId of orderIds) {
          const osResult = await db.execute({
            sql: 'SELECT id, status FROM service_orders WHERE id = ?',
            args: [orderId]
          });
          
          if (osResult.rows.length === 0) {
            console.log(`⚠️  Request #${requestId}: OS #${orderId} not found`);
            allPaid = false;
            break;
          }
          
          const osStatus = osResult.rows[0].status as string;
          osStatuses.push(`#${orderId}:${osStatus}`);
          
          if (osStatus !== 'paid') {
            allPaid = false;
          }
        }
        
        // 3. Se todas as OSs estão 'paid', atualizar a payment request
        if (allPaid) {
          await db.execute({
            sql: 'UPDATE payment_requests SET status = ?, payment_date = ? WHERE id = ?',
            args: ['paid', new Date().toISOString(), requestId]
          });
          
          console.log(`✅ Request #${requestId}: Updated to 'paid' (was '${currentStatus}')`);
          console.log(`   Service Orders: ${osStatuses.join(', ')}`);
          updatedCount++;
        } else {
          console.log(`⏭️  Request #${requestId}: Not all orders are paid (${currentStatus})`);
          console.log(`   Service Orders: ${osStatuses.join(', ')}`);
        }
        
      } catch (error) {
        console.error(`❌ Error processing request #${requestId}:`, error instanceof Error ? error.message : String(error));
      }
    }
    
    console.log(`\n✅ Synchronization completed!`);
    console.log(`   Total requests checked: ${unpaidRequests.rows.length}`);
    console.log(`   Requests updated to 'paid': ${updatedCount}`);
    
  } catch (error) {
    console.error('❌ Synchronization failed:', error instanceof Error ? error.message : String(error));
    throw error;
  } finally {
    db.close();
  }
}

syncPaymentRequests().catch(console.error);
