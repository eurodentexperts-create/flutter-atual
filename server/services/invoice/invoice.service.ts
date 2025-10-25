import { eq, desc, and, gte, lte, or, sql } from "drizzle-orm";
import { invoices, serviceOrders, paymentRequests, users, type Invoice, type InsertInvoice } from "@shared/schema";
import { BaseService } from "../base.service";
import type { InvoiceWithManager } from "../types";

export class InvoiceService extends BaseService {
  async getAll(): Promise<InvoiceWithManager[]> {
    try {
      const allInvoices = await this.db.select().from(invoices)
        .leftJoin(users, eq(invoices.managerId, users.id))
        .orderBy(desc(invoices.createdAt));

      return allInvoices.map((row) => {
        if (!row.users) {
          return {
            ...row.invoices,
            manager: null,
          };
        }
        const { password, ...safeManager } = row.users;
        return {
          ...row.invoices,
          manager: safeManager as any,
        };
      });
    } catch (error) {
      this.logError('Error getting all invoices', error);
      throw error;
    }
  }

  async getById(id: number): Promise<InvoiceWithManager | undefined> {
    try {
      const [result] = await this.db.select().from(invoices)
        .leftJoin(users, eq(invoices.managerId, users.id))
        .where(eq(invoices.id, id));

      if (!result) return undefined;

      if (!result.users) {
        return {
          ...result.invoices,
          manager: null,
        };
      }

      const { password, ...safeManager } = result.users;
      return {
        ...result.invoices,
        manager: safeManager as any,
      };
    } catch (error) {
      this.logError('Error getting invoice by ID', error);
      throw error;
    }
  }

  async getByManager(managerId: number): Promise<InvoiceWithManager[]> {
    try {
      const result = await this.db.select().from(invoices)
        .leftJoin(users, eq(invoices.managerId, users.id))
        .where(eq(invoices.managerId, managerId))
        .orderBy(desc(invoices.createdAt));

      return result.map((row) => {
        if (!row.users) {
          return {
            ...row.invoices,
            manager: null,
          };
        }
        const { password, ...safeManager } = row.users;
        return {
          ...row.invoices,
          manager: safeManager as any,
        };
      });
    } catch (error) {
      this.logError('Error getting invoices by manager', error);
      throw error;
    }
  }

  async create(insertInvoice: InsertInvoice): Promise<Invoice> {
    try {
      const [created] = await this.db.insert(invoices).values(insertInvoice).returning();
      this.log('Invoice created successfully', { id: created.id, number: created.invoiceNumber, status: created.status });
      return created;
    } catch (error) {
      this.logError('Error creating invoice', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertInvoice>): Promise<Invoice | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data (serviceOrderIds, metadata, etc.)
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { id });
        const existing = await this.getById(id);
        return existing ? existing as Invoice : undefined;
      }
      
      const [updated] = await this.db.update(invoices).set(sanitizedData)
        .where(eq(invoices.id, id)).returning();

