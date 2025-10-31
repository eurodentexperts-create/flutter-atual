import { db } from "./db";
import { auditLogs } from "@shared/schema";
import type { InsertAuditLog } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { log as logger } from "./utils/logger";

export async function createAuditLog(logData: InsertAuditLog) {
  try {
    const result = await db.insert(auditLogs).values(logData).returning();
    return result[0];
  } catch (error) {
    logger.error("Error creating audit log", { error });
    throw error;
  }
}

export async function getAuditLogsForEntity(entityType: string, entityId: number) {
  try {
    const logs = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        changes: auditLogs.changes,
        description: auditLogs.description,
        createdAt: auditLogs.createdAt,
        userId: auditLogs.userId,
      })
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityType, entityType),
          eq(auditLogs.entityId, entityId)
        )
      )
      .orderBy(desc(auditLogs.createdAt));
    
    return logs;
  } catch (error) {
    logger.error("Error fetching audit logs", { error });
    throw error;
  }
}

export async function getAllAuditLogs(limit = 100) {
  try {
    const logs = await db
      .select({
        id: auditLogs.id,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        action: auditLogs.action,
        changes: auditLogs.changes,
        description: auditLogs.description,
        createdAt: auditLogs.createdAt,
        userId: auditLogs.userId,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
    
    return logs;
  } catch (error) {
    logger.error("Error fetching all audit logs", { error });
    throw error;
  }
}

// Helper function to track service order changes
export async function logServiceOrderChange(
  action: 'created' | 'updated' | 'deleted' | 'status_changed',
  serviceOrderId: number,
  userId: number,
  oldData?: any,
  newData?: any,
  description?: string
) {
  const changes = action === 'updated' || action === 'status_changed' 
    ? JSON.stringify({ old: oldData, new: newData })
    : action === 'created' 
    ? JSON.stringify({ new: newData })
    : null;

  const defaultDescription = getDefaultDescription(action, 'ordem de serviço', newData);

  await createAuditLog({
    entityType: 'service_order',
    entityId: serviceOrderId,
    action,
    userId,
    changes,
    description: description || defaultDescription,
  });
}

// Helper function to track budget changes
export async function logBudgetChange(
  action: 'created' | 'updated' | 'deleted' | 'status_changed',
  budgetId: number,
  userId: number,
  oldData?: any,
  newData?: any,
  description?: string
) {
  const changes = action === 'updated' || action === 'status_changed' 
    ? JSON.stringify({ old: oldData, new: newData })
    : action === 'created' 
    ? JSON.stringify({ new: newData })
    : null;

  const defaultDescription = getDefaultDescription(action, 'orçamento', newData);

  await createAuditLog({
    entityType: 'budget',
    entityId: budgetId,
    action,
    userId,
    changes,
    description: description || defaultDescription,
  });
}

// Helper function to track client changes
export async function logClientChange(
  action: 'created' | 'updated' | 'deleted',
  clientId: number,
  userId: number,
  oldData?: any,
  newData?: any,
  description?: string
) {
  const changes = action === 'updated' 
    ? JSON.stringify({ old: oldData, new: newData })
    : action === 'created' 
    ? JSON.stringify({ new: newData })
    : null;

  const defaultDescription = getDefaultDescription(action, 'cliente', newData);

  await createAuditLog({
    entityType: 'client',
    entityId: clientId,
    action,
    userId,
    changes,
    description: description || defaultDescription,
  });
}

function getDefaultDescription(action: string, entityType: string, data?: any): string {
  switch (action) {
    case 'created':
      return `${entityType} criado${data?.name ? ` (${data.name})` : ''}`;
    case 'updated':
      return `${entityType} atualizado${data?.name ? ` (${data.name})` : ''}`;
    case 'deleted':
      return `${entityType} excluído${data?.name ? ` (${data.name})` : ''}`;
    case 'status_changed':
      return `Status do ${entityType} alterado${data?.status ? ` para ${data.status}` : ''}`;
    default:
      return `Ação realizada no ${entityType}`;
  }
}