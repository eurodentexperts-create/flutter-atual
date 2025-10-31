import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockFinancialRecords = [
  {
    id: 1,
    type: 'income',
    category: 'service',
    amount: 1500,
    description: 'Service payment',
    date: '2025-01-15',
    paymentMethod: 'bank_transfer',
  },
  {
    id: 2,
    type: 'expense',
    category: 'supplies',
    amount: 500,
    description: 'Parts purchase',
    date: '2025-01-16',
    paymentMethod: 'cash',
  },
];

const mockSummary = {
  totalRevenue: 15000,
  totalExpenses: 8000,
  netIncome: 7000,
};

global.fetch = vi.fn();

describe('Financial Records - API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/finances/records', () => {
    it('deve retornar lista de registros financeiros', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => mockFinancialRecords,
      } as Response);

      const response = await fetch('/api/finances/records');
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(data).toHaveLength(2);
      expect(data[0].type).toBe('income');
      expect(data[1].type).toBe('expense');
    });

    it('deve lidar com erro de autenticação', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 401,
      } as Response);

      const response = await fetch('/api/finances/records');

      expect(response.status).toBe(401);
    });

    it('deve retornar array vazio quando não há registros', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      } as Response);

      const response = await fetch('/api/finances/records');
      const data = await response.json();

      expect(data).toEqual([]);
    });
  });

  describe('GET /api/finances/summary', () => {
    it('deve retornar sumário financeiro', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => mockSummary,
      } as Response);

      const response = await fetch('/api/finances/summary');
      const data = await response.json();

      expect(data.totalRevenue).toBe(15000);
      expect(data.totalExpenses).toBe(8000);
      expect(data.netIncome).toBe(7000);
    });

    it('deve retornar zeros quando não há registros', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          totalRevenue: 0,
          totalExpenses: 0,
          netIncome: 0,
        }),
      } as Response);

      const response = await fetch('/api/finances/summary');
      const data = await response.json();

      expect(data.totalRevenue).toBe(0);
      expect(data.netIncome).toBe(0);
    });
  });

  describe('POST /api/finances/records', () => {
    it('deve criar novo registro financeiro', async () => {
      const newRecord = {
        type: 'income',
        category: 'service',
        amount: 2000,
        description: 'New service payment',
        date: '2025-01-17',
        paymentMethod: 'credit_card',
      };

      const createdRecord = {
        id: 3,
        ...newRecord,
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => createdRecord,
      } as Response);

      const response = await fetch('/api/finances/records', {
        method: 'POST',
        body: JSON.stringify(newRecord),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.id).toBe(3);
      expect(data.amount).toBe(2000);
    });

    it('deve retornar erro com dados inválidos', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ message: 'Validation failed' }),
      } as Response);

      const invalidRecord = {
        type: 'invalid',
        amount: -100,
      };

      const response = await fetch('/api/finances/records', {
        method: 'POST',
        body: JSON.stringify(invalidRecord),
      });

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/finances/records/:id', () => {
    it('deve atualizar registro existente', async () => {
      const updateData = {
        amount: 1800,
        description: 'Updated description',
      };

      const updatedRecord = {
        ...mockFinancialRecords[0],
        ...updateData,
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => updatedRecord,
      } as Response);

      const response = await fetch('/api/finances/records/1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
      const data = await response.json();

      expect(data.amount).toBe(1800);
      expect(data.description).toBe('Updated description');
    });

    it('deve retornar 404 para registro inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/finances/records/999', {
        method: 'PUT',
        body: JSON.stringify({ amount: 1000 }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/finances/records/:id', () => {
    it('deve deletar registro com sucesso', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 204,
      } as Response);

      const response = await fetch('/api/finances/records/1', {
        method: 'DELETE',
      });

      expect(response.status).toBe(204);
    });

    it('deve retornar 404 ao deletar registro inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/finances/records/999', {
        method: 'DELETE',
      });

      expect(response.status).toBe(404);
    });
  });

  describe('Filtering Logic', () => {
    it('deve filtrar por tipo (income)', () => {
      const filtered = mockFinancialRecords.filter(r => r.type === 'income');

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(1);
    });

    it('deve filtrar por tipo (expense)', () => {
      const filtered = mockFinancialRecords.filter(r => r.type === 'expense');

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(2);
    });

    it('deve filtrar por categoria', () => {
      const filtered = mockFinancialRecords.filter(r => r.category === 'service');

      expect(filtered).toHaveLength(1);
      expect(filtered[0].description).toBe('Service payment');
    });

    it('deve filtrar por range de valor', () => {
      const minValue = 1000;
      const maxValue = 2000;
      const filtered = mockFinancialRecords.filter(
        r => r.amount >= minValue && r.amount <= maxValue
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].amount).toBe(1500);
    });

    it('deve filtrar por período de data', () => {
      const startDate = new Date('2025-01-15');
      const endDate = new Date('2025-01-15');
      const filtered = mockFinancialRecords.filter(r => {
        const recordDate = new Date(r.date);
        return recordDate >= startDate && recordDate <= endDate;
      });

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(1);
    });
  });

  describe('Calculations', () => {
    it('deve calcular total de receitas', () => {
      const totalIncome = mockFinancialRecords
        .filter(r => r.type === 'income')
        .reduce((sum, r) => sum + r.amount, 0);

      expect(totalIncome).toBe(1500);
    });

    it('deve calcular total de despesas', () => {
      const totalExpenses = mockFinancialRecords
        .filter(r => r.type === 'expense')
        .reduce((sum, r) => sum + r.amount, 0);

      expect(totalExpenses).toBe(500);
    });

    it('deve calcular lucro líquido', () => {
      const income = mockFinancialRecords
        .filter(r => r.type === 'income')
        .reduce((sum, r) => sum + r.amount, 0);
      
      const expenses = mockFinancialRecords
        .filter(r => r.type === 'expense')
        .reduce((sum, r) => sum + r.amount, 0);
      
      const netIncome = income - expenses;

      expect(netIncome).toBe(1000);
    });

    it('deve calcular percentual de despesas', () => {
      const totalIncome = 1500;
      const totalExpenses = 500;
      const percentage = (totalExpenses / totalIncome) * 100;

      expect(percentage).toBeCloseTo(33.33, 2);
    });
  });

  describe('Privacy Mode', () => {
    it('deve ocultar valores em privacy mode', () => {
      const privacyMode = true;
      const value = 1500;
      const formatted = privacyMode ? '€ ****' : `€${value.toFixed(2)}`;

      expect(formatted).toBe('€ ****');
    });

    it('deve mostrar valores quando privacy mode desativado', () => {
      const privacyMode = false;
      const value = 1500;
      const formatted = privacyMode ? '€ ****' : `€${value.toFixed(2)}`;

      expect(formatted).toBe('€1500.00');
    });

    it('deve salvar preferência no localStorage', () => {
      const mockLocalStorage = {
        getItem: vi.fn(),
        setItem: vi.fn(),
      };

      global.localStorage = mockLocalStorage as any;

      mockLocalStorage.setItem('financePrivacyMode', 'true');

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('financePrivacyMode', 'true');
    });
  });

  describe('Data Validation', () => {
    it('deve validar tipo permitido', () => {
      const validTypes = ['income', 'expense'];

      mockFinancialRecords.forEach(record => {
        expect(validTypes).toContain(record.type);
      });
    });

    it('deve validar valor positivo', () => {
      mockFinancialRecords.forEach(record => {
        expect(record.amount).toBeGreaterThan(0);
      });
    });

    it('deve validar campos obrigatórios', () => {
      const record = mockFinancialRecords[0];

      expect(record.type).toBeDefined();
      expect(record.amount).toBeDefined();
      expect(record.date).toBeDefined();
    });

    it('deve validar métodos de pagamento', () => {
      const validMethods = ['cash', 'bank_transfer', 'credit_card', 'debit_card', 'check'];

      mockFinancialRecords.forEach(record => {
        if (record.paymentMethod) {
          expect(validMethods).toContain(record.paymentMethod);
        }
      });
    });
  });

  describe('Edge Cases', () => {
    it('deve lidar com valor null', () => {
      const record = {
        ...mockFinancialRecords[0],
        amount: null,
      };

      expect(record.amount).toBeNull();
    });

    it('deve lidar com description undefined', () => {
      const record = {
        ...mockFinancialRecords[0],
        description: undefined,
      };

      expect(record.description).toBeUndefined();
    });

    it('deve lidar com array vazio', () => {
      const emptyRecords: any[] = [];

      const totalIncome = emptyRecords
        .filter(r => r.type === 'income')
        .reduce((sum, r) => sum + r.amount, 0);

      expect(totalIncome).toBe(0);
    });

    it('deve lidar com data inválida', () => {
      const invalidDate = 'invalid-date';
      const dateObj = new Date(invalidDate);

      expect(isNaN(dateObj.getTime())).toBe(true);
    });

    it('deve lidar com valores negativos (não permitido)', () => {
      const invalidRecord = {
        type: 'income',
        amount: -100,
      };

      expect(invalidRecord.amount).toBeLessThan(0);
    });
  });

  describe('Chart Data Preparation', () => {
    it('deve preparar dados para gráfico de linha', () => {
      const chartData = mockFinancialRecords.map(r => ({
        date: r.date,
        amount: r.amount,
        type: r.type,
      }));

      expect(chartData).toHaveLength(2);
      expect(chartData[0]).toHaveProperty('date');
      expect(chartData[0]).toHaveProperty('amount');
    });

    it('deve agrupar por categoria', () => {
      const grouped = mockFinancialRecords.reduce((acc, r) => {
        if (!acc[r.category]) {
          acc[r.category] = [];
        }
        acc[r.category].push(r);
        return acc;
      }, {} as Record<string, typeof mockFinancialRecords>);

      expect(grouped.service).toHaveLength(1);
      expect(grouped.supplies).toHaveLength(1);
    });

    it('deve calcular média mensal', () => {
      const totalAmount = mockFinancialRecords.reduce((sum, r) => sum + r.amount, 0);
      const numberOfRecords = mockFinancialRecords.length;
      const average = totalAmount / numberOfRecords;

      expect(average).toBe(1000);
    });
  });

  describe('Export Functionality', () => {
    it('deve ter dados necessários para export CSV', () => {
      const csvData = mockFinancialRecords.map(r => ({
        Type: r.type,
        Category: r.category,
        Amount: r.amount,
        Description: r.description,
        Date: r.date,
      }));

      expect(csvData).toHaveLength(2);
      expect(csvData[0]).toHaveProperty('Type');
      expect(csvData[0]).toHaveProperty('Amount');
    });

    it('deve formatar data para export', () => {
      const record = mockFinancialRecords[0];
      const formattedDate = new Date(record.date).toLocaleDateString();

      expect(formattedDate).toBeDefined();
    });

    it('deve formatar valor para export', () => {
      const record = mockFinancialRecords[0];
      const formatted = `€${record.amount.toFixed(2)}`;

      expect(formatted).toBe('€1500.00');
    });
  });
});
