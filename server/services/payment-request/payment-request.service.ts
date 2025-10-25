import { eq, desc } from "drizzle-orm";
import { paymentRequests, users, type PaymentRequest, type InsertPaymentRequest } from "@shared/schema";
import { BaseService } from "../base.service";
import type { PaymentRequestWithTechnician } from "../types";

export class PaymentRequestService extends BaseService {
  async getAll(): Promise<PaymentRequestWithTechnician[]> {
    try {
      const requests = await this.db
        .select()
        .from(paymentRequests)
        .leftJoin(users, eq(paymentRequests.technicianId, users.id))
        .orderBy(desc(paymentRequests.createdAt));
      
      return requests.map((row) => {
        if (!row.users) {
          return {
            ...row.payment_requests,
            technician: null,
          };
        }
        const { password, ...safeTechnician } = row.users;
        return {
          ...row.payment_requests,
          technician: safeTechnician as any,
        };
      });
    } catch (error) {
      this.logError('Error getting all payment requests', error);
      throw error;
    }
  }

  async create(paymentRequest: InsertPaymentRequest): Promise<PaymentRequest> {
    try {
      const [created] = await this.db
        .insert(paymentRequests)
        .values(paymentRequest)
        .returning();
      
      this.log('Payment request created successfully', { id: created.id, technicianId: created.technicianId });
      return created;
    } catch (error) {
      this.logError('Error creating payment request', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertPaymentRequest>): Promise<PaymentRequest | undefined> {
    try {
      // CRITICAL: Remove undefined fields to preserve existing data (description, amount, status, etc.)
      const sanitizedData = this.sanitizeUpdate(updateData);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { id });
        const [existing] = await this.db.select().from(paymentRequests)
          .where(eq(paymentRequests.id, id));
        return existing || undefined;
      }
      
      const [updated] = await this.db
        .update(paymentRequests)
        .set(sanitizedData)
        .where(eq(paymentRequests.id, id))
        .returning();
      
      if (updated) {
        this.log('Payment request updated successfully', { id });
      }
      return updated || undefined;
    } catch (error) {
      this.logError('Error updating payment request', error);
      return undefined;
    }
  }
}

export const paymentRequestService = new PaymentRequestService();
