import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PaymentRequestService } from '../../services/payment-request/payment-request.service';
import type { PaymentRequest, InsertPaymentRequest } from '../../../shared/schema';

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
};

const mockPaymentRequestService = new PaymentRequestService();
(mockPaymentRequestService as any).db = mockDb;

describe('PaymentRequestService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create payment request with correct amount calculation', async () => {
      const mockPaymentRequest: PaymentRequest = {
        id: 1,
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1, 2, 3]),
        totalAmount: 350.50,
        status: 'pending',
        requestDate: new Date('2025-01-15'),
        reviewedBy: null,
        reviewDate: null,
        notes: null,
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockPaymentRequest]),
        }),
      });

      const insertData: InsertPaymentRequest = {
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1, 2, 3]),
        totalAmount: 350.50,
        status: 'pending',
      };

      const result = await mockPaymentRequestService.create(insertData);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.technicianId).toBe(2);
      expect(result.totalAmount).toBe(350.50);
      expect(result.status).toBe('pending');
      expect(result.serviceOrderIds).toBe(JSON.stringify([1, 2, 3]));
    });

    it('should create payment request with multiple service orders', async () => {
      const serviceOrderIds = [10, 20, 30, 40];
      const mockPaymentRequest: PaymentRequest = {
        id: 5,
        technicianId: 3,
        serviceOrderIds: JSON.stringify(serviceOrderIds),
        totalAmount: 1200.00,
        status: 'pending',
        requestDate: new Date(),
        reviewedBy: null,
        reviewDate: null,
        notes: 'Payment for multiple orders',
        createdAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockPaymentRequest]),
        }),
      });

      const insertData: InsertPaymentRequest = {
        technicianId: 3,
        serviceOrderIds: JSON.stringify(serviceOrderIds),
        totalAmount: 1200.00,
        status: 'pending',
        notes: 'Payment for multiple orders',
      };

      const result = await mockPaymentRequestService.create(insertData);

      expect(result).toBeDefined();
      expect(result.totalAmount).toBe(1200.00);
      expect(JSON.parse(result.serviceOrderIds)).toHaveLength(4);
    });

    it('should handle creation errors', async () => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(new Error('Database constraint violation')),
        }),
      });

      const insertData: InsertPaymentRequest = {
        technicianId: 999,
        serviceOrderIds: JSON.stringify([1]),
        totalAmount: 100,
        status: 'pending',
      };

      await expect(mockPaymentRequestService.create(insertData)).rejects.toThrow(
        'Database constraint violation'
      );
    });
  });

  describe('update', () => {
    it('should approve payment request', async () => {
      const approvedPaymentRequest: PaymentRequest = {
        id: 1,
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1, 2]),
        totalAmount: 500,
        status: 'approved',
        requestDate: new Date('2025-01-15'),
        reviewedBy: 1,
        reviewDate: new Date('2025-01-20'),
        notes: 'Approved by manager',
        createdAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([approvedPaymentRequest]),
          }),
        }),
      });

      const result = await mockPaymentRequestService.update(1, {
        status: 'approved',
        reviewedBy: 1,
        reviewDate: new Date('2025-01-20'),
        notes: 'Approved by manager',
      });

      expect(result).toBeDefined();
      expect(result?.status).toBe('approved');
      expect(result?.reviewedBy).toBe(1);
      expect(result?.notes).toBe('Approved by manager');
    });

    it('should reject payment request', async () => {
      const rejectedPaymentRequest: PaymentRequest = {
        id: 1,
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1]),
        totalAmount: 200,
        status: 'rejected',
        requestDate: new Date(),
        reviewedBy: 1,
        reviewDate: new Date(),
        notes: 'Insufficient documentation',
        createdAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([rejectedPaymentRequest]),
          }),
        }),
      });

      const result = await mockPaymentRequestService.update(1, {
        status: 'rejected',
        reviewedBy: 1,
        reviewDate: new Date(),
        notes: 'Insufficient documentation',
      });

      expect(result).toBeDefined();
      expect(result?.status).toBe('rejected');
      expect(result?.notes).toBe('Insufficient documentation');
    });

    it('should mark payment request as invoiced', async () => {
      const invoicedPaymentRequest: PaymentRequest = {
        id: 1,
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1, 2]),
        totalAmount: 750,
        status: 'invoiced',
        requestDate: new Date(),
        reviewedBy: 1,
        reviewDate: new Date(),
        notes: null,
        createdAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([invoicedPaymentRequest]),
          }),
        }),
      });

      const result = await mockPaymentRequestService.update(1, {
        status: 'invoiced',
      });

      expect(result).toBeDefined();
      expect(result?.status).toBe('invoiced');
    });

    it('should handle update of non-existent payment request', async () => {
      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await mockPaymentRequestService.update(999, {
        status: 'approved',
      });

      expect(result).toBeUndefined();
    });

    it('should sanitize undefined fields in update', async () => {
      const existingPaymentRequest: PaymentRequest = {
        id: 1,
        technicianId: 2,
        serviceOrderIds: JSON.stringify([1, 2, 3]),
        totalAmount: 600,
        status: 'pending',
        requestDate: new Date(),
        reviewedBy: null,
        reviewDate: null,
        notes: 'Original notes',
        createdAt: new Date(),
      };

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([existingPaymentRequest]),
        }),
      });

      const result = await mockPaymentRequestService.update(1, {
        notes: undefined,
        reviewedBy: undefined,
      });

      expect(result).toBeDefined();
      expect(result?.notes).toBe('Original notes');
      expect(result?.serviceOrderIds).toBe(JSON.stringify([1, 2, 3]));
      expect(result?.totalAmount).toBe(600);
    });

    it('should handle update errors gracefully', async () => {
      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockRejectedValue(new Error('Update failed')),
          }),
        }),
      });

      const result = await mockPaymentRequestService.update(1, {
        status: 'approved',
      });

      expect(result).toBeUndefined();
    });
  });

  describe('getAll', () => {
    it('should retrieve all payment requests with technician data', async () => {
      const mockRequests = [
        {
          payment_requests: {
            id: 1,
            technicianId: 2,
            serviceOrderIds: JSON.stringify([1]),
            totalAmount: 100,
            status: 'pending',
            requestDate: new Date(),
            reviewedBy: null,
            reviewDate: null,
            notes: null,
            createdAt: new Date(),
          },
          users: {
            id: 2,
            username: 'tech1',
            password: 'hashed_password',
            role: 'technician',
            name: 'Technician One',
            email: 'tech1@test.com',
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
          payment_requests: {
            id: 2,
            technicianId: 3,
            serviceOrderIds: JSON.stringify([2, 3]),
            totalAmount: 250,
            status: 'approved',
            requestDate: new Date(),
            reviewedBy: 1,
            reviewDate: new Date(),
            notes: 'Approved',
            createdAt: new Date(),
          },
          users: {
            id: 3,
            username: 'tech2',
            password: 'hashed_password',
            role: 'technician',
            name: 'Technician Two',
            email: 'tech2@test.com',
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
            orderBy: vi.fn().mockResolvedValue(mockRequests),
          }),
        }),
      });

      const result = await mockPaymentRequestService.getAll();

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(result[0].totalAmount).toBe(100);
      expect(result[0].technician).toBeDefined();
      expect(result[0].technician?.name).toBe('Technician One');
      expect(result[0].technician).not.toHaveProperty('password');
      expect(result[1].status).toBe('approved');
    });

    it('should handle payment requests without technician', async () => {
      const mockRequests = [
        {
          payment_requests: {
            id: 1,
            technicianId: 999,
            serviceOrderIds: JSON.stringify([1]),
            totalAmount: 100,
            status: 'pending',
            requestDate: new Date(),
            reviewedBy: null,
            reviewDate: null,
            notes: null,
            createdAt: new Date(),
          },
          users: null,
        },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(mockRequests),
          }),
        }),
      });

      const result = await mockPaymentRequestService.getAll();

      expect(result).toHaveLength(1);
      expect(result[0].technician).toBeNull();
    });
  });
});
