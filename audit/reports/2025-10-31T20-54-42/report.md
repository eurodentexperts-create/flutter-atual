# 🔍 GSA Audit Report

**Generated**: 10/31/2025, 8:54:42 PM
**Commit**: fb6ce57
**Branch**: main
**Overall Score**: 0/100

## 📊 Summary

- **Total Findings**: 1452
- **Critical**: 4
- **High**: 175
- **Medium**: 966
- **Low**: 305
- **Info**: 2
- **Execution Time**: 88.07s

## 🚨 Critical Issues

### 1. Potential N+1 query problem in server/routes/reports.ts: Database query inside for loop
**Impact**: Severe performance degradation. For N items, this executes N+1 database queries instead of 1-2. On 100 items, this means 101 queries (potentially 10s+ response time). This is a critical bottleneck.
**Solution**: Use JOIN queries, eager loading, or batch queries. Drizzle ORM supports .with() for eager loading. Alternative: collect IDs and use .where(inArray()) to fetch related data in a single query.
**Files**: server/routes/reports.ts

```typescript
// BAD (N+1):
for (const order of orders) {
  const client = await db.query.clients.findFirst({ where: eq(clients.id, order.clientId) });
}

// GOOD (1 query with JOIN):
const ordersWithClients = await db.query.serviceOrders.findMany({
  with: { client: true }
});

// GOOD (2 queries total):
const clientIds = orders.map(o => o.clientId);
const clients = await db.query.clients.findMany({ where: inArray(clients.id, clientIds) });
```

### 2. Potential N+1 query problem in server/index.ts: Database query inside for loop
**Impact**: Severe performance degradation. For N items, this executes N+1 database queries instead of 1-2. On 100 items, this means 101 queries (potentially 10s+ response time). This is a critical bottleneck.
**Solution**: Use JOIN queries, eager loading, or batch queries. Drizzle ORM supports .with() for eager loading. Alternative: collect IDs and use .where(inArray()) to fetch related data in a single query.
**Files**: server/index.ts

```typescript
// BAD (N+1):
for (const order of orders) {
  const client = await db.query.clients.findFirst({ where: eq(clients.id, order.clientId) });
}

// GOOD (1 query with JOIN):
const ordersWithClients = await db.query.serviceOrders.findMany({
  with: { client: true }
});

// GOOD (2 queries total):
const clientIds = orders.map(o => o.clientId);
const clients = await db.query.clients.findMany({ where: inArray(clients.id, clientIds) });
```

### 3. Potential N+1 query problem in server/routes.ts: Database query inside for loop
**Impact**: Severe performance degradation. For N items, this executes N+1 database queries instead of 1-2. On 100 items, this means 101 queries (potentially 10s+ response time). This is a critical bottleneck.
**Solution**: Use JOIN queries, eager loading, or batch queries. Drizzle ORM supports .with() for eager loading. Alternative: collect IDs and use .where(inArray()) to fetch related data in a single query.
**Files**: server/routes.ts

```typescript
// BAD (N+1):
for (const order of orders) {
  const client = await db.query.clients.findFirst({ where: eq(clients.id, order.clientId) });
}

// GOOD (1 query with JOIN):
const ordersWithClients = await db.query.serviceOrders.findMany({
  with: { client: true }
});

// GOOD (2 queries total):
const clientIds = orders.map(o => o.clientId);
const clients = await db.query.clients.findMany({ where: inArray(clients.id, clientIds) });
```

### 4. Insecure password hashing (MD5/SHA) detected in server/routes.ts
**Impact**: MD5 and SHA algorithms are not suitable for password hashing. They are fast, which allows attackers to crack passwords quickly. Compromised password databases can be broken in hours.
**Solution**: Use bcrypt or argon2 for password hashing. These are specifically designed for passwords with built-in salting and configurable work factor.
**Files**: server/routes.ts

```typescript
import bcrypt from 'bcryptjs';

// Hash password:
const hashedPassword = await bcrypt.hash(password, 10);

// Verify password:
const isValid = await bcrypt.compare(password, hashedPassword);
```

## ⚠️ High Priority Issues

1. **High cyclomatic complexity (21) in function 'errorMap' (.cache/.bun/install/cache/zod@3.25.76/src/v3/locales/en.ts)** - Complex functions are hard to test, understand, and maintain. Increases bug likelihood and reduces code reliability.
2. **High cyclomatic complexity (33) in function 'arguments' (.cache/.bun/install/cache/zod@3.25.76/src/v3/locales/en.ts)** - Complex functions are hard to test, understand, and maintain. Increases bug likelihood and reduces code reliability.
3. **High cyclomatic complexity (33) in function 'return' (.cache/.bun/install/cache/zod@3.25.76/src/v3/locales/en.ts)** - Complex functions are hard to test, understand, and maintain. Increases bug likelihood and reduces code reliability.
4. **High cyclomatic complexity (22) in function 'getParsedType' (.cache/.bun/install/cache/zod@3.25.76/src/v3/helpers/util.ts)** - Complex functions are hard to test, understand, and maintain. Increases bug likelihood and reduces code reliability.
5. **Large file detected: .cache/.bun/install/cache/zod@3.25.76/src/v3/types.ts (5137 lines)** - Hard to maintain and navigate, increases cognitive load and reduces code comprehension. Large files often indicate poor separation of concerns.

## 🤖 Agent Summaries

### 🎨 code-reviewer ✅
- **Status**: success
- **Findings**: 1312 (0 critical, 148 high, 916 medium)
- **Execution Time**: 73.36s

**Top Issue**: High cyclomatic complexity (11) in function 'daysToMonthWeeks' (.cache/.bun/install/cache/react-day-picker@8.10.1/src/components/Table/utils/daysToMonthWeeks.ts)

### ⚙️ backend-auditor ✅
- **Status**: success
- **Findings**: 17 (3 critical, 6 high, 5 medium)
- **Execution Time**: 0.29s

**Top Issue**: Missing database index on service_orders/budgets/schedules.clientId foreign key column

### 🎯 uiux-inspector ✅
- **Status**: success
- **Findings**: 76 (0 critical, 8 high, 22 medium)
- **Execution Time**: 8.09s

**Top Issue**: Form inputs missing proper labels in client/src/components/ui/image-capture.tsx

### 🧪 qa-testing ✅
- **Status**: success
- **Findings**: 22 (0 critical, 4 high, 17 medium)
- **Execution Time**: 0.89s

**Top Issue**: No tests for invoices module (server/services/invoice)

### 🚀 devops-monitor ✅
- **Status**: success
- **Findings**: 7 (0 critical, 0 high, 3 medium)
- **Execution Time**: 1.69s

**Top Issue**: Incomplete caching configuration: Missing Node.js caches

### 🔒 security-auditor ✅
- **Status**: success
- **Findings**: 18 (1 critical, 9 high, 3 medium)
- **Execution Time**: 3.58s

**Top Issue**: Use of dangerouslySetInnerHTML in client/src/components/ui/chart.tsx without clear sanitization

---
*Generated by GSA Audit System*