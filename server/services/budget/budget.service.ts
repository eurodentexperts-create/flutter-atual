import { eq, desc, sql } from "drizzle-orm";
import { budgets, clients, type Budget, type InsertBudget, type Client } from "@shared/schema";
import { BaseService } from "../base.service";
import type { BudgetWithClient } from "../types";
import type { PaginationParams, PaginatedResponse } from "../types/pagination";
import { createPaginatedResponse } from "../types/pagination";

export class BudgetService extends BaseService {
  async getAll(): Promise<BudgetWithClient[]> {
    try {
      // Exclude heavy blob columns (vehicleImage, images) for performance (use getAllForBackup for complete data)
      const allBudgets = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .orderBy(desc(budgets.createdAt));

      return allBudgets.map(budget => ({
        ...budget,
        vehicleImage: null,
        images: null,
        client: budget.client
      }));
    } catch (error) {
      this.logError('Error getting all budgets', error);
      throw error;
    }
  }

  async getAllForBackup(): Promise<BudgetWithClient[]> {
    try {
      // Include all fields including images (Cloudinary URLs) for complete backup
      const allBudgets = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          vehicleImage: budgets.vehicleImage,
          images: budgets.images,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .orderBy(desc(budgets.createdAt));

      return allBudgets.map(budget => ({
        ...budget,
        client: budget.client
      }));
    } catch (error) {
      this.logError('Error getting all budgets for backup', error);
      throw error;
    }
  }

  async getAllPaginated(params: PaginationParams): Promise<PaginatedResponse<BudgetWithClient>> {
    try {
      // Count total records
      const [countResult] = await this.db.select({ count: sql<number>`count(*)` })
        .from(budgets);
      const total = Number(countResult.count);

      // Fetch paginated data (exclude heavy blob columns vehicleImage and images for performance)
      const offset = (params.page - 1) * params.limit;
      const paginatedBudgets = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .orderBy(desc(budgets.createdAt))
        .limit(params.limit)
        .offset(offset);

      const mappedBudgets = paginatedBudgets.map(budget => ({
        ...budget,
        vehicleImage: null,
        images: null,
        client: budget.client
      }));

      this.log('Budgets fetched (paginated)', { page: params.page, limit: params.limit, total });
      return createPaginatedResponse(mappedBudgets, total, params);
    } catch (error) {
      this.logError('Error getting paginated budgets', error);
      throw error;
    }
  }

  async getAllPaginatedForBackup(params: PaginationParams): Promise<PaginatedResponse<BudgetWithClient>> {
    try {
      // Count total records
      const [countResult] = await this.db.select({ count: sql<number>`count(*)` })
        .from(budgets);
      const total = Number(countResult.count);

      // Fetch paginated data WITH images and vehicleImage for backup
      const offset = (params.page - 1) * params.limit;
      const paginatedBudgets = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          vehicleImage: budgets.vehicleImage,
          images: budgets.images,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .orderBy(desc(budgets.createdAt))
        .limit(params.limit)
        .offset(offset);

      const mappedBudgets = paginatedBudgets.map(budget => ({
        ...budget,
        client: budget.client
      }));

      this.log('Budgets fetched for backup (paginated)', { page: params.page, limit: params.limit, total });
      return createPaginatedResponse(mappedBudgets, total, params);
    } catch (error) {
      this.logError('Error getting paginated budgets for backup', error);
      throw error;
    }
  }

  async getById(id: number): Promise<BudgetWithClient | undefined> {
    try {
      const [budget] = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          vehicleImage: budgets.vehicleImage,
          images: budgets.images,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .where(eq(budgets.id, id));
      
      if (budget) {
        console.log(`[BudgetService] Budget ${id} fetched:`, {
          hasVehicleImage: !!budget.vehicleImage,
          vehicleImageLength: budget.vehicleImage?.length,
          vehicleImagePreview: budget.vehicleImage?.substring(0, 50)
        });
      }

      if (!budget) return undefined;

      return {
        ...budget,
        client: budget.client
      };
    } catch (error) {
      this.logError('Error getting budget by ID', error);
      throw error;
    }
  }

