import type { User, Client, ServiceOrder, Budget, AuditLog, PaymentRequest, FinancialRecord, Schedule, CompanySettings, Invoice } from "@shared/schema";

// Enriched types for services (with optional relations for left joins)
export type ServiceOrderWithRelations = ServiceOrder & { 
  client: Client | null; 
  technician: Omit<User, 'password'> | null;
};

export type BudgetWithClient = Budget & { 
  client: Client;
};

export type AuditLogWithUser = AuditLog & { 
  userName?: string | null;
};

export type ScheduleWithRelations = Schedule & { 
  technician: Omit<User, 'password'> | null; 
  client: Client | null;
  createdByUser: Omit<User, 'password'> | null;
};

export type PaymentRequestWithTechnician = PaymentRequest & { 
  technician: Omit<User, 'password'> | null;
};

export type FinancialRecordWithUser = FinancialRecord & { 
  user: Omit<User, 'password'> | null;
};

export type InvoiceWithManager = Invoice & {
  manager: Omit<User, 'password'> | null;
};

// Filter types
export interface AuditLogFilters {
  dateFrom?: string;
  dateTo?: string;
  entityType?: string;
  action?: string;
  userId?: number;
}

export interface AuditLogSummary {
  totalLogs: number;
  todayLogs: number;
  weekLogs: number;
  topUsers: Array<{ userId: number; userName: string; count: number }>;
  topActions: Array<{ action: string; count: number }>;
  topEntities: Array<{ entityType: string; count: number }>;
  criticalActions: number;
  recentAlerts: AuditLog[];
}
