import { eq, desc, sql } from "drizzle-orm";
import { clients, type Client, type InsertClient } from "@shared/schema";
import { BaseService } from "../base.service";
import type { PaginationParams, PaginatedResponse } from "../types/pagination";
import { createPaginatedResponse } from "../types/pagination";

export class ClientService extends BaseService {
  async getAll(): Promise<Client[]> {
    try {
      return await this.db.select().from(clients).orderBy(desc(clients.createdAt));
    } catch (error) {
      this.logError('Error getting all clients', error);
      throw error;
    }
  }

  async getAllPaginated(params: PaginationParams): Promise<PaginatedResponse<Client>> {
    try {
      // Count total records
      const [countResult] = await this.db.select({ count: sql<number>`count(*)` })
        .from(clients);
      const total = Number(countResult.count);

      // Fetch paginated data
      const offset = (params.page - 1) * params.limit;
      const paginatedClients = await this.db.select()
        .from(clients)
        .orderBy(desc(clients.createdAt))
        .limit(params.limit)
        .offset(offset);

      this.log('Clients fetched (paginated)', { page: params.page, limit: params.limit, total });
      return createPaginatedResponse(paginatedClients, total, params);
    } catch (error) {
      this.logError('Error getting paginated clients', error);
      throw error;
    }
  }

  async getById(id: number): Promise<Client | undefined> {
    try {
      const [client] = await this.db.select().from(clients).where(eq(clients.id, id));
      return client || undefined;
    } catch (error) {
      this.logError('Error getting client by ID', error);
      throw error;
    }
  }

  async create(insertClient: InsertClient): Promise<Client> {
    try {
      await this.db.insert(clients).values(insertClient);
      const [client] = await this.db.select().from(clients)
        .where(eq(clients.name, insertClient.name))
        .orderBy(desc(clients.id))
        .limit(1);
      
      this.log('Client created successfully', { clientId: client.id, name: client.name });
      return client;
    } catch (error) {
      this.logError('Error creating client', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertClient>): Promise<Client | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { clientId: id });
        const [existing] = await this.db.select().from(clients).where(eq(clients.id, id));
        return existing || undefined;
      }
      
      await this.db.update(clients).set(sanitizedData).where(eq(clients.id, id));
      const [client] = await this.db.select().from(clients).where(eq(clients.id, id));
      
      if (client) {
        this.log('Client updated successfully', { clientId: id });
      }
      return client || undefined;
    } catch (error) {
      this.logError('Error updating client', error);
      return undefined;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(clients).where(eq(clients.id, id));
      this.log('Client deleted successfully', { clientId: id });
      return true;
    } catch (error) {
      this.logError('Error deleting client', error);
      return false;
    }
  }
}

export const clientService = new ClientService();
