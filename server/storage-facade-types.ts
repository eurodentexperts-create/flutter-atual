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
  InsertRefreshToken
} from "@shared/schema";
import type { PaginationParams, PaginatedResponse } from "./services/types/pagination";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  changePassword(id: number, currentPassword: string, newPassword: string): Promise<boolean>;
  
  getAllClients(): Promise<Client[]>;
  getAllClientsPaginated(params: PaginationParams): Promise<PaginatedResponse<Client>>;
  getClient(id: number): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: number): Promise<boolean>;
  
  getAllServiceOrders(): Promise<(ServiceOrder & { client: Client; technician: User })[]>;
  getAllServiceOrdersPaginated(params: PaginationParams): Promise<PaginatedResponse<ServiceOrder & { client: Client; technician: User }>>;
  getServiceOrder(id: number): Promise<(ServiceOrder & { client: Client; technician: User }) | undefined>;
  getServiceOrdersByTechnician(technicianId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]>;
  getServiceOrdersByClient(clientId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]>;
  getClientStats(clientId: number, userRole: 'administrator' | 'manager' | 'technician'): Promise<{
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    totalRevenue: number;
  }>;
  createServiceOrder(serviceOrder: InsertServiceOrder): Promise<ServiceOrder>;
  updateServiceOrder(id: number, serviceOrder: Partial<InsertServiceOrder>): Promise<ServiceOrder | undefined>;
  deleteServiceOrder(id: number): Promise<boolean>;
  
  getAllBudgets(): Promise<(Budget & { client: Client })[]>;
  getAllBudgetsPaginated(params: PaginationParams): Promise<PaginatedResponse<Budget & { client: Client }>>;
  getBudget(id: number): Promise<(Budget & { client: Client }) | undefined>;
  getBudgetsByClient(clientId: number): Promise<(Budget & { client: Client })[]>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: number, budget: Partial<InsertBudget>): Promise<Budget | undefined>;
  deleteBudget(id: number): Promise<boolean>;
  
  createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog>;
  getAuditLogsForEntity(entityType: string, entityId: number): Promise<AuditLog[]>;
  getAllAuditLogs(limit?: number): Promise<AuditLog[]>;
  getFilteredAuditLogs(filters: {
    dateFrom?: string;
    dateTo?: string;
    entityType?: string;
    action?: string;
    userId?: number;
  }): Promise<(AuditLog & { userName?: string | null })[]>;
  getAuditLogsSummary(filters: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{
    totalLogs: number;
    todayLogs: number;
    weekLogs: number;
    topUsers: Array<{ userId: number; userName: string; count: number }>;
    topActions: Array<{ action: string; count: number }>;
    topEntities: Array<{ entityType: string; count: number }>;
    criticalActions: number;
    recentAlerts: AuditLog[];
  }>;
  
  getCompletedServiceOrdersByTechnician(technicianId: number): Promise<(ServiceOrder & { client: Client; technician: User })[]>;
  createPaymentRequest(paymentRequest: InsertPaymentRequest): Promise<PaymentRequest>;
  getAllPaymentRequests(): Promise<(PaymentRequest & { technician: User })[]>;
  updatePaymentRequest(id: number, paymentRequest: Partial<InsertPaymentRequest>): Promise<PaymentRequest | undefined>;
  
  createFinancialRecord(financialRecord: InsertFinancialRecord): Promise<FinancialRecord>;
  getAllFinancialRecords(): Promise<(FinancialRecord & { user: User })[]>;
  
  getAllSchedules(): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]>;
  getSchedule(id: number): Promise<(Schedule & { technician: User; client: Client; createdByUser: User }) | undefined>;
  getSchedulesByTechnician(technicianId: number): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]>;
  getSchedulesByDate(date: Date): Promise<(Schedule & { technician: User; client: Client; createdByUser: User })[]>;
  createSchedule(schedule: InsertSchedule): Promise<Schedule>;
  updateSchedule(id: number, schedule: Partial<InsertSchedule>): Promise<Schedule | undefined>;
  deleteSchedule(id: number): Promise<boolean>;
  deleteAllSchedules(): Promise<number>;
  checkTechnicianAvailability(technicianId: number, date: Date, period: string): Promise<boolean>;
  checkClientScheduleConflict(clientId: number, date: Date, period: string): Promise<boolean>;
  
  getCompanySettings(): Promise<CompanySettings | undefined>;
  createOrUpdateCompanySettings(settings: InsertCompanySettings): Promise<CompanySettings>;
  
  getAllInvoices(): Promise<(Invoice & { manager: User })[]>;
  getInvoice(id: number): Promise<(Invoice & { manager: User }) | undefined>;
  getInvoicesByManager(managerId: number): Promise<(Invoice & { manager: User })[]>;
  getApprovedServiceOrdersForInvoicing(managerId?: number): Promise<(ServiceOrder & { client: Client; technician: User })[]>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: number, invoice: Partial<InsertInvoice>): Promise<Invoice | undefined>;
  issueInvoice(id: number, userId: number): Promise<Invoice | undefined>;
  markInvoiceAsPaid(id: number, paymentDate: Date, paymentMethod: string): Promise<Invoice | undefined>;
  getNextInvoiceNumber(serie: string, year: number): Promise<string>;
  deleteIssuedAndCancelledInvoices(): Promise<{ deletedCount: number }>;
  
  generateServiceDescription(serviceOrder: ServiceOrder): string;
  
  createRefreshToken(tokenData: InsertRefreshToken): Promise<RefreshToken>;
  findRefreshToken(token: string): Promise<RefreshToken | undefined>;
  revokeRefreshToken(token: string): Promise<boolean>;
  revokeAllUserRefreshTokens(userId: number): Promise<boolean>;
  cleanupExpiredRefreshTokens(): Promise<number>;
  deleteRefreshToken(token: string): Promise<boolean>;
}
