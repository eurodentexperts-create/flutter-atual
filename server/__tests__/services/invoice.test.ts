import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InvoiceService } from '../../services/invoice/invoice.service';
import type { Invoice, InsertInvoice } from '../../../shared/schema';

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};

const mockInvoiceService = new InvoiceService();
(mockInvoiceService as any).db = mockDb;

describe('InvoiceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create invoice with all required fields', async () => {
      const mockInvoice: Invoice = {
        id: 1,
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Test Manager Ltd',
        managerNif: '123456789',
        managerAddress: 'Test Street 123',
        managerCity: 'Lisbon',
        managerPostalCode: '1000-001',
        managerCountry: 'Portugal',
        managerEmail: 'manager@test.com',
        serviceOrderIds: JSON.stringify([1, 2]),
        items: JSON.stringify([{ description: 'Service', quantity: 1, price: 100 }]),
        subtotal: 100,
        vatRate: 0,
        vatAmount: 0,
        total: 100,
        vatExemptionReason: 'Art.º 40º do CIVA',
        issueDate: new Date('2025-01-15'),
        dueDate: new Date('2025-02-15'),
        status: 'draft',
        paymentDate: null,
        paymentMethod: null,
        atcud: null,
        hash: null,
        qrCode: null,
        paymentReference: null,
        pdfPath: null,
        notes: null,
        internalNotes: null,
        createdAt: new Date(),
        createdBy: 1,
        updatedAt: new Date(),
      };

      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([mockInvoice]),
        }),
      });

      const insertData: InsertInvoice = {
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Test Manager Ltd',
        managerNif: '123456789',
        managerAddress: 'Test Street 123',
        managerCity: 'Lisbon',
        managerPostalCode: '1000-001',
        managerCountry: 'Portugal',
        managerEmail: 'manager@test.com',
        serviceOrderIds: JSON.stringify([1, 2]),
        items: JSON.stringify([{ description: 'Service', quantity: 1, price: 100 }]),
        subtotal: 100,
        vatRate: 0,
        vatAmount: 0,
        total: 100,
        vatExemptionReason: 'Art.º 40º do CIVA',
        issueDate: new Date('2025-01-15'),
        dueDate: new Date('2025-02-15'),
        paymentDate: null,
        status: 'draft',
        createdBy: 1,
      };

      const result = await mockInvoiceService.create(insertData);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.invoiceNumber).toBe('FT FIZ2025/1');
      expect(result.total).toBe(100);
      expect(result.status).toBe('draft');
    });

    it('should handle invoice creation errors', async () => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(new Error('Database error')),
        }),
      });

      const insertData: InsertInvoice = {
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Test Manager Ltd',
        managerNif: '123456789',
        managerAddress: 'Test Street 123',
        managerCity: 'Lisbon',
        managerPostalCode: '1000-001',
        managerCountry: 'Portugal',
        serviceOrderIds: JSON.stringify([1]),
        items: JSON.stringify([]),
        subtotal: 0,
        vatRate: 0,
        vatAmount: 0,
        total: 0,
        issueDate: new Date(),
        dueDate: null,
        paymentDate: null,
        createdBy: 1,
      };

      await expect(mockInvoiceService.create(insertData)).rejects.toThrow('Database error');
    });
  });

  describe('getNextInvoiceNumber', () => {
    it('should generate first invoice number for a new serie/year', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await mockInvoiceService.getNextInvoiceNumber('FT', 2025);

      expect(result).toBe('FT FIZ2025/1');
    });

    it('should increment invoice number when invoices exist', async () => {
      const existingInvoice = {
        id: 1,
        serie: 'FT',
        year: 2025,
        sequentialNumber: 5,
      };

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([existingInvoice]),
          }),
        }),
      });

      const result = await mockInvoiceService.getNextInvoiceNumber('FT', 2025);

      expect(result).toBe('FT FIZ2025/6');
    });

    it('should handle different series correctly', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const ftResult = await mockInvoiceService.getNextInvoiceNumber('FT', 2025);
      expect(ftResult).toBe('FT FIZ2025/1');

      const frResult = await mockInvoiceService.getNextInvoiceNumber('FR', 2025);
      expect(frResult).toBe('FR FR2025/1');
    });
  });

  describe('markAsPaid', () => {
    it('should mark invoice as paid with payment details', async () => {
      const updatedInvoice: Invoice = {
        id: 1,
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Test Manager',
        managerNif: '123456789',
        managerAddress: 'Street',
        managerCity: 'City',
        managerPostalCode: '1000',
        managerCountry: 'Portugal',
        managerEmail: null,
        serviceOrderIds: '[]',
        items: '[]',
        subtotal: 100,
        vatRate: 0,
        vatAmount: 0,
        total: 100,
        vatExemptionReason: null,
        issueDate: new Date(),
        dueDate: null,
        paymentDate: new Date('2025-02-01'),
        status: 'paid',
        paymentMethod: 'transfer',
        atcud: null,
        hash: null,
        qrCode: null,
        paymentReference: null,
        pdfPath: null,
        notes: null,
        internalNotes: null,
        createdAt: new Date(),
        createdBy: 1,
        updatedAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([updatedInvoice]),
          }),
        }),
      });

      const paymentDate = new Date('2025-02-01');
      const result = await mockInvoiceService.markAsPaid(1, paymentDate, 'transfer');

      expect(result).toBeDefined();
      expect(result?.status).toBe('paid');
      expect(result?.paymentDate).toEqual(paymentDate);
      expect(result?.paymentMethod).toBe('transfer');
    });

    it('should return undefined when invoice not found', async () => {
      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await mockInvoiceService.markAsPaid(999, new Date(), 'cash');

      expect(result).toBeUndefined();
    });
  });

  describe('getFinancialSummary', () => {
    it('should calculate financial summary correctly', async () => {
      const mockInvoices = [
        {
          id: 1,
          total: 100,
          status: 'paid',
          issueDate: new Date('2025-01-15'),
        },
        {
          id: 2,
          total: 200,
          status: 'issued',
          issueDate: new Date('2025-01-20'),
        },
        {
          id: 3,
          total: 150,
          status: 'pending',
          issueDate: new Date('2025-01-25'),
        },
        {
          id: 4,
          total: 300,
          status: 'paid',
          issueDate: new Date('2025-01-30'),
        },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(mockInvoices),
        }),
      });

      const result = await mockInvoiceService.getFinancialSummary(
        new Date('2025-01-01'),
        new Date('2025-01-31')
      );

      expect(result.totalIssued).toBe(4);
      expect(result.totalValue).toBe(750);
      expect(result.totalPaid).toBe(400);
      expect(result.paidCount).toBe(2);
      expect(result.totalPending).toBe(350);
      expect(result.pendingCount).toBe(2);
    });

    it('should handle empty invoice list', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      const result = await mockInvoiceService.getFinancialSummary();

      expect(result.totalIssued).toBe(0);
      expect(result.totalValue).toBe(0);
      expect(result.totalPaid).toBe(0);
      expect(result.totalPending).toBe(0);
    });

    it('should handle null totals gracefully', async () => {
      const mockInvoices = [
        { id: 1, total: null, status: 'paid' },
        { id: 2, total: 100, status: 'paid' },
      ];

      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(mockInvoices),
        }),
      });

      const result = await mockInvoiceService.getFinancialSummary();

      expect(result.totalValue).toBe(100);
      expect(result.totalPaid).toBe(100);
    });
  });

  describe('update', () => {
    it('should update invoice fields correctly', async () => {
      const updatedInvoice: Invoice = {
        id: 1,
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Updated Manager',
        managerNif: '123456789',
        managerAddress: 'Updated Street',
        managerCity: 'Lisbon',
        managerPostalCode: '1000-001',
        managerCountry: 'Portugal',
        managerEmail: 'updated@test.com',
        serviceOrderIds: '[]',
        items: '[]',
        subtotal: 200,
        vatRate: 0,
        vatAmount: 0,
        total: 200,
        vatExemptionReason: null,
        issueDate: new Date(),
        dueDate: null,
        paymentDate: null,
        status: 'draft',
        paymentMethod: null,
        atcud: null,
        hash: null,
        qrCode: null,
        paymentReference: null,
        pdfPath: null,
        notes: null,
        internalNotes: null,
        createdAt: new Date(),
        createdBy: 1,
        updatedAt: new Date(),
      };

      mockDb.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([updatedInvoice]),
          }),
        }),
      });

      const result = await mockInvoiceService.update(1, {
        managerFiscalName: 'Updated Manager',
        managerAddress: 'Updated Street',
        managerEmail: 'updated@test.com',
        total: 200,
      });

      expect(result).toBeDefined();
      expect(result?.managerFiscalName).toBe('Updated Manager');
      expect(result?.total).toBe(200);
    });

    it('should sanitize undefined fields in update', async () => {
      const existingInvoice: Invoice = {
        id: 1,
        invoiceNumber: 'FT FIZ2025/1',
        serie: 'FT',
        year: 2025,
        sequentialNumber: 1,
        managerId: 1,
        managerFiscalName: 'Original Manager',
        managerNif: '123456789',
        managerAddress: 'Street',
        managerCity: 'City',
        managerPostalCode: '1000',
        managerCountry: 'Portugal',
        managerEmail: 'original@test.com',
        serviceOrderIds: '[1,2,3]',
        items: '[]',
        subtotal: 100,
        vatRate: 0,
        vatAmount: 0,
        total: 100,
        vatExemptionReason: null,
        issueDate: new Date(),
        dueDate: null,
        paymentDate: null,
        status: 'draft',
        paymentMethod: null,
        atcud: null,
        hash: null,
        qrCode: null,
        paymentReference: null,
        pdfPath: null,
        notes: null,
        internalNotes: null,
        createdAt: new Date(),
        createdBy: 1,
        updatedAt: new Date(),
      };

      const mockGetById = vi.fn().mockResolvedValue(existingInvoice);
      (mockInvoiceService as any).getById = mockGetById;

      const result = await mockInvoiceService.update(1, {
        managerEmail: undefined,
        total: undefined,
      });

      expect(mockGetById).toHaveBeenCalledWith(1);
      expect(result).toBeDefined();
      expect(result?.managerEmail).toBe('original@test.com');
      expect(result?.serviceOrderIds).toBe('[1,2,3]');
      expect(result?.metadata).toBe('{"key":"value"}');
    });
  });

  describe('delete', () => {
    it('should delete invoice successfully', async () => {
      mockDb.delete.mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      });

      const result = await mockInvoiceService.delete(1);

      expect(result).toBe(true);
    });

    it('should return false on delete error', async () => {
      mockDb.delete.mockReturnValue({
        where: vi.fn().mockRejectedValue(new Error('Delete failed')),
      });

      const result = await mockInvoiceService.delete(1);

      expect(result).toBe(false);
    });
  });
});
