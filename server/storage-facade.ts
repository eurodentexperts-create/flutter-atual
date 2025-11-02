import type { IStorage } from "./storage-facade-types";
import {
  userService,
  clientService,
  budgetService,
  serviceOrderService,
  scheduleService,
  paymentRequestService,
  financialRecordService,
  invoiceService,
  auditService,
  companySettingsService,
  refreshTokenService,
} from "./services";
import type {
  User,
  InsertUser,
  Client,
  InsertClient,
  ServiceOrder,
  InsertServiceOrder,
  Budget,
  InsertBudget,
  AuditLog,
  InsertAuditLog,
  PaymentRequest,
  InsertPaymentRequest,
  FinancialRecord,
  InsertFinancialRecord,
  Schedule,
  InsertSchedule,
  CompanySettings,
  InsertCompanySettings,
  Invoice,
  InsertInvoice,
  RefreshToken,
  InsertRefreshToken,
} from "@shared/schema";
import type { PaginationParams, PaginatedResponse } from "./services/types/pagination";

export class StorageFacade implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    return await userService.getById(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return await userService.getByUsername(username);
  }

  async createUser(user: InsertUser): Promise<User> {
    return await userService.create(user);
  }

  async getAllUsers(): Promise<User[]> {
    return await userService.getAll();
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    return await userService.update(id, user);
  }

  async deleteUser(id: number): Promise<boolean> {
    return await userService.delete(id);
  }

  async changePassword(id: number, currentPassword: string, newPassword: string): Promise<boolean> {
    return await userService.changePassword(id, currentPassword, newPassword);
  }

  async getAllClients(): Promise<Client[]> {
    return await clientService.getAll();
  }

  async getAllClientsPaginated(params: PaginationParams): Promise<PaginatedResponse<Client>> {
    return await clientService.getAllPaginated(params);
  }

  async getClient(id: number): Promise<Client | undefined> {
    return await clientService.getById(id);
  }

  async createClient(client: InsertClient): Promise<Client> {
    return await clientService.create(client);
  }

  async updateClient(id: number, client: Partial<InsertClient>): Promise<Client | undefined> {
    return await clientService.update(id, client);
  }

  async deleteClient(id: number): Promise<boolean> {
    return await clientService.delete(id);
  }

  async getAllServiceOrders(): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getAll();
    return orders.filter(o => o.client && o.technician).map(order => ({
      ...order,
      client: order.client as Client,
      technician: order.technician as User,
    })) as any;
  }

  async getAllServiceOrdersForBackup(): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getAllForBackup();
    return orders.filter(o => o.client && o.technician).map(order => ({
      ...order,
      client: order.client as Client,
      technician: order.technician as User,
    })) as any;
  }

  async getAllServiceOrdersPaginated(params: PaginationParams): Promise<PaginatedResponse<ServiceOrder & { client: Client; technician: User }>> {
    const result = await serviceOrderService.getAllPaginated(params);
    return {
      ...result,
      data: result.data.filter(o => o.client && o.technician).map(order => ({
        ...order,
        client: order.client as Client,
        technician: order.technician as User,
      })) as any,
    };
  }

  async getServiceOrder(id: number): Promise<(ServiceOrder & { client: Client; technician: User }) | undefined> {
    const order = await serviceOrderService.getById(id);
    if (!order || !order.client || !order.technician) return undefined;
    return {
      ...order,
      client: order.client,
      technician: order.technician,
    } as any;
  }

  async getServiceOrdersByTechnician(technicianId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getByTechnician(technicianId);
    return orders.filter(o => o.client && o.technician).map(order => ({
      ...order,
      client: order.client as Client,
      technician: order.technician as User,
    })) as any;
  }

  async getServiceOrdersByClient(clientId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getByClient(clientId);
    return orders.filter(o => o.client && o.technician).map(order => ({
      ...order,
      client: order.client as Client,
      technician: order.technician as User,
    })) as any;
  }

  async getClientStats(
    clientId: number, 
    userRole: 'administrator' | 'manager' | 'technician'
  ): Promise<{
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    totalRevenue: number;
  }> {
    return await serviceOrderService.getClientStats(clientId, userRole);
  }

  async createServiceOrder(serviceOrder: InsertServiceOrder): Promise<ServiceOrder> {
    return await serviceOrderService.create(serviceOrder);
  }

  async updateServiceOrder(id: number, serviceOrder: Partial<InsertServiceOrder>): Promise<ServiceOrder | undefined> {
    return await serviceOrderService.update(id, serviceOrder);
  }

  async deleteServiceOrder(id: number): Promise<boolean> {
    return await serviceOrderService.delete(id);
  }

  async getAllBudgets(): Promise<(Budget & { client: Client })[]> {
    const budgets = await budgetService.getAll();
    return budgets.map(b => ({ ...b, client: b.client! })) as any;
  }

  async getAllBudgetsForBackup(): Promise<(Budget & { client: Client })[]> {
    const budgets = await budgetService.getAllForBackup();
    return budgets.map(b => ({ ...b, client: b.client! })) as any;
  }

  async getAllBudgetsPaginated(params: PaginationParams): Promise<PaginatedResponse<Budget & { client: Client }>> {
    const result = await budgetService.getAllPaginated(params);
    return {
      ...result,
      data: result.data.map(b => ({ ...b, client: b.client! })) as any,
    };
  }

  async getBudget(id: number): Promise<(Budget & { client: Client }) | undefined> {
    const budget = await budgetService.getById(id);
    if (!budget) return undefined;
    return { ...budget, client: budget.client! } as any;
  }

  async getBudgetByPublicToken(token: string): Promise<(Budget & { client: Client }) | undefined> {
    const budget = await budgetService.getByPublicToken(token);
    if (!budget) return undefined;
    return { ...budget, client: budget.client! } as any;
  }

  async getBudgetsByClient(clientId: number): Promise<(Budget & { client: Client })[]> {
    const budgets = await budgetService.getByClient(clientId);
    return budgets.map(b => ({ ...b, client: b.client! })) as any;
  }

  async createBudget(budget: InsertBudget): Promise<Budget> {
    return await budgetService.create(budget);
  }

  async updateBudget(id: number, budget: Partial<InsertBudget>): Promise<Budget | undefined> {
    return await budgetService.update(id, budget);
  }

  async deleteBudget(id: number): Promise<boolean> {
    return await budgetService.delete(id);
  }

  async createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog> {
    return await auditService.create(auditLog);
  }

  async getAuditLogsForEntity(entityType: string, entityId: number): Promise<AuditLog[]> {
    return await auditService.getForEntity(entityType, entityId);
  }

  async getAllAuditLogs(limit?: number): Promise<AuditLog[]> {
    const logs = await auditService.getAll(limit);
    return logs.map(l => ({ ...l, changes: null })) as any;
  }

  async getFilteredAuditLogs(filters: {
    dateFrom?: string;
    dateTo?: string;
    entityType?: string;
    action?: string;
    userId?: number;
  }): Promise<(AuditLog & { userName?: string | null })[]> {
    return await auditService.getFiltered(filters);
  }

  async getAuditLogsSummary(filters: { dateFrom?: string; dateTo?: string }): Promise<any> {
    return await auditService.getSummary(filters);
  }

  async getCompletedServiceOrdersByTechnician(technicianId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getByTechnician(technicianId);
    return orders
      .filter(o => o.status === 'completed' && o.client && o.technician)
      .map(order => ({
        ...order,
        client: order.client as Client,
        technician: order.technician as User,
      })) as any;
  }

  async createPaymentRequest(paymentRequest: InsertPaymentRequest): Promise<PaymentRequest> {
    return await paymentRequestService.create(paymentRequest);
  }

  async getAllPaymentRequests(): Promise<(PaymentRequest & { technician: User })[]> {
    const requests = await paymentRequestService.getAll();
    return requests.map(r => ({ ...r, technician: r.technician! })) as any;
  }

  async updatePaymentRequest(id: number, paymentRequest: Partial<InsertPaymentRequest>): Promise<PaymentRequest | undefined> {
    return await paymentRequestService.update(id, paymentRequest);
  }

  async createFinancialRecord(financialRecord: InsertFinancialRecord): Promise<FinancialRecord> {
    return await financialRecordService.create(financialRecord);
  }

  async getAllFinancialRecords(): Promise<(FinancialRecord & { user: User })[]> {
    const records = await financialRecordService.getAll();
    return records.map(r => ({ ...r, user: r.user! })) as any;
  }

  async getAllSchedules(): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]> {
    const schedules = await scheduleService.getAll();
    return schedules.filter(s => s.technician && s.client && s.createdByUser).map(s => ({ 
      ...s, 
      technician: s.technician as User,
      client: s.client as Client,
      createdByUser: s.createdByUser as User
    })) as any;
  }

  async getSchedule(id: number): Promise<(Schedule & { technician: User; client: Client; createdByUser: User }) | undefined> {
    const schedule = await scheduleService.getById(id);
    if (!schedule || !schedule.technician || !schedule.client || !schedule.createdByUser) return undefined;
    return { 
      ...schedule, 
      technician: schedule.technician as User,
      client: schedule.client as Client,
      createdByUser: schedule.createdByUser as User
    } as any;
  }

  async getSchedulesByTechnician(technicianId: number): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]> {
    const schedules = await scheduleService.getByTechnician(technicianId);
    return schedules.map(s => ({ 
      ...s as any, 
      technician: null as any,
      client: null as any,
      createdByUser: null as any
    })) as any;
  }

  async getSchedulesByDate(date: Date): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]> {
    const schedules = await scheduleService.getByDate(date);
    return schedules.map(s => ({ 
      ...s as any, 
      technician: null as any,
      client: null as any,
      createdByUser: null as any
    })) as any;
  }

  async createSchedule(schedule: InsertSchedule): Promise<Schedule> {
    return await scheduleService.create(schedule);
  }

  async updateSchedule(id: number, schedule: Partial<InsertSchedule>): Promise<Schedule | undefined> {
    return await scheduleService.update(id, schedule);
  }

  async deleteSchedule(id: number): Promise<boolean> {
    return await scheduleService.delete(id);
  }

  async deleteAllSchedules(): Promise<number> {
    return await scheduleService.deleteAll();
  }

  async checkTechnicianAvailability(technicianId: number, date: Date, period: string): Promise<boolean> {
    return await scheduleService.checkAvailability(technicianId, date);
  }

  async checkClientScheduleConflict(clientId: number, date: Date, period: string): Promise<boolean> {
    return await scheduleService.checkClientConflict(clientId, date, period);
  }

  async getCompanySettings(): Promise<CompanySettings | undefined> {
    return await companySettingsService.get();
  }

  async createOrUpdateCompanySettings(settings: InsertCompanySettings): Promise<CompanySettings> {
    return await companySettingsService.createOrUpdate(settings);
  }

  async getAllInvoices(): Promise<(Invoice & { manager: User })[]> {
    const invoices = await invoiceService.getAll();
    return invoices.filter(inv => inv.manager).map(inv => ({ 
      ...inv, 
      manager: inv.manager as User 
    })) as any;
  }

  async getInvoice(id: number): Promise<(Invoice & { manager: User }) | undefined> {
    const invoice = await invoiceService.getById(id);
    if (!invoice || !invoice.manager) return undefined;
    return { 
      ...invoice, 
      manager: invoice.manager as User 
    } as any;
  }

  async getInvoicesByManager(managerId: number): Promise<(Invoice & { manager: User })[]> {
    const invoices = await invoiceService.getByManager(managerId);
    return invoices.filter(inv => inv.manager).map(inv => ({ 
      ...inv, 
      manager: inv.manager as User 
    })) as any;
  }

  async getApprovedServiceOrdersForInvoicing(managerId?: number): Promise<(ServiceOrder & { client: Client; technician: User })[]> {
    const orders = await serviceOrderService.getApprovedForInvoicing(managerId);
    return orders.filter(o => o.client && o.technician).map(order => ({
      ...order,
      client: order.client as Client,
      technician: order.technician as User,
    })) as any;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    return await invoiceService.create(invoice);
  }

  async updateInvoice(id: number, invoice: Partial<InsertInvoice>): Promise<Invoice | undefined> {
    return await invoiceService.update(id, invoice);
  }

  async issueInvoice(id: number, userId: number): Promise<Invoice | undefined> {
    return await invoiceService.issueInvoice(id, userId);
  }

  async markInvoiceAsPaid(id: number, paymentDate: Date, paymentMethod: string): Promise<Invoice | undefined> {
    return await invoiceService.markAsPaid(id, paymentDate, paymentMethod);
  }

  async getNextInvoiceNumber(serie: string, year: number): Promise<string> {
    return await invoiceService.getNextInvoiceNumber(serie, year);
  }

  async deleteIssuedAndCancelledInvoices(): Promise<{ deletedCount: number }> {
    return await invoiceService.deleteIssuedAndCancelled();
  }

  generateServiceDescription(serviceOrder: ServiceOrder): string {
    const date = new Date(serviceOrder.date).toLocaleDateString('pt-PT');
    const plateOrChassis = serviceOrder.plate || serviceOrder.chassis || 'N/A';
    
    // Translation map for vehicle parts
    const partsTranslation: Record<string, string> = {
      hood: 'Capô',
      roof: 'Teto',
      leftFrontDoor: 'Porta Dianteira Esquerda',
      rightFrontDoor: 'Porta Dianteira Direita',
      leftRearDoor: 'Porta Traseira Esquerda',
      rightRearDoor: 'Porta Traseira Direita',
      leftFrontFender: 'Para-lama Dianteiro Esquerdo',
      rightFrontFender: 'Para-lama Dianteiro Direito',
      leftRearFender: 'Para-lama Traseiro Esquerdo',
      rightRearFender: 'Para-lama Traseiro Direito',
      frontBumper: 'Para-choque Dianteiro',
      rearBumper: 'Para-choque Traseiro',
      trunk: 'Porta-malas',
      lowerTrunk: 'Porta-malas Inferior',
      tailgate: 'Tampa Traseira',
      leftMudguard: 'Para-lama Esquerdo',
      rightMudguard: 'Para-lama Direito',
    };
    
    let serviceDetails = '';
    if (serviceOrder.serviceType === 'granizo' && serviceOrder.awCount) {
      serviceDetails = `Granizo - ${serviceOrder.awCount} AW`;
    } else if (serviceOrder.serviceType === 'amassado' && serviceOrder.workedParts) {
      const parts = typeof serviceOrder.workedParts === 'string'
        ? JSON.parse(serviceOrder.workedParts)
        : serviceOrder.workedParts;
      const translatedParts = parts.map((part: string) => partsTranslation[part] || part);
      serviceDetails = `Amassado de rua - Peças: ${translatedParts.join(', ')}`;
    } else {
      serviceDetails = serviceOrder.serviceType.charAt(0).toUpperCase() + serviceOrder.serviceType.slice(1);
    }
    
    return `OS #${serviceOrder.id} - ${date} - ${serviceOrder.vehicle} - ${plateOrChassis} | Serviço: ${serviceDetails}`;
  }

  async createRefreshToken(tokenData: InsertRefreshToken): Promise<RefreshToken> {
    return await refreshTokenService.create(tokenData);
  }

  async findRefreshToken(token: string): Promise<RefreshToken | undefined> {
    return await refreshTokenService.findByToken(token);
  }

  async revokeRefreshToken(token: string): Promise<boolean> {
    return await refreshTokenService.revokeToken(token);
  }

  async revokeAllUserRefreshTokens(userId: number): Promise<boolean> {
    return await refreshTokenService.revokeAllUserTokens(userId);
  }

  async cleanupExpiredRefreshTokens(): Promise<number> {
    return await refreshTokenService.cleanupExpiredTokens();
  }

  async deleteRefreshToken(token: string): Promise<boolean> {
    return await refreshTokenService.deleteToken(token);
  }

  async getAllRefreshTokens(): Promise<RefreshToken[]> {
    return await refreshTokenService.getAll();
  }
}

export const storageFacade = new StorageFacade();