      if (updated) {
        this.log('Invoice updated successfully', { id });
      }
      return updated || undefined;
    } catch (error) {
      this.logError('Error updating invoice', error);
      throw error;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(invoices).where(eq(invoices.id, id));
      this.log('Invoice deleted successfully', { id });
      return true;
    } catch (error) {
      this.logError('Error deleting invoice', error);
      return false;
    }
  }

  async issueInvoice(id: number, userId: number): Promise<Invoice | undefined> {
    try {
      const invoice = await this.getById(id);
      if (!invoice) return undefined;

      const serviceOrderIds = typeof invoice.serviceOrderIds === 'string' 
        ? JSON.parse(invoice.serviceOrderIds) 
        : invoice.serviceOrderIds;

      if (!Array.isArray(serviceOrderIds) || serviceOrderIds.length === 0) {
        this.logError('Invalid or empty service order IDs', { invoice });
        return undefined;
      }

      const [updatedInvoice] = await this.db.update(invoices)
        .set({ status: 'issued' as any, updatedAt: new Date() })
        .where(eq(invoices.id, id))
        .returning();

      for (const soId of serviceOrderIds) {
        await this.db.update(serviceOrders)
          .set({ status: 'invoiced' as any })
          .where(eq(serviceOrders.id, soId));

        const paymentReqs = await this.db.select().from(paymentRequests);
        for (const pr of paymentReqs) {
          const prServiceOrderIds = typeof pr.serviceOrderIds === 'string'
            ? JSON.parse(pr.serviceOrderIds)
            : pr.serviceOrderIds;
          
          if (Array.isArray(prServiceOrderIds) && prServiceOrderIds.includes(soId)) {
            await this.db.update(paymentRequests)
              .set({ status: 'invoiced' as any })
              .where(eq(paymentRequests.id, pr.id));
          }
        }
      }

      this.log('Invoice issued successfully', { id, userId });
      return updatedInvoice || undefined;
    } catch (error) {
      this.logError('Error issuing invoice', error);
      throw error;
    }
  }

  async markAsPaid(id: number, paymentDate: Date, paymentMethod: string): Promise<Invoice | undefined> {
    try {
      const [updated] = await this.db.update(invoices)
        .set({
          status: 'paid' as any,
          paymentDate,
          paymentMethod,
          updatedAt: new Date()
        })
        .where(eq(invoices.id, id))
        .returning();

      if (updated) {
        this.log('Invoice marked as paid', { id, paymentMethod });
      }
      return updated || undefined;
    } catch (error) {
      this.logError('Error marking invoice as paid', error);
      throw error;
    }
  }

  async getNextInvoiceNumber(serie: string, year: number): Promise<string> {
    try {
      const existingInvoices = await this.db.select().from(invoices)
        .where(and(
          eq(invoices.serie, serie),
          eq(invoices.year, year)
        ))
        .orderBy(desc(invoices.sequentialNumber));

      const nextSeq = existingInvoices.length > 0 
        ? existingInvoices[0].sequentialNumber + 1 
        : 1;

      const invoiceNumber = `${serie} ${serie === 'FT' ? 'FIZ' : serie}${year}/${nextSeq}`;
      this.log('Generated next invoice number', { serie, year, number: invoiceNumber });
      return invoiceNumber;
    } catch (error) {
      this.logError('Error getting next invoice number', error);
      throw error;
    }
  }

  async deleteIssuedAndCancelled(): Promise<{ deletedCount: number }> {
    try {
      const toDelete = await this.db.select().from(invoices)
        .where(or(
          eq(invoices.status, 'issued' as any),
          eq(invoices.status, 'cancelled' as any)
        ));

      const deletedCount = toDelete.length;

      for (const invoice of toDelete) {
        await this.db.delete(invoices).where(eq(invoices.id, invoice.id));
      }

      this.log('Deleted issued and cancelled invoices', { deletedCount });
      return { deletedCount };
    } catch (error) {
      this.logError('Error deleting issued and cancelled invoices', error);
      return { deletedCount: 0 };
    }
  }

  async getFinancialSummary(dateFrom?: Date, dateTo?: Date) {
    try {
      const conditions = [];
      if (dateFrom) conditions.push(gte(invoices.issueDate, dateFrom));
      if (dateTo) conditions.push(lte(invoices.issueDate, dateTo));

      const allInvoices = await this.db.select().from(invoices)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      const totalIssued = allInvoices.length;
      const totalValue = allInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
      const paidInvoices = allInvoices.filter(inv => inv.status === 'paid');
      const totalPaid = paidInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
      const pendingInvoices = allInvoices.filter(inv => inv.status === 'pending' || inv.status === 'issued');
      const totalPending = pendingInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);

      return {
        totalIssued,
        totalValue,
        totalPaid,
        totalPending,
        paidCount: paidInvoices.length,
        pendingCount: pendingInvoices.length,
      };
    } catch (error) {
      this.logError('Error getting financial summary', error);
      throw error;
    }
  }
}

export const invoiceService = new InvoiceService();
