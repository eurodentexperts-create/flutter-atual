import { eq } from "drizzle-orm";
import { companySettings, type CompanySettings, type InsertCompanySettings } from "@shared/schema";
import { BaseService } from "../base.service";

export class CompanySettingsService extends BaseService {
  async get(): Promise<CompanySettings | undefined> {
    try {
      const [settings] = await this.db.select().from(companySettings).limit(1);
      return settings || undefined;
    } catch (error) {
      this.logError('Error getting company settings', error);
      throw error;
    }
  }

  async createOrUpdate(settingsData: InsertCompanySettings): Promise<CompanySettings> {
    try {
      const existingSettings = await this.get();
      
      if (existingSettings) {
        // CRITICAL: Remove undefined fields to preserve existing data (logo, branding, invoicing config, etc.)
        const sanitizedData = this.sanitizeUpdate({
          ...settingsData,
          updatedAt: new Date()
        });
        
        if (!sanitizedData) {
          this.log('No valid fields to update, returning existing settings');
          return existingSettings;
        }
        
        const [updated] = await this.db
          .update(companySettings)
          .set(sanitizedData)
          .where(eq(companySettings.id, existingSettings.id))
          .returning();
        
        this.log('Company settings updated successfully');
        return updated;
      } else {
        const [created] = await this.db
          .insert(companySettings)
          .values(settingsData as any)
          .returning();
        
        this.log('Company settings created successfully');
        return created;
      }
    } catch (error) {
      this.logError('Error creating/updating company settings', error);
      throw error;
    }
  }
}

export const companySettingsService = new CompanySettingsService();
