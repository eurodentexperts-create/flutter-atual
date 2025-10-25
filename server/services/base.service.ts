import { db } from "../db";

export abstract class BaseService {
  protected db = db;

  protected log(message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const serviceName = this.constructor.name;
    console.log(`[${timestamp}] [${serviceName}] ${message}`, data || '');
  }

  protected logError(message: string, error: any) {
    const timestamp = new Date().toISOString();
    const serviceName = this.constructor.name;
    console.error(`[${timestamp}] [${serviceName}] ERROR: ${message}`, error);
  }

  /**
   * CRITICAL: Sanitizes update data by removing undefined fields
   * This prevents Drizzle ORM from overwriting existing data with null/undefined
   * 
   * @param data - Partial update data that may contain undefined fields
   * @returns Sanitized object with undefined fields removed, or undefined if no valid fields remain
   */
  protected sanitizeUpdate<T extends Record<string, any>>(data: Partial<T>): Partial<T> | undefined {
    const originalKeys = Object.keys(data);
    const sanitized = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    ) as Partial<T>;
    
    const sanitizedKeys = Object.keys(sanitized);
    const removedKeys = originalKeys.filter(key => !sanitizedKeys.includes(key));
    
    if (removedKeys.length > 0) {
      this.log('Sanitized update data - removed undefined fields', { 
        originalKeys, 
        sanitizedKeys, 
        removedKeys 
      });
    }
    
    // Return undefined if no valid fields remain (prevents empty db.update())
    return sanitizedKeys.length > 0 ? sanitized : undefined;
  }
}
