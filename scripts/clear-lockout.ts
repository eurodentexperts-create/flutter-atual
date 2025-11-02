import { resetFailedLogins, getLockoutStats } from '../server/middleware/rate-limit';

const username = process.argv[2];

if (!username) {
  console.log('❌ Usage: bun run scripts/clear-lockout.ts <username>');
  console.log('\nExample: bun run scripts/clear-lockout.ts arf.martelinho');
  process.exit(1);
}

console.log(`🔓 Clearing lockout for user: ${username}\n`);

// Get current stats before clearing
const statsBefore = getLockoutStats();
console.log('Current lockout statistics:');
console.log(`  - Total tracked accounts: ${statsBefore.totalTracked}`);
console.log(`  - Currently locked accounts: ${statsBefore.totalLocked}\n`);

// Clear the lockout
resetFailedLogins(username);

console.log(`✅ Lockout cleared for user: ${username}`);
console.log('\nThe user can now attempt to login again.');
console.log('⚠️  Note: This clears the in-memory lockout. If the server restarts, all lockouts are automatically cleared.\n');

// Get stats after clearing
const statsAfter = getLockoutStats();
console.log('Updated lockout statistics:');
console.log(`  - Total tracked accounts: ${statsAfter.totalTracked}`);
console.log(`  - Currently locked accounts: ${statsAfter.totalLocked}\n`);
