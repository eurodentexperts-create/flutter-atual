import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // 'administrator', 'technician', 'manager'
  clientAccess: text("client_access"), // JSON array with client IDs for managers
  // Fiscal data for managers (invoicing)
  fiscalName: text("fiscal_name"), // Razão Social / Legal Name
  nif: text("nif"), // NIF/VAT number
  fiscalAddress: text("fiscal_address"), // Full fiscal address
  postalCode: text("postal_code"),
  city: text("city"),
  country: text("country"), // PT, DE, etc.
  invoiceEmail: text("invoice_email"), // Email for sending invoices
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const clients = sqliteTable("clients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  location: text("location").notNull(),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const serviceOrders = sqliteTable("service_orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clientId: integer("client_id").references(() => clients.id).notNull(),
  technicianId: integer("technician_id").references(() => users.id).notNull(),
  vehicle: text("vehicle").notNull(),
  plate: text("plate"),
  chassis: text("chassis"),
  serviceType: text("service_type").notNull(), // 'amassado', 'granizo', 'outros'
  workedParts: text("worked_parts"), // JSON array of worked parts (for damaged type)
  awCount: real("aw_count"), // AW count for granizo (hail) service type
  serviceValue: real("service_value"),
  adminValue: real("admin_value"),
  status: text("status").notNull().default('in_progress'), // 'in_progress', 'completed', 'pending_approval', 'approved', 'invoiced', 'paid'
  date: integer("date", { mode: 'timestamp' }).notNull(),
  images: text("images"), // JSON string
  notes: text("notes"), // Observações/notas sobre a OS
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  clientIdIdx: index('client_id_idx').on(t.clientId),
  technicianIdIdx: index('technician_id_idx').on(t.technicianId),
  statusDateIdx: index('status_date_idx').on(t.status, t.date)
}));

export const budgets = sqliteTable("budgets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: 'timestamp' }).notNull(),
  clientId: integer("client_id").references(() => clients.id).notNull(),
  vehicle: text("vehicle").notNull(),
  plate: text("plate"),
  chassis: text("chassis"),
  vehicleDamage: text("vehicle_damage"), // JSON string - Grid 3x5 damage data
  vehicleImage: text("vehicle_image"), // Base64 encoded image
  images: text("images"), // JSON string - Array of Cloudinary URLs
  totalValue: real("total_value"),
  totalAW: real("total_aw"),
  status: text("status").notNull().default('draft'), // 'draft', 'sent', 'approved', 'rejected'
  publicToken: text("public_token"), // Unique token for public sharing (no auth required)
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  clientIdIdx: index('client_id_idx').on(t.clientId)
}));

export const financialRecords = sqliteTable("financial_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type").notNull(), // 'income', 'expense'
  amount: real("amount").notNull(),
  description: text("description").notNull(),
  category: text("category"), // 'bonus', 'displacement', 'supplies', 'other'
  userId: integer("user_id").references(() => users.id).notNull(), // quem criou o registro
  date: integer("date", { mode: 'timestamp' }).notNull(),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  userIdIdx: index('user_id_idx').on(t.userId)
}));

export const paymentRequests = sqliteTable("payment_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  technicianId: integer("technician_id").references(() => users.id).notNull(),
  serviceOrderIds: text("service_order_ids").notNull(), // JSON array of service order IDs
  totalAmount: real("total_amount").notNull(),
  status: text("status").notNull().default('pending'), // 'pending', 'approved', 'invoiced', 'paid', 'rejected'
  requestDate: integer("request_date", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewDate: integer("review_date", { mode: 'timestamp' }),
  notes: text("notes"),
  paymentDate: integer("payment_date", { mode: 'timestamp' }),
  paymentMethod: text("payment_method"), // 'transfer', 'cash', 'check', 'pix', 'other'
  paymentProof: text("payment_proof"), // Cloudinary URL do comprovante
  paymentNotes: text("payment_notes"),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  technicianIdIdx: index('technician_id_idx').on(t.technicianId),
  reviewedByIdx: index('reviewed_by_idx').on(t.reviewedBy)
}));

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entityType: text("entity_type").notNull(), // 'service_order', 'client', 'user', 'budget', 'financial_record'
  entityId: integer("entity_id").notNull(),
  action: text("action").notNull(), // 'created', 'updated', 'deleted', 'status_changed'
  userId: integer("user_id").references(() => users.id).notNull(),
  changes: text("changes"), // JSON string with old/new values
  description: text("description").notNull(),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  userIdIdx: index('user_id_idx').on(t.userId),
  entityTypeIdIdx: index('entity_type_id_idx').on(t.entityType, t.entityId)
}));

