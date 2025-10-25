import { eq, desc } from "drizzle-orm";
import { users, type User, type InsertUser } from "@shared/schema";
import bcrypt from "bcryptjs";
import { BaseService } from "../base.service";

export class UserService extends BaseService {
  async getById(id: number): Promise<User | undefined> {
    try {
      const [user] = await this.db.select().from(users).where(eq(users.id, id));
      return user || undefined;
    } catch (error) {
      this.logError('Error getting user by ID', error);
      throw error;
    }
  }

  async getByUsername(username: string): Promise<User | undefined> {
    try {
      const [user] = await this.db.select().from(users).where(eq(users.username, username));
      return user || undefined;
    } catch (error) {
      this.logError('Error getting user by username', error);
      throw error;
    }
  }

  async create(insertUser: InsertUser): Promise<User> {
    try {
      const hashedPassword = await bcrypt.hash(insertUser.password, 10);
      
      const [createdUser] = await this.db.insert(users).values({
        username: insertUser.username,
        password: hashedPassword,
        name: insertUser.name,
        role: insertUser.role,
        clientAccess: insertUser.clientAccess,
      }).returning();
      
      this.log('User created successfully', { userId: createdUser.id, username: createdUser.username });
      return createdUser;
    } catch (error) {
      this.logError('Error creating user', error);
      throw error;
    }
  }

  async getAll(): Promise<User[]> {
    try {
      return await this.db.select().from(users).orderBy(desc(users.createdAt));
    } catch (error) {
      this.logError('Error getting all users', error);
      throw error;
    }
  }

  async update(id: number, updateData: Partial<InsertUser>): Promise<User | undefined> {
    try {
      const dataToUpdate = { ...updateData };
      
      if (dataToUpdate.password) {
        dataToUpdate.password = await bcrypt.hash(dataToUpdate.password, 10);
      }
      
      // CRITICAL: Remove undefined fields to preserve existing data (fiscalData, clientAccess, etc.)
      const sanitizedData = this.sanitizeUpdate(dataToUpdate);
      
      if (!sanitizedData) {
        this.log('No valid fields to update', { userId: id });
        const existingUser = await this.getById(id);
        return existingUser;
      }
      
      const [updatedUser] = await this.db.update(users)
        .set(sanitizedData)
        .where(eq(users.id, id))
        .returning();
      
      if (updatedUser) {
        this.log('User updated successfully', { userId: id });
      }
      return updatedUser;
    } catch (error) {
      this.logError('Error updating user', error);
      return undefined;
    }
  }

  async delete(id: number): Promise<boolean> {
    try {
      await this.db.delete(users).where(eq(users.id, id));
      this.log('User deleted successfully', { userId: id });
      return true;
    } catch (error) {
      this.logError('Error deleting user', error);
      return false;
    }
  }

  async changePassword(id: number, currentPassword: string, newPassword: string): Promise<boolean> {
    try {
      const user = await this.getById(id);
      if (!user) return false;

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) return false;

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await this.db.update(users)
        .set({ password: hashedPassword })
        .where(eq(users.id, id));
      
      this.log('Password changed successfully', { userId: id });
      return true;
    } catch (error) {
      this.logError('Error changing password', error);
      return false;
    }
  }
}

export const userService = new UserService();
