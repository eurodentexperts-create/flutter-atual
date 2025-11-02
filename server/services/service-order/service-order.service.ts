import { eq, desc, and, gte, lte, or, sql, inArray } from "drizzle-orm";
import { serviceOrders, users, clients, type ServiceOrder, type InsertServiceOrder } from "@shared/schema";
import { BaseService } from "../base.service";
import type { ServiceOrderWithRelations } from "../types";
import type { PaginationParams, PaginatedResponse } from "../types/pagination";
import { createPaginatedResponse } from "../types/pagination";

export class ServiceOrderService extends BaseService {
  async getAll(): Promise<ServiceOrderWithRelations[]> {
    try {
      // Exclude images field to avoid memory issues (use getAllForBackup for complete data)
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .orderBy(desc(serviceOrders.createdAt));

      return orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            images: null,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          images: null,
          technician: safeTech as any,
          client: row.client,
        };
      });
    } catch (error) {
      this.logError('Error getting all service orders', error);
      throw error;
    }
  }

  async getAllForBackup(): Promise<ServiceOrderWithRelations[]> {
    try {
      // Include all fields including images (Cloudinary URLs) for complete backup
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        images: serviceOrders.images,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .orderBy(desc(serviceOrders.createdAt));

      return orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          technician: safeTech as any,
          client: row.client,
        };
      });
    } catch (error) {
      this.logError('Error getting all service orders for backup', error);
      throw error;
    }
  }

  async getAllPaginated(params: PaginationParams): Promise<PaginatedResponse<ServiceOrderWithRelations>> {
    try {
      // Count total records
      const [countResult] = await this.db.select({ count: sql<number>`count(*)` })
        .from(serviceOrders);
      const total = Number(countResult.count);

      // Fetch paginated data
      const offset = (params.page - 1) * params.limit;
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .orderBy(desc(serviceOrders.createdAt))
        .limit(params.limit)
        .offset(offset);

      const mappedOrders = orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            images: null,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          images: null,
          technician: safeTech as any,
          client: row.client,
        };
      });

      this.log('Service orders fetched (paginated)', { page: params.page, limit: params.limit, total });
      return createPaginatedResponse(mappedOrders, total, params);
    } catch (error) {
      this.logError('Error getting paginated service orders', error);
      throw error;
    }
  }

  async getAllPaginatedForBackup(params: PaginationParams): Promise<PaginatedResponse<ServiceOrderWithRelations>> {
    try {
      // Count total records
      const [countResult] = await this.db.select({ count: sql<number>`count(*)` })
        .from(serviceOrders);
      const total = Number(countResult.count);

      // Fetch paginated data WITH images
      const offset = (params.page - 1) * params.limit;
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        images: serviceOrders.images,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .orderBy(desc(serviceOrders.createdAt))
        .limit(params.limit)
        .offset(offset);

      const mappedOrders = orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData} = row;
          return {
            ...orderData,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          technician: safeTech as any,
          client: row.client,
        };
      });

      this.log('Service orders fetched for backup (paginated)', { page: params.page, limit: params.limit, total });
      return createPaginatedResponse(mappedOrders, total, params);
    } catch (error) {
      this.logError('Error getting paginated service orders for backup', error);
      throw error;
    }
  }

  async getById(id: number): Promise<ServiceOrderWithRelations | undefined> {
    try {
      // Include all fields including images for single record
      const [result] = await this.db.select().from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .where(eq(serviceOrders.id, id));

      if (!result) return undefined;

      if (!result.users || !result.clients) {
        return {
          ...result.service_orders,
          technician: null,
          client: null,
        };
      }

      const { password, ...safeTech } = result.users;
      return {
        ...result.service_orders,
        technician: safeTech as any,
        client: result.clients,
      };
    } catch (error) {
      this.logError('Error getting service order by ID', error);
      throw error;
    }
  }

  async getByTechnician(technicianId: number): Promise<ServiceOrderWithRelations[]> {
    try {
      // Exclude images field to avoid memory issues
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .where(eq(serviceOrders.technicianId, technicianId))
        .orderBy(desc(serviceOrders.createdAt));

      return orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            images: null,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          images: null,
          technician: safeTech as any,
          client: row.client,
        };
      });
    } catch (error) {
      this.logError('Error getting service orders by technician', error);
      throw error;
    }
  }

  async create(insertOrder: InsertServiceOrder): Promise<ServiceOrder> {
    try {
      const [created] = await this.db.insert(serviceOrders).values(insertOrder).returning();
      this.log('Service order created successfully', { id: created.id, clientId: created.clientId });
      return created;
    } catch (error) {
      this.logError('Error creating service order', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertServiceOrder>): Promise<ServiceOrder | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data (images, etc.)
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { id });
        const [existing] = await this.db.select().from(serviceOrders)
          .where(eq(serviceOrders.id, id));
        return existing || undefined;
      }
      
      // SECURITY FIX: Preserve images field if not explicitly being updated
      // This prevents accidental deletion when frontend sends empty/null images
      if ('images' in sanitizedData) {
        const imageValue = sanitizedData.images;
        // Check if value is empty: null, empty string, empty array string, or actual empty array
        const isEmpty = imageValue === null || 
                       imageValue === '' || 
                       imageValue === '[]' ||
                       (Array.isArray(imageValue) && imageValue.length === 0);
        
        if (isEmpty) {
          this.log('Detected potential accidental images deletion - preserving existing images', { id });
          const [existing] = await this.db.select({ images: serviceOrders.images })
            .from(serviceOrders)
            .where(eq(serviceOrders.id, id));
          
          if (existing?.images) {
            // Preserve existing images instead of overwriting with null/empty
            sanitizedData.images = existing.images;
          } else {
            // No existing images, allow the null/empty update
            delete sanitizedData.images;
          }
        }
      }
      
      const [updated] = await this.db.update(serviceOrders).set(sanitizedData)
        .where(eq(serviceOrders.id, id)).returning();

      if (updated) {
        this.log('Service order updated successfully', { id });
      }
      return updated || undefined;
    } catch (error) {
      this.logError('Error updating service order', error);
      throw error;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(serviceOrders).where(eq(serviceOrders.id, id));
      this.log('Service order deleted successfully', { id });
      return true;
    } catch (error) {
      this.logError('Error deleting service order', error);
      return false;
    }
  }

  async getByClient(clientId: number): Promise<ServiceOrderWithRelations[]> {
    try {
      // Exclude images field to avoid memory issues
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .where(eq(serviceOrders.clientId, clientId))
        .orderBy(desc(serviceOrders.createdAt));

      return orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            images: null,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          images: null,
          technician: safeTech as any,
          client: row.client,
        };
      });
    } catch (error) {
      this.logError('Error getting service orders by client', error);
      throw error;
    }
  }

  /**
   * SECURITY CRITICAL: Get client statistics using SQL aggregation
   * This method uses COUNT() and SUM() directly in SQL to avoid loading all orders into memory
   * and to improve performance for clients with many service orders.
   * 
   * @param clientId - Client ID to get stats for
   * @param userRole - User role ('administrator' or 'manager') for revenue calculation
   * @returns Aggregated statistics: totalOrders, completedOrders, pendingOrders, totalRevenue
   */
  async getClientStats(
    clientId: number, 
    userRole: 'administrator' | 'manager' | 'technician'
  ): Promise<{
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    totalRevenue: number;
  }> {
    try {
      // SQL aggregation queries - no orders loaded into memory
      const [totalResult] = await this.db
        .select({ count: sql<number>`count(*)` })
        .from(serviceOrders)
        .where(eq(serviceOrders.clientId, clientId));

      const [completedResult] = await this.db
        .select({ count: sql<number>`count(*)` })
        .from(serviceOrders)
        .where(
          and(
            eq(serviceOrders.clientId, clientId),
            eq(serviceOrders.status, 'completed')
          )
        );

      const [pendingResult] = await this.db
        .select({ count: sql<number>`count(*)` })
        .from(serviceOrders)
        .where(
          and(
            eq(serviceOrders.clientId, clientId),
            or(
              eq(serviceOrders.status, 'pending'),
              eq(serviceOrders.status, 'approved'),
              eq(serviceOrders.status, 'in_progress')
            )
          )
        );

      // Calculate revenue based on user role
      // SECURITY: Administrators see adminValue, managers see serviceValue
      const revenueField = userRole === 'administrator' 
        ? sql<number>`COALESCE(${serviceOrders.adminValue}, ${serviceOrders.serviceValue}, 0)`
        : sql<number>`COALESCE(${serviceOrders.serviceValue}, 0)`;

      const [revenueResult] = await this.db
        .select({ 
          total: sql<number>`COALESCE(SUM(${revenueField}), 0)` 
        })
        .from(serviceOrders)
        .where(
          and(
            eq(serviceOrders.clientId, clientId),
            eq(serviceOrders.status, 'completed')
          )
        );

      const stats = {
        totalOrders: Number(totalResult.count),
        completedOrders: Number(completedResult.count),
        pendingOrders: Number(pendingResult.count),
        totalRevenue: Number(revenueResult.total),
      };

      this.log('Client stats calculated with SQL aggregation', { 
        clientId, 
        userRole,
        ...stats 
      });

      return stats;
    } catch (error) {
      this.logError('Error getting client stats', error);
      throw error;
    }
  }

  async getApprovedForInvoicing(managerId?: number): Promise<ServiceOrderWithRelations[]> {
    try {
      // Exclude images field to avoid memory issues
      const orders = await this.db.select({
        id: serviceOrders.id,
        clientId: serviceOrders.clientId,
        technicianId: serviceOrders.technicianId,
        vehicle: serviceOrders.vehicle,
        plate: serviceOrders.plate,
        chassis: serviceOrders.chassis,
        serviceType: serviceOrders.serviceType,
        workedParts: serviceOrders.workedParts,
        serviceValue: serviceOrders.serviceValue,
        adminValue: serviceOrders.adminValue,
        awCount: serviceOrders.awCount,
        status: serviceOrders.status,
        date: serviceOrders.date,
        notes: serviceOrders.notes,
        createdAt: serviceOrders.createdAt,
        technician: users,
        client: clients,
      }).from(serviceOrders)
        .leftJoin(users, eq(serviceOrders.technicianId, users.id))
        .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
        .where(eq(serviceOrders.status, 'approved' as any))
        .orderBy(desc(serviceOrders.date));

      let filtered = orders.map((row) => {
        if (!row.technician || !row.client) {
          const { technician, client, ...orderData } = row;
          return {
            ...orderData,
            images: null,
            technician: null,
            client: null,
          };
        }
        const { password, ...safeTech } = row.technician;
        const { technician, client, ...orderData } = row;
        return {
          ...orderData,
          images: null,
          technician: safeTech as any,
          client: row.client,
        };
      });

      if (managerId) {
        const [manager] = await this.db.select().from(users).where(eq(users.id, managerId));
        if (manager?.clientAccess) {
          const clientIds = typeof manager.clientAccess === 'string'
            ? JSON.parse(manager.clientAccess)
            : manager.clientAccess;
          if (Array.isArray(clientIds)) {
            filtered = filtered.filter(so => clientIds.includes(so.clientId));
          }
        }
      }

      return filtered;
    } catch (error) {
      this.logError('Error getting approved service orders for invoicing', error);
      throw error;
    }
  }

  async getStatsByPeriod(dateFrom?: Date, dateTo?: Date) {
    try {
      const conditions = [];
      if (dateFrom) conditions.push(gte(serviceOrders.createdAt, dateFrom));
      if (dateTo) conditions.push(lte(serviceOrders.createdAt, dateTo));

      // Only select needed fields for stats (no images)
      const orders = await this.db.select({
        id: serviceOrders.id,
        status: serviceOrders.status,
        createdAt: serviceOrders.createdAt,
      }).from(serviceOrders)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      const totalOrders = orders.length;
      const completedOrders = orders.filter(o => o.status === 'completed').length;
      const pendingOrders = orders.filter(o => o.status === 'pending').length;
      const inProgressOrders = orders.filter(o => o.status === 'in_progress').length;

      return {
        totalOrders,
        completedOrders,
        pendingOrders,
        inProgressOrders,
        completionRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      };
    } catch (error) {
      this.logError('Error getting service order stats', error);
      throw error;
    }
  }
}

export const serviceOrderService = new ServiceOrderService();