export const schedules = sqliteTable("schedules", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  technicianId: integer("technician_id").references(() => users.id).notNull(),
  clientId: integer("client_id").references(() => clients.id).notNull(),
  date: integer("date", { mode: 'timestamp' }).notNull(), // Data do agendamento
  period: text("period").notNull(), // 'morning', 'afternoon', 'full_day'
  serviceType: text("service_type").notNull(), // 'amassado', 'granizo', 'outros'
  vehicle: text("vehicle").notNull(), // Veículo a ser atendido
  plate: text("plate"), // Placa do veículo
  location: text("location"), // Local do atendimento
  notes: text("notes"), // Observações adicionais
  status: text("status").notNull().default('scheduled'), // 'scheduled', 'confirmed', 'completed', 'cancelled'
  createdBy: integer("created_by").references(() => users.id).notNull(), // quem criou o agendamento
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  clientIdIdx: index('client_id_idx').on(t.clientId),
  technicianIdIdx: index('technician_id_idx').on(t.technicianId),
  createdByIdx: index('created_by_idx').on(t.createdBy)
}));

export const companySettings = sqliteTable("company_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  companyName: text("company_name").notNull(), // Razão Social
  tradeName: text("trade_name"), // Nome Comercial
  nif: text("nif").notNull(), // NIF da empresa
  fiscalAddress: text("fiscal_address").notNull(),
  postalCode: text("postal_code").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull().default('PT'),
  cae: text("cae"), // Código de Atividade Económica
  email: text("email"),
  phone: text("phone"),
  website: text("website"),
  logoUrl: text("logo_url"),
  // Invoice series configuration - separate counters for each document type
  invoicePrefix: text("invoice_prefix"), // Optional prefix before year
  nextInvoiceNumberFT: integer("next_invoice_number_ft").notNull().default(1), // Fatura (Invoice)
  nextInvoiceNumberFR: integer("next_invoice_number_fr").notNull().default(1), // Fatura-Recibo (Invoice-Receipt)
  nextInvoiceNumberNC: integer("next_invoice_number_nc").notNull().default(1), // Nota de Crédito (Credit Note)
  nextInvoiceNumberND: integer("next_invoice_number_nd").notNull().default(1), // Nota de Débito (Debit Note)
  // Tax settings
  defaultVatRate: real("default_vat_rate").notNull().default(0), // 0%, 6%, 13%, 23%
  vatExemptionReason: text("vat_exemption_reason").default('Art.º 40º do CIVA'), // Art.º 40º, Art.º 6º, etc.
  // AT (Autoridade Tributária) settings - ATCUD codes per document type
  atcudValidationCodeFT: text("atcud_validation_code_ft"), // Código ATCUD para Faturas (FT)
  atcudSeriesFT: text("atcud_series_ft").default('GSA-FT2025'), // Série para Faturas
  atcudValidationCodeFR: text("atcud_validation_code_fr"), // Código ATCUD para Faturas-Recibo (FR)
  atcudSeriesFR: text("atcud_series_fr").default('GSA-FR2025'), // Série para Faturas-Recibo
  atcudValidationCodeNC: text("atcud_validation_code_nc"), // Código ATCUD para Notas de Crédito (NC)
  atcudSeriesNC: text("atcud_series_nc").default('GSA-NC2025'), // Série para Notas de Crédito
  atcudValidationCodeND: text("atcud_validation_code_nd"), // Código ATCUD para Notas de Débito (ND)
  atcudSeriesND: text("atcud_series_nd").default('GSA-ND2025'), // Série para Notas de Débito
  certificatePassword: text("certificate_password"), // Password for digital signature
  // Bank details for invoices
  bankName: text("bank_name"),
  iban: text("iban"),
  swift: text("swift"),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceNumber: text("invoice_number").notNull().unique(), // FT FIZ2025/39
  serie: text("serie").notNull().default('FT'), // FT, FR, NC, ND
  year: integer("year").notNull(),
  sequentialNumber: integer("sequential_number").notNull(),
  // Client (Manager) information
  managerId: integer("manager_id").references(() => users.id).notNull(),
  managerFiscalName: text("manager_fiscal_name").notNull(),
  managerNif: text("manager_nif").notNull(),
  managerAddress: text("manager_address").notNull(),
  managerCity: text("manager_city").notNull(),
  managerPostalCode: text("manager_postal_code"),
  managerCountry: text("manager_country").notNull(),
  managerEmail: text("manager_email"),
  // Service Orders included in this invoice
  serviceOrderIds: text("service_order_ids").notNull(), // JSON array of service order IDs
  // Invoice items (generated from service orders)
  items: text("items").notNull(), // JSON array of invoice items
  // Financial data
  subtotal: real("subtotal").notNull(),
  vatRate: real("vat_rate").notNull().default(0), // Usually 0% (exempt)
  vatAmount: real("vat_amount").notNull().default(0),
  total: real("total").notNull(),
  vatExemptionReason: text("vat_exemption_reason"), // Art.º 40º do CIVA
  // Dates
  issueDate: integer("issue_date", { mode: 'timestamp' }).notNull(),
  dueDate: integer("due_date", { mode: 'timestamp' }),
  paymentDate: integer("payment_date", { mode: 'timestamp' }),
  // Status
  status: text("status").notNull().default('draft'), // 'draft', 'issued', 'paid', 'cancelled'
  // Portuguese fiscal compliance
  atcud: text("atcud"), // Código Único de Documento (ATCUD)
  hash: text("hash"), // Hash de validação (assinatura)
  qrCode: text("qr_code"), // QR Code data for AT
  // Payment details
  paymentMethod: text("payment_method"), // 'transfer', 'cash', 'mb', 'mbway', etc.
  paymentReference: text("payment_reference"),
  // Files
  pdfPath: text("pdf_path"), // Path to generated PDF
  // Notes
  notes: text("notes"),
  internalNotes: text("internal_notes"),
  // Audit
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  managerIdIdx: index('manager_id_idx').on(t.managerId),
  createdByIdx: index('created_by_idx').on(t.createdBy)
}));

