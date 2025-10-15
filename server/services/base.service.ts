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
}
