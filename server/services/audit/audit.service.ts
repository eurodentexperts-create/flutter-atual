import { eq, desc, and, sql, gte, lte, or } from "drizzle-orm";
import { auditLogs, users, type AuditLog, type InsertAuditLog } from "@shared/schema";
import { BaseService } from "../base.service";
import type { AuditLogFilters, AuditLogSummary, AuditLogWithUser } from "../types";
import { userService } from "../user";

export class AuditService extends BaseService {
  async create(auditLog: InsertAuditLog): Promise<AuditLog> {
    try {
      await this.db.insert(auditLogs).values(auditLog);
      const [log] = await this.db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(1);
      this.log('Audit log created', { entityType: log.entityType, action: log.action });
      return log;
    } catch (error) {
      this.logError('Error creating audit log', error);
      throw error;
    }
  }

  async getForEntity(entityType: string, entityId: number): Promise<AuditLog[]> {
    try {
      return await this.db.select().from(auditLogs)
        .where(and(eq(auditLogs.entityType, entityType), eq(auditLogs.entityId, entityId)))
        .orderBy(desc(auditLogs.createdAt));
    } catch (error) {
      this.logError('Error getting audit logs for entity', error);
      throw error;
    }
  }

  async getAll(limit: number = 50): Promise<AuditLogWithUser[]> {
    try {
      const rawLogs = await this.db.select({
        id: auditLogs.id, entityType: auditLogs.entityType, entityId: auditLogs.entityId,
        action: auditLogs.action, userId: auditLogs.userId, description: auditLogs.description,
        createdAt: auditLogs.createdAt, changes: sql<string | null>`NULL`.as('changes')
      }).from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);

      const userIds = Array.from(new Set(rawLogs.map(log => log.userId)));
      const usersMap = new Map<number, string>();
      for (const userId of userIds) {
        const user = await userService.getById(userId);
        if (user) usersMap.set(userId, user.name);
      }
      
      return rawLogs.map(log => ({ ...log, userName: usersMap.get(log.userId) || null }));
    } catch (error) {
      this.logError('Error getting all audit logs', error);
      throw error;
    }
  }

  async getFiltered(filters: AuditLogFilters): Promise<AuditLogWithUser[]> {
    try {
      const conditions = [];
      if (filters.dateFrom) conditions.push(gte(auditLogs.createdAt, new Date(filters.dateFrom)));
      if (filters.dateTo) conditions.push(lte(auditLogs.createdAt, new Date(filters.dateTo)));
      if (filters.entityType) conditions.push(eq(auditLogs.entityType, filters.entityType));
      if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
      if (filters.userId) conditions.push(eq(auditLogs.userId, filters.userId));

      const logs = await this.db.select().from(auditLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(auditLogs.createdAt));

      const userIds = Array.from(new Set(logs.map(log => log.userId)));
      const usersMap = new Map<number, string>();
      for (const userId of userIds) {
        const user = await userService.getById(userId);
        if (user) usersMap.set(userId, user.name);
      }
      
      return logs.map(log => ({ ...log, userName: usersMap.get(log.userId) || null }));
    } catch (error) {
      this.logError('Error getting filtered audit logs', error);
      throw error;
    }
  }

  async getSummary(filters: { dateFrom?: string; dateTo?: string }): Promise<AuditLogSummary> {
    try {
      const conditions = [];
      if (filters.dateFrom) conditions.push(gte(auditLogs.createdAt, new Date(filters.dateFrom)));
      if (filters.dateTo) conditions.push(lte(auditLogs.createdAt, new Date(filters.dateTo)));

      const logs = await this.db.select().from(auditLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);

      const todayLogs = logs.filter(log => new Date(log.createdAt) >= today).length;
      const weekLogs = logs.filter(log => new Date(log.createdAt) >= weekAgo).length;

      const userCounts = new Map<number, number>();
      logs.forEach(log => userCounts.set(log.userId, (userCounts.get(log.userId) || 0) + 1));
      const topUserIds = Array.from(userCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const topUsers = await Promise.all(topUserIds.map(async ([userId, count]) => {
        const user = await userService.getById(userId);
        return { userId, userName: user?.name || 'Unknown', count };
      }));

      const actionCounts = new Map<string, number>();
      logs.forEach(log => actionCounts.set(log.action, (actionCounts.get(log.action) || 0) + 1));
      const topActions = Array.from(actionCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5)
        .map(([action, count]) => ({ action, count }));

      const entityCounts = new Map<string, number>();
      logs.forEach(log => entityCounts.set(log.entityType, (entityCounts.get(log.entityType) || 0) + 1));
      const topEntities = Array.from(entityCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5)
        .map(([entityType, count]) => ({ entityType, count }));

      const criticalActions = logs.filter(log => 
        ['delete', 'issue', 'cancel', 'approve', 'reject'].includes(log.action.toLowerCase())
      ).length;

      const recentAlerts = logs
        .filter(log => ['delete', 'issue', 'cancel'].includes(log.action.toLowerCase()))
        .slice(0, 5);

      return { totalLogs: logs.length, todayLogs, weekLogs, topUsers, topActions, topEntities, criticalActions, recentAlerts };
    } catch (error) {
      this.logError('Error getting audit summary', error);
      throw error;
    }
  }
}

export const auditService = new AuditService();
