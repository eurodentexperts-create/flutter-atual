import { createClient } from '@libsql/client';

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

async function verifyData() {
  console.log('🔍 Verifying restored data...\n');

  try {
    // Count users
    const usersCount = await client.execute('SELECT COUNT(*) as count FROM users');
    console.log(`✓ Users: ${usersCount.rows[0].count}`);

    // Count clients
    const clientsCount = await client.execute('SELECT COUNT(*) as count FROM clients');
    console.log(`✓ Clients: ${clientsCount.rows[0].count}`);

    // Count service orders
    const ordersCount = await client.execute('SELECT COUNT(*) as count FROM service_orders');
    console.log(`✓ Service Orders: ${ordersCount.rows[0].count}`);

    // Count budgets
    const budgetsCount = await client.execute('SELECT COUNT(*) as count FROM budgets');
    console.log(`✓ Budgets: ${budgetsCount.rows[0].count}`);

    // Count financial records
    const financialCount = await client.execute('SELECT COUNT(*) as count FROM financial_records');
    console.log(`✓ Financial Records: ${financialCount.rows[0].count}`);

    // Count payment requests
    const paymentsCount = await client.execute('SELECT COUNT(*) as count FROM payment_requests');
    console.log(`✓ Payment Requests: ${paymentsCount.rows[0].count}`);

    // Count schedules
    const schedulesCount = await client.execute('SELECT COUNT(*) as count FROM schedules');
    console.log(`✓ Schedules: ${schedulesCount.rows[0].count}`);

    // Count audit logs
    const auditCount = await client.execute('SELECT COUNT(*) as count FROM audit_logs');
    console.log(`✓ Audit Logs: ${auditCount.rows[0].count}`);

    // Sample some users
    console.log('\n📋 Sample Users:');
    const users = await client.execute('SELECT id, username, name, role FROM users LIMIT 5');
    users.rows.forEach(user => {
      console.log(`   - ${user.name} (@${user.username}) - ${user.role}`);
    });

    // Sample some clients
    console.log('\n📋 Sample Clients:');
    const clients = await client.execute('SELECT id, name, location FROM clients LIMIT 5');
    clients.rows.forEach(client => {
      console.log(`   - ${client.name} (${client.location})`);
    });

    // Sample some service orders
    console.log('\n📋 Sample Service Orders:');
    const orders = await client.execute(`
      SELECT id, vehicle, status, service_type 
      FROM service_orders 
      ORDER BY id DESC 
      LIMIT 5
    `);
    orders.rows.forEach(order => {
      console.log(`   - #${order.id}: ${order.vehicle} - ${order.status} (${order.service_type})`);
    });

    console.log('\n✅ Data verification completed successfully!');
  } catch (error) {
    console.error('❌ Error verifying data:', error);
    throw error;
  }
}

verifyData()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to verify data:', error);
    process.exit(1);
  });