  async getByPublicToken(token: string): Promise<BudgetWithClient | undefined> {
    try {
      const [budget] = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          vehicleImage: budgets.vehicleImage,
          images: budgets.images,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .where(eq(budgets.publicToken, token));

      if (!budget) return undefined;

      this.log('Budget fetched by public token', { 
        budgetId: budget.id,
        hasImages: !!budget.images,
        imagesLength: budget.images?.length
      });

      return {
        ...budget,
        client: budget.client
      };
    } catch (error) {
      this.logError('Error getting budget by public token', error);
      throw error;
    }
  }

  async getByClient(clientId: number): Promise<BudgetWithClient[]> {
    try {
      // Exclude heavy blob columns (vehicleImage, images) for performance
      const clientBudgets = await this.db
        .select({
          id: budgets.id,
          date: budgets.date,
          clientId: budgets.clientId,
          vehicle: budgets.vehicle,
          plate: budgets.plate,
          chassis: budgets.chassis,
          vehicleDamage: budgets.vehicleDamage,
          totalValue: budgets.totalValue,
          totalAW: budgets.totalAW,
          status: budgets.status,
          publicToken: budgets.publicToken,
          createdAt: budgets.createdAt,
          client: {
            id: clients.id,
            name: clients.name,
            location: clients.location,
            createdAt: clients.createdAt,
          }
        })
        .from(budgets)
        .innerJoin(clients, eq(budgets.clientId, clients.id))
        .where(eq(budgets.clientId, clientId))
        .orderBy(desc(budgets.createdAt));

      return clientBudgets.map(budget => ({
        ...budget,
        vehicleImage: null,
        images: null,
        client: budget.client
      }));
    } catch (error) {
      this.logError('Error getting budgets by client', error);
      throw error;
    }
  }

  async create(insertBudget: InsertBudget): Promise<Budget> {
    try {
      await this.db.insert(budgets).values(insertBudget);
      const [budget] = await this.db.select().from(budgets).orderBy(desc(budgets.id)).limit(1);
      
      this.log('Budget created successfully', { budgetId: budget.id });
      return budget;
    } catch (error) {
      this.logError('Error creating budget', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertBudget>): Promise<Budget | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data (images, vehicleImage, etc.)
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { budgetId: id });
        const [existing] = await this.db.select().from(budgets).where(eq(budgets.id, id));
        return existing || undefined;
      }
      
      // SECURITY FIX: Preserve images and vehicleImage fields if not explicitly being updated
      // This prevents accidental deletion when frontend sends empty/null images
      const fieldsToProtect = ['images', 'vehicleImage'] as const;
      
      for (const field of fieldsToProtect) {
        if (field in sanitizedData) {
          const value = sanitizedData[field];
          // Check if value is empty: null, empty string, empty array string, or actual empty array
          const isEmpty = value === null || 
                         value === '' || 
                         value === '[]' ||
                         (Array.isArray(value) && value.length === 0);
          
          if (isEmpty) {
            this.log(`Detected potential accidental ${field} deletion - preserving existing ${field}`, { budgetId: id });
            const [existing] = await this.db.select({ [field]: budgets[field] })
              .from(budgets)
              .where(eq(budgets.id, id));
            
            if (existing?.[field]) {
              // Preserve existing field instead of overwriting with null/empty
              sanitizedData[field] = existing[field];
            } else {
              // No existing data, allow the null/empty update
              delete sanitizedData[field];
            }
          }
        }
      }
      
      await this.db.update(budgets).set(sanitizedData).where(eq(budgets.id, id));
      const [updatedBudget] = await this.db.select().from(budgets).where(eq(budgets.id, id));
      
      if (updatedBudget) {
        this.log('Budget updated successfully', { budgetId: id });
      }
      return updatedBudget || undefined;
    } catch (error) {
      this.logError('Error updating budget', error);
      return undefined;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(budgets).where(eq(budgets.id, id));
      this.log('Budget deleted successfully', { budgetId: id });
      return true;
    } catch (error) {
      this.logError('Error deleting budget', error);
      return false;
    }
  }
}

export const budgetService = new BudgetService();
