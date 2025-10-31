import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BudgetService } from '../../services/budget/budget.service';
import type { Budget, InsertBudget } from '../../../shared/schema';

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};

const mockBudgetService = new BudgetService();
(mockBudgetService as any).db = mockDb;

describe('BudgetService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create budget with correct total calculations', async () => {
      const mockBudget: Budget = {
        id: 1,
        date: new Date('2025-01-15'),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: 'WBA12345678901234',
        vehicleDamage: JSON.stringify({ grid: [[0, 1, 0], [1, 1, 0], [0, 0, 0]] }),
        vehicleImage: null,
        images: null,
        totalValue: 500.00,
        totalAW: 450.00,
        status: 'draft',
        publicToken: 'abc123xyz',
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      });
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([mockBudget]),
          }),
        }),
      });

      const insertData: InsertBudget = {
        date: new Date('2025-01-15'),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: 'WBA12345678901234',
        vehicleDamage: JSON.stringify({ grid: [[0, 1, 0], [1, 1, 0], [0, 0, 0]] }),
        totalValue: 500.00,
        totalAW: 450.00,
        status: 'draft',
        publicToken: 'abc123xyz',
      };

      const result = await mockBudgetService.create(insertData);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.totalValue).toBe(500.00);
      expect(result.totalAW).toBe(450.00);
      expect(result.status).toBe('draft');
    });

    it('should create budget with vehicle damage grid', async () => {
      const damageGrid = {
        grid: [
          [1, 1, 0, 0, 0],
          [1, 0, 0, 0, 0],
          [0, 0, 0, 1, 1],
        ],
      };

      const mockBudget: Budget = {
        id: 2,
        date: new Date(),
        clientId: 1,
        vehicle: 'Mercedes C-Class',
        plate: 'XY-99-ZZ',
        chassis: null,
        vehicleDamage: JSON.stringify(damageGrid),
        vehicleImage: null,
        images: null,
        totalValue: 800.00,
        totalAW: 720.00,
        status: 'draft',
        publicToken: null,
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      });
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([mockBudget]),
          }),
        }),
      });

      const insertData: InsertBudget = {
        date: new Date(),
        clientId: 1,
        vehicle: 'Mercedes C-Class',
        plate: 'XY-99-ZZ',
        vehicleDamage: JSON.stringify(damageGrid),
        totalValue: 800.00,
        totalAW: 720.00,
        status: 'draft',
      };

      const result = await mockBudgetService.create(insertData);

      expect(result).toBeDefined();
      expect(result.vehicleDamage).toBe(JSON.stringify(damageGrid));
    });

    it('should handle budget creation errors', async () => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockRejectedValue(new Error('Foreign key constraint failed')),
      });

      const insertData: InsertBudget = {
        date: new Date(),
        clientId: 999,
        vehicle: 'Test Vehicle',
        vehicleDamage: null,
        status: 'draft',
      };

      await expect(mockBudgetService.create(insertData)).rejects.toThrow(
        'Foreign key constraint failed'
      );
    });
  });

  describe('update', () => {
    it('should update budget status to sent', async () => {
      const updatedBudget: Budget = {
        id: 1,
        date: new Date(),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: null,
        vehicleDamage: null,
        vehicleImage: null,
        images: null,
        totalValue: 500.00,
        totalAW: 450.00,
        status: 'sent',
        publicToken: 'abc123',
        createdAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([updatedBudget]),
        }),
      });

      const result = await mockBudgetService.update(1, {
        status: 'sent',
      });

      expect(result).toBeDefined();
      expect(result?.status).toBe('sent');
    });

    it('should update budget totals and preserve other fields', async () => {
      const updatedBudget: Budget = {
        id: 1,
        date: new Date(),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: null,
        vehicleDamage: JSON.stringify({ grid: [[1, 0]] }),
        vehicleImage: 'base64image',
        images: JSON.stringify(['url1', 'url2']),
        totalValue: 600.00,
        totalAW: 540.00,
        status: 'draft',
        publicToken: null,
        createdAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([updatedBudget]),
        }),
      });

      const result = await mockBudgetService.update(1, {
        totalValue: 600.00,
        totalAW: 540.00,
      });

      expect(result).toBeDefined();
      expect(result?.totalValue).toBe(600.00);
      expect(result?.totalAW).toBe(540.00);
      expect(result?.vehicleDamage).toBe(JSON.stringify({ grid: [[1, 0]] }));
      expect(result?.images).toBe(JSON.stringify(['url1', 'url2']));
    });

    it('should sanitize undefined fields to preserve images and metadata', async () => {
      const existingBudget: Budget = {
        id: 1,
        date: new Date(),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: null,
        vehicleDamage: JSON.stringify({ grid: [[1]] }),
        vehicleImage: 'existing_base64_image',
        images: JSON.stringify(['image1.jpg', 'image2.jpg']),
        totalValue: 500.00,
        totalAW: 450.00,
        status: 'draft',
        publicToken: null,
        createdAt: new Date(),
      };

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([existingBudget]),
        }),
      });

      const result = await mockBudgetService.update(1, {
        vehicleImage: undefined,
        images: undefined,
      });

      expect(result).toBeDefined();
      expect(result?.vehicleImage).toBe('existing_base64_image');
      expect(result?.images).toBe(JSON.stringify(['image1.jpg', 'image2.jpg']));
    });

    it('should return undefined on update error', async () => {
      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockRejectedValue(new Error('Update failed')),
        }),
      });

      const result = await mockBudgetService.update(1, {
        status: 'approved',
      });

      expect(result).toBeUndefined();
    });
  });

  describe('delete', () => {
    it('should delete budget successfully', async () => {
      mockDb.delete.mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      });

      const result = await mockBudgetService.delete(1);

      expect(result).toBe(true);
    });

    it('should return false on delete error', async () => {
      mockDb.delete.mockReturnValue({
        where: vi.fn().mockRejectedValue(new Error('Delete failed')),
      });

      const result = await mockBudgetService.delete(1);

      expect(result).toBe(false);
    });
  });

  describe('getByPublicToken', () => {
    it('should retrieve budget by public token', async () => {
      const mockBudget = {
        id: 1,
        date: new Date(),
        clientId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: null,
        vehicleDamage: null,
        vehicleImage: null,
        images: JSON.stringify(['img1.jpg']),
        totalValue: 500.00,
        totalAW: 450.00,
        status: 'sent',
        publicToken: 'unique-token-123',
        createdAt: new Date(),
        client: {
          id: 1,
          name: 'Test Client',
          location: 'Lisbon',
          createdAt: new Date(),
        },
      };

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([mockBudget]),
          }),
        }),
      });

      const result = await mockBudgetService.getByPublicToken('unique-token-123');

      expect(result).toBeDefined();
      expect(result?.publicToken).toBe('unique-token-123');
      expect(result?.client).toBeDefined();
      expect(result?.client.name).toBe('Test Client');
    });

    it('should return undefined for non-existent token', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await mockBudgetService.getByPublicToken('invalid-token');

      expect(result).toBeUndefined();
    });
  });

  describe('getAllPaginated', () => {
    it('should return paginated budgets with correct metadata', async () => {
      const mockBudgets = [
        {
          id: 1,
          date: new Date(),
          clientId: 1,
          vehicle: 'BMW 320d',
          plate: 'AB-12-CD',
          chassis: null,
          vehicleDamage: null,
          totalValue: 500.00,
          totalAW: 450.00,
          status: 'draft',
          publicToken: null,
          createdAt: new Date(),
          client: { id: 1, name: 'Client 1', location: 'Lisbon', createdAt: new Date() },
        },
        {
          id: 2,
          date: new Date(),
          clientId: 2,
          vehicle: 'Audi A4',
          plate: 'XY-34-ZZ',
          chassis: null,
          vehicleDamage: null,
          totalValue: 750.00,
          totalAW: 675.00,
          status: 'sent',
          publicToken: 'token123',
          createdAt: new Date(),
          client: { id: 2, name: 'Client 2', location: 'Porto', createdAt: new Date() },
        },
      ];

      mockDb.select.mockReturnValueOnce({
        from: vi.fn().mockResolvedValue([{ count: 10 }]),
      });

      mockDb.select.mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockReturnValue({
                offset: vi.fn().mockResolvedValue(mockBudgets),
              }),
            }),
          }),
        }),
      });

      const result = await mockBudgetService.getAllPaginated({ page: 1, limit: 2 });

      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(10);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(2);
      expect(result.pagination.totalPages).toBe(5);
      expect(result.data[0].vehicleImage).toBeNull();
      expect(result.data[0].images).toBeNull();
    });

    it('should calculate correct offset for page 2', async () => {
      mockDb.select.mockReturnValueOnce({
        from: vi.fn().mockResolvedValue([{ count: 20 }]),
      });

      const offsetMock = vi.fn().mockResolvedValue([]);
      mockDb.select.mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockReturnValue({
                offset: offsetMock,
              }),
            }),
          }),
        }),
      });

      await mockBudgetService.getAllPaginated({ page: 2, limit: 5 });

      expect(offsetMock).toHaveBeenCalledWith(5);
    });
  });
});
