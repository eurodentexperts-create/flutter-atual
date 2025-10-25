import { eq, desc, and, gte, lte, ne } from "drizzle-orm";
import { schedules, users, clients, type Schedule, type InsertSchedule } from "@shared/schema";
import { BaseService } from "../base.service";
import type { ScheduleWithRelations } from "../types";

export class ScheduleService extends BaseService {
  async getAll(): Promise<ScheduleWithRelations[]> {
    try {
      const allSchedules = await this.db.select().from(schedules)
        .leftJoin(users, eq(schedules.technicianId, users.id))
        .leftJoin(clients, eq(schedules.clientId, clients.id))
        .orderBy(desc(schedules.date));

      const result: ScheduleWithRelations[] = [];
      for (const row of allSchedules) {
        const createdByUser = row.schedules.createdBy 
          ? await this.db.select().from(users).where(eq(users.id, row.schedules.createdBy)).then(r => r[0])
          : null;
        
        const { password: techPass, ...safeTech } = row.users || {};
        const { password: createdPass, ...safeCreated } = createdByUser || {};
        
        result.push({
          ...row.schedules,
          technician: row.users ? safeTech as any : null,
          client: row.clients || null,
          createdByUser: createdByUser ? safeCreated as any : null,
        });
      }

      return result;
    } catch (error) {
      this.logError('Error getting all schedules', error);
      throw error;
    }
  }

  async getById(id: number): Promise<ScheduleWithRelations | undefined> {
    try {
      const [result] = await this.db.select().from(schedules)
        .leftJoin(users, eq(schedules.technicianId, users.id))
        .leftJoin(clients, eq(schedules.clientId, clients.id))
        .where(eq(schedules.id, id));

      if (!result) return undefined;

      const createdByUser = result.schedules.createdBy
        ? await this.db.select().from(users).where(eq(users.id, result.schedules.createdBy)).then(r => r[0])
        : null;

      const { password: techPass, ...safeTech } = result.users || {};
      const { password: createdPass, ...safeCreated } = createdByUser || {};

      return {
        ...result.schedules,
        technician: result.users ? safeTech as any : null,
        client: result.clients || null,
        createdByUser: createdByUser ? safeCreated as any : null,
      };
    } catch (error) {
      this.logError('Error getting schedule by ID', error);
      throw error;
    }
  }

  async getByTechnician(technicianId: number): Promise<Schedule[]> {
    try {
      return await this.db.select().from(schedules)
        .where(eq(schedules.technicianId, technicianId))
        .orderBy(desc(schedules.date));
    } catch (error) {
      this.logError('Error getting schedules by technician', error);
      throw error;
    }
  }

  async getByDate(date: Date): Promise<Schedule[]> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      return await this.db.select().from(schedules)
        .where(and(
          gte(schedules.date, startOfDay),
          lte(schedules.date, endOfDay)
        ))
        .orderBy(schedules.date);
    } catch (error) {
      this.logError('Error getting schedules by date', error);
      throw error;
    }
  }

  async checkAvailability(technicianId: number, date: Date, excludeId?: number): Promise<boolean> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const conditions = [
        eq(schedules.technicianId, technicianId),
        gte(schedules.date, startOfDay),
        lte(schedules.date, endOfDay),
        ne(schedules.status, 'cancelled' as any)
      ];

      if (excludeId) {
        conditions.push(ne(schedules.id, excludeId));
      }

      const existingSchedules = await this.db.select().from(schedules)
        .where(and(...conditions));

      return existingSchedules.length === 0;
    } catch (error) {
      this.logError('Error checking availability', error);
      return false;
    }
  }

  async checkClientConflict(clientId: number, date: Date, period: string): Promise<boolean> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const existingSchedules = await this.db.select().from(schedules)
        .where(and(
          eq(schedules.clientId, clientId),
          gte(schedules.date, startOfDay),
          lte(schedules.date, endOfDay),
          ne(schedules.status, 'cancelled' as any)
        ));

      if (existingSchedules.length === 0) return false;

      for (const schedule of existingSchedules) {
        if (schedule.period === 'full_day') return true;
        if (period === 'full_day') return true;
        if (schedule.period === period) return true;
      }

      return false;
    } catch (error) {
      this.logError('Error checking client conflict', error);
      return false;
    }
  }

  async create(insertSchedule: InsertSchedule): Promise<Schedule> {
    try {
      const isAvailable = await this.checkAvailability(
        insertSchedule.technicianId!,
        insertSchedule.date
      );

      if (!isAvailable) {
        throw new Error('Technician not available at this time');
      }

      const [created] = await this.db.insert(schedules).values(insertSchedule).returning();
      this.log('Schedule created successfully', { id: created.id, date: created.date });
      return created;
    } catch (error) {
      this.logError('Error creating schedule', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertSchedule>): Promise<Schedule | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { id });
        const [existing] = await this.db.select().from(schedules)
          .where(eq(schedules.id, id));
        return existing || undefined;
      }
      
      if (sanitizedData.technicianId && sanitizedData.date) {
        const isAvailable = await this.checkAvailability(
          sanitizedData.technicianId,
          sanitizedData.date,
          id
        );

        if (!isAvailable) {
          throw new Error('Technician not available at this time');
        }
      }

      const [updated] = await this.db.update(schedules).set(sanitizedData)
        .where(eq(schedules.id, id)).returning();

      if (updated) {
        this.log('Schedule updated successfully', { id });
      }
      return updated || undefined;
    } catch (error) {
      this.logError('Error updating schedule', error);
      throw error;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(schedules).where(eq(schedules.id, id));
      this.log('Schedule deleted successfully', { id });
      return true;
    } catch (error) {
      this.logError('Error deleting schedule', error);
      return false;
    }
  }

  async deleteAll(): Promise<number> {
    try {
      const allSchedules = await this.db.select().from(schedules);
      const count = allSchedules.length;
      await this.db.delete(schedules);
      this.log('All schedules deleted', { count });
      return count;
    } catch (error) {
      this.logError('Error deleting all schedules', error);
      return 0;
    }
  }
}

export const scheduleService = new ScheduleService();
