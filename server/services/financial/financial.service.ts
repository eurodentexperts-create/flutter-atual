import { desc, eq } from "drizzle-orm";
import { financialRecords, users, type FinancialRecord, type InsertFinancialRecord } from "@shared/schema";
import { BaseService } from "../base.service";
import type { FinancialRecordWithUser } from "../types";

export class FinancialRecordService extends BaseService {
  async getAll(): Promise<FinancialRecordWithUser[]> {
    try {
      const records = await this.db
        .select()
        .from(financialRecords)
        .leftJoin(users, eq(financialRecords.userId, users.id))
        .orderBy(desc(financialRecords.createdAt));
      
      return records.map((row) => {
        if (!row.users) {
          return {
            ...row.financial_records,
            user: null,
          };
        }
        const { password, ...safeUser } = row.users;
        return {
          ...row.financial_records,
          user: safeUser as any,
        };
      });
    } catch (error) {
      this.logError('Error getting all financial records', error);
      throw error;
    }
  }

  async create(financialRecord: InsertFinancialRecord): Promise<FinancialRecord> {
    try {
      const [created] = await this.db
        .insert(financialRecords)
        .values(financialRecord)
        .returning();
      
      this.log('Financial record created successfully', { id: created.id, type: created.type, amount: created.amount });
      return created;
    } catch (error) {
      this.logError('Error creating financial record', error);
      throw error;
    }
  }
}

export const financialRecordService = new FinancialRecordService();
