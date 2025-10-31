import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FinancialRecordService } from '../../services/financial/financial.service';
import type { FinancialRecord, InsertFinancialRecord } from '../../../shared/schema';

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
};

const mockFinancialRecordService = new FinancialRecordService();
(mockFinancialRecordService as any).db = mockDb;

describe('FinancialRecordService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create income financial record', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 1,
        type: 'income',
        amount: 1500.00,
        description: 'Monthly salary payment',
        category: 'bonus',
        userId: 1,
        date: new Date('2025-01-15'),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'income',
        amount: 1500.00,
        description: 'Monthly salary payment',
        category: 'bonus',
        userId: 1,
        date: new Date('2025-01-15'),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.type).toBe('income');
      expect(result.amount).toBe(1500.00);
      expect(result.category).toBe('bonus');
    });

    it('should create expense financial record', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 2,
        type: 'expense',
        amount: 250.50,
        description: 'Office supplies purchase',
        category: 'supplies',
        userId: 2,
        date: new Date('2025-01-20'),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'expense',
        amount: 250.50,
        description: 'Office supplies purchase',
        category: 'supplies',
        userId: 2,
        date: new Date('2025-01-20'),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.type).toBe('expense');
      expect(result.amount).toBe(250.50);
      expect(result.description).toBe('Office supplies purchase');
      expect(result.category).toBe('supplies');
    });

    it('should create displacement expense record', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 3,
        type: 'expense',
        amount: 85.00,
        description: 'Fuel for client visit - 150km',
        category: 'displacement',
        userId: 3,
        date: new Date('2025-01-22'),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'expense',
        amount: 85.00,
        description: 'Fuel for client visit - 150km',
        category: 'displacement',
        userId: 3,
        date: new Date('2025-01-22'),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.type).toBe('expense');
      expect(result.category).toBe('displacement');
      expect(result.amount).toBe(85.00);
    });

    it('should create record with other category', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 4,
        type: 'expense',
        amount: 500.00,
        description: 'Software license renewal',
        category: 'other',
        userId: 1,
        date: new Date(),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'expense',
        amount: 500.00,
        description: 'Software license renewal',
        category: 'other',
        userId: 1,
        date: new Date(),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.category).toBe('other');
    });

    it('should create record without category', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 5,
        type: 'income',
        amount: 2000.00,
        description: 'Client payment',
        category: null,
        userId: 1,
        date: new Date(),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'income',
        amount: 2000.00,
        description: 'Client payment',
        userId: 1,
        date: new Date(),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.category).toBeNull();
    });

    it('should handle negative amounts for corrections', async () => {
      const mockFinancialRecord: FinancialRecord = {
        id: 6,
        type: 'expense',
        amount: -50.00,
        description: 'Refund for incorrect charge',
        category: 'other',
        userId: 1,
        date: new Date(),
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockFinancialRecord]),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'expense',
        amount: -50.00,
        description: 'Refund for incorrect charge',
        category: 'other',
        userId: 1,
        date: new Date(),
      };

      const result = await mockFinancialRecordService.create(insertData);

      expect(result).toBeDefined();
      expect(result.amount).toBe(-50.00);
    });

    it('should handle creation errors', async () => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(new Error('Foreign key constraint')),
        }),
      });

      const insertData: InsertFinancialRecord = {
        type: 'income',
        amount: 1000,
        description: 'Test',
        userId: 999,
        date: new Date(),
      };

      await expect(mockFinancialRecordService.create(insertData)).rejects.toThrow(
        'Foreign key constraint'
      );
    });
  });

  describe('getAll', () => {
    it('should retrieve all financial records with user data', async () => {
      const mockRecords = [
        {
          financial_records: {
            id: 1,
            type: 'income',
            amount: 1500.00,
            description: 'Salary',
            category: 'bonus',
            userId: 1,
            date: new Date('2025-01-15'),
            createdAt: new Date(),
          },
          users: {
            id: 1,
            username: 'admin',
            password: 'hashed_password',
            role: 'admin',
            name: 'Admin User',
            email: 'admin@test.com',
            phone: null,
            nif: null,
            address: null,
            city: null,
            postalCode: null,
            country: null,
            createdAt: new Date(),
          },
        },
        {
          financial_records: {
            id: 2,
            type: 'expense',
            amount: 250.00,
            description: 'Supplies',
            category: 'supplies',
            userId: 2,
            date: new Date('2025-01-20'),
            createdAt: new Date(),
          },
          users: {
            id: 2,
            username: 'user2',
            password: 'hashed_password',
            role: 'manager',
            name: 'Manager User',
            email: 'manager@test.com',
            phone: null,
            nif: null,
            address: null,
            city: null,
            postalCode: null,
            country: null,
            createdAt: new Date(),
          },
        },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(mockRecords),
          }),
        }),
      });

      const result = await mockFinancialRecordService.getAll();

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(result[0].type).toBe('income');
      expect(result[0].amount).toBe(1500.00);
      expect(result[0].user).toBeDefined();
      expect(result[0].user?.name).toBe('Admin User');
      expect(result[0].user).not.toHaveProperty('password');
      expect(result[1].type).toBe('expense');
      expect(result[1].category).toBe('supplies');
    });

    it('should handle records without user (deleted user)', async () => {
      const mockRecords = [
        {
          financial_records: {
            id: 1,
            type: 'income',
            amount: 1000.00,
            description: 'Payment',
            category: null,
            userId: 999,
            date: new Date(),
            createdAt: new Date(),
          },
          users: null,
        },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(mockRecords),
          }),
        }),
      });

      const result = await mockFinancialRecordService.getAll();

      expect(result).toHaveLength(1);
      expect(result[0].user).toBeNull();
    });

    it('should handle empty records list', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await mockFinancialRecordService.getAll();

      expect(result).toHaveLength(0);
    });

    it('should order records by creation date descending', async () => {
      const mockRecords = [
        {
          financial_records: {
            id: 3,
            type: 'income',
            amount: 500,
            description: 'Latest',
            category: null,
            userId: 1,
            date: new Date(),
            createdAt: new Date('2025-01-25'),
          },
          users: {
            id: 1,
            username: 'user1',
            password: 'pass',
            role: 'admin',
            name: 'User',
            email: 'user@test.com',
            phone: null,
            nif: null,
            address: null,
            city: null,
            postalCode: null,
            country: null,
            createdAt: new Date(),
          },
        },
        {
          financial_records: {
            id: 1,
            type: 'expense',
            amount: 200,
            description: 'Oldest',
            category: null,
            userId: 1,
            date: new Date(),
            createdAt: new Date('2025-01-10'),
          },
          users: {
            id: 1,
            username: 'user1',
            password: 'pass',
            role: 'admin',
            name: 'User',
            email: 'user@test.com',
            phone: null,
            nif: null,
            address: null,
            city: null,
            postalCode: null,
            country: null,
            createdAt: new Date(),
          },
        },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(mockRecords),
          }),
        }),
      });

      const result = await mockFinancialRecordService.getAll();

      expect(result[0].description).toBe('Latest');
      expect(result[1].description).toBe('Oldest');
    });
  });
});
