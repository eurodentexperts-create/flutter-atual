import { vi } from 'vitest';
import type { User, Client, ServiceOrder, InsertUser, InsertClient, InsertServiceOrder, RefreshToken, InsertRefreshToken } from '@shared/schema';

export class MockDatabase {
  private users: Map<number, User> = new Map();
  private clients: Map<number, Client> = new Map();
  private serviceOrders: Map<number, any> = new Map();
  private refreshTokens: Map<string, RefreshToken> = new Map();
  private userIdCounter = 1;
  private clientIdCounter = 1;
  private serviceOrderIdCounter = 1;

  reset() {
    this.users.clear();
    this.clients.clear();
    this.serviceOrders.clear();
    this.refreshTokens.clear();
    this.userIdCounter = 1;
    this.clientIdCounter = 1;
    this.serviceOrderIdCounter = 1;
  }

  createUser(data: InsertUser): User {
    const user: User = {
      ...data,
      id: this.userIdCounter++,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  getUserById(id: number): User | undefined {
    return this.users.get(id);
  }

  getUserByUsername(username: string): User | undefined {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  createClient(data: InsertClient): Client {
    const client: Client = {
      ...data,
      id: this.clientIdCounter++,
      createdAt: new Date(),
    };
    this.clients.set(client.id, client);
    return client;
  }

  getClientById(id: number): Client | undefined {
    return this.clients.get(id);
  }

  getAllClients(): Client[] {
    return Array.from(this.clients.values());
  }

  createServiceOrder(data: InsertServiceOrder): any {
    const order = {
      ...data,
      id: this.serviceOrderIdCounter++,
      createdAt: new Date(),
    };
    this.serviceOrders.set(order.id, order);
    return order;
  }

  getServiceOrderById(id: number): any | undefined {
    return this.serviceOrders.get(id);
  }

  getAllServiceOrders(): any[] {
    return Array.from(this.serviceOrders.values());
  }

  updateServiceOrder(id: number, data: Partial<InsertServiceOrder>): any | undefined {
    const order = this.serviceOrders.get(id);
    if (!order) return undefined;
    
    const updated = { ...order, ...data };
    this.serviceOrders.set(id, updated);
    return updated;
  }

  createRefreshToken(data: InsertRefreshToken): RefreshToken {
    const token: RefreshToken = {
      ...data,
      id: Math.floor(Math.random() * 1000000),
      createdAt: new Date(),
    };
    this.refreshTokens.set(data.token, token);
    return token;
  }

  findRefreshToken(token: string): RefreshToken | undefined {
    return this.refreshTokens.get(token);
  }

  deleteRefreshToken(token: string): boolean {
    return this.refreshTokens.delete(token);
  }

  revokeAllUserRefreshTokens(userId: number): void {
    const tokens = Array.from(this.refreshTokens.values()).filter(t => t.userId === userId);
    tokens.forEach(t => this.refreshTokens.delete(t.token));
  }
}

export const mockDb = new MockDatabase();