export const financialRecordsRelations = relations(financialRecords, ({ one }) => ({
  user: one(users, {
    fields: [financialRecords.userId],
    references: [users.id],
  }),
}));

export const paymentRequestsRelations = relations(paymentRequests, ({ one }) => ({
  technician: one(users, {
    fields: [paymentRequests.technicianId],
    references: [users.id],
  }),
  reviewer: one(users, {
    fields: [paymentRequests.reviewedBy],
    references: [users.id],
  }),
}));

export const schedulesRelations = relations(schedules, ({ one }) => ({
  technician: one(users, {
    fields: [schedules.technicianId],
    references: [users.id],
  }),
  client: one(clients, {
    fields: [schedules.clientId],
    references: [clients.id],
  }),
  createdByUser: one(users, {
    fields: [schedules.createdBy],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  manager: one(users, {
    fields: [invoices.managerId],
    references: [users.id],
  }),
  createdByUser: one(users, {
    fields: [invoices.createdBy],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  serviceOrders: many(serviceOrders),
  auditLogs: many(auditLogs),
  financialRecords: many(financialRecords),
  paymentRequests: many(paymentRequests),
  schedules: many(schedules),
  invoices: many(invoices),
}));

export const clientsRelations = relations(clients, ({ many }) => ({
  serviceOrders: many(serviceOrders),
  budgets: many(budgets),
  schedules: many(schedules),
}));

export const budgetsRelations = relations(budgets, ({ one }) => ({
  client: one(clients, {
    fields: [budgets.clientId],
    references: [clients.id],
  }),
}));

export const serviceOrdersRelations = relations(serviceOrders, ({ one }) => ({
  client: one(clients, {
    fields: [serviceOrders.clientId],
    references: [clients.id],
  }),
  technician: one(users, {
    fields: [serviceOrders.technicianId],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
});

export const insertServiceOrderSchema = createInsertSchema(serviceOrders).omit({
  id: true,
  createdAt: true,
  workedParts: true,
  awCount: true,
}).extend({
  awCount: z.number().optional().nullable(),
  serviceValue: z.number().optional().nullable(),
  adminValue: z.number().optional().nullable(),
  images: z.string().optional().transform(val => val || null),
  workedParts: z.string().nullable().optional(),
});

export const insertBudgetSchema = z.object({
  date: z.string().or(z.date()).transform(val => {
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val;
  }),
  clientId: z.number(),
  vehicle: z.string(),
  plate: z.string().optional().nullable(),
  chassis: z.string().optional().nullable(),
  vehicleDamage: z.string().optional().transform(val => val || null),
  vehicleImage: z.string().optional().nullable(),
  images: z.string().optional().nullable(),
  totalValue: z.number().optional(),
  totalAW: z.number().optional(),
  status: z.string().default('draft'),
  publicToken: z.string().optional().nullable(),
});

export const insertFinancialRecordSchema = createInsertSchema(financialRecords).omit({
  id: true,
  createdAt: true,
});

export const insertPaymentRequestSchema = createInsertSchema(paymentRequests).omit({
  id: true,
  createdAt: true,
  requestDate: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertScheduleSchema = createInsertSchema(schedules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  date: z.string().or(z.date()).transform(val => {
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val;
  }),
  period: z.enum(['morning', 'afternoon', 'full_day']),
  serviceType: z.enum(['amassado', 'granizo', 'outros']),
  status: z.enum(['scheduled', 'confirmed', 'completed', 'cancelled']).default('scheduled'),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertServiceOrder = z.infer<typeof insertServiceOrderSchema>;
export type ServiceOrder = typeof serviceOrders.$inferSelect;
export type InsertBudget = z.infer<typeof insertBudgetSchema>;
export type Budget = typeof budgets.$inferSelect;
export type InsertFinancialRecord = z.infer<typeof insertFinancialRecordSchema>;
export type FinancialRecord = typeof financialRecords.$inferSelect;
export type InsertPaymentRequest = z.infer<typeof insertPaymentRequestSchema>;
export type PaymentRequest = typeof paymentRequests.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;
export type Schedule = typeof schedules.$inferSelect;

export const insertCompanySettingsSchema = createInsertSchema(companySettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  issueDate: z.string().or(z.date()).transform(val => {
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val;
  }),
  dueDate: z.string().or(z.date()).optional().nullable().transform(val => {
    if (!val) return null;
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val;
  }),
  paymentDate: z.string().or(z.date()).optional().nullable().transform(val => {
    if (!val) return null;
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val;
  }),
});

// Refresh Tokens table for JWT authentication
export const refreshTokens = sqliteTable("refresh_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  token: text("token").notNull().unique(),
  userId: integer("user_id").references(() => users.id).notNull(),
  expiresAt: integer("expires_at", { mode: 'timestamp' }).notNull(),
  createdAt: integer("created_at", { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  revokedAt: integer("revoked_at", { mode: 'timestamp' }),
}, (t) => ({
  userIdIdx: index('user_id_idx').on(t.userId)
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, {
    fields: [refreshTokens.userId],
    references: [users.id],
  }),
}));

export const insertRefreshTokenSchema = createInsertSchema(refreshTokens).omit({
  id: true,
  createdAt: true,
});

export type InsertCompanySettings = z.infer<typeof insertCompanySettingsSchema>;
export type CompanySettings = typeof companySettings.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InsertRefreshToken = z.infer<typeof insertRefreshTokenSchema>;
export type RefreshToken = typeof refreshTokens.$inferSelect;
