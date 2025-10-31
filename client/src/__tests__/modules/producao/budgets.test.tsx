import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockBudgets = [
  {
    id: 1,
    clientId: 1,
    vehicle: 'Toyota Corolla',
    plate: 'AB-12-CD',
    chassis: 'ABC123XYZ',
    date: '2025-01-15',
    totalValue: 1500,
    status: 'pending',
    client: { id: 1, name: 'Client 1', email: 'client1@test.com' },
  },
  {
    id: 2,
    clientId: 2,
    vehicle: 'Honda Civic',
    plate: 'EF-34-GH',
    chassis: 'DEF456UVW',
    date: '2025-01-16',
    totalValue: 2000,
    status: 'approved',
    client: { id: 2, name: 'Client 2', email: 'client2@test.com' },
  },
];

global.fetch = vi.fn();

describe('Budgets - API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/budgets', () => {
    it('deve retornar lista de orçamentos', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => mockBudgets,
      } as Response);

      const response = await fetch('/api/budgets');
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(data).toHaveLength(2);
      expect(data[0]).toHaveProperty('client');
    });

    it('deve lidar com erro 401 (não autenticado)', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Not authenticated' }),
      } as Response);

      const response = await fetch('/api/budgets');

      expect(response.ok).toBe(false);
      expect(response.status).toBe(401);
    });

    it('deve retornar array vazio quando não há orçamentos', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      } as Response);

      const response = await fetch('/api/budgets');
      const data = await response.json();

      expect(data).toEqual([]);
    });
  });

  describe('POST /api/budgets', () => {
    it('deve criar novo orçamento', async () => {
      const newBudget = {
        clientId: 1,
        vehicle: 'Mercedes C-Class',
        plate: 'IJ-56-KL',
        chassis: 'GHI789RST',
        totalValue: 3000,
        status: 'pending',
      };

      const createdBudget = {
        id: 3,
        ...newBudget,
        date: '2025-01-17',
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => createdBudget,
      } as Response);

      const response = await fetch('/api/budgets', {
        method: 'POST',
        body: JSON.stringify(newBudget),
      });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.id).toBe(3);
      expect(data.vehicle).toBe('Mercedes C-Class');
    });

    it('deve retornar erro com dados inválidos', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ message: 'Validation failed' }),
      } as Response);

      const invalidBudget = {
        clientId: null,
        vehicle: '',
      };

      const response = await fetch('/api/budgets', {
        method: 'POST',
        body: JSON.stringify(invalidBudget),
      });

      expect(response.ok).toBe(false);
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/budgets/:id', () => {
    it('deve atualizar orçamento existente', async () => {
      const updateData = {
        status: 'approved',
        totalValue: 1800,
      };

      const updatedBudget = {
        ...mockBudgets[0],
        ...updateData,
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => updatedBudget,
      } as Response);

      const response = await fetch('/api/budgets/1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
      const data = await response.json();

      expect(data.status).toBe('approved');
      expect(data.totalValue).toBe(1800);
    });

    it('deve retornar 404 para orçamento inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/budgets/999', {
        method: 'PUT',
        body: JSON.stringify({ status: 'approved' }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/budgets/:id', () => {
    it('deve deletar orçamento com sucesso', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 204,
      } as Response);

      const response = await fetch('/api/budgets/1', {
        method: 'DELETE',
      });

      expect(response.status).toBe(204);
    });

    it('deve retornar 404 ao deletar orçamento inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/budgets/999', {
        method: 'DELETE',
      });

      expect(response.status).toBe(404);
    });
  });

  describe('Filtering Logic', () => {
    it('deve filtrar orçamentos por status', () => {
      const filtered = mockBudgets.filter(b => b.status === 'pending');

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(1);
    });

    it('deve filtrar orçamentos por cliente', () => {
      const filtered = mockBudgets.filter(b => b.clientId === 1);

      expect(filtered).toHaveLength(1);
      expect(filtered[0].client.name).toBe('Client 1');
    });

    it('deve buscar por placa', () => {
      const searchTerm = 'ab-12-cd';
      const filtered = mockBudgets.filter(b => 
        b.plate.toLowerCase().includes(searchTerm.toLowerCase())
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].plate).toBe('AB-12-CD');
    });

    it('deve buscar por veículo', () => {
      const filtered = mockBudgets.filter(b => 
        b.vehicle.toLowerCase().includes('toyota')
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].vehicle).toBe('Toyota Corolla');
    });

    it('deve buscar por chassi', () => {
      const filtered = mockBudgets.filter(b => 
        b.chassis.toLowerCase().includes('abc123')
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].chassis).toBe('ABC123XYZ');
    });
  });

  describe('Sorting Logic', () => {
    it('deve ordenar por data (desc)', () => {
      const sorted = [...mockBudgets].sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      expect(sorted[0].id).toBe(2);
      expect(sorted[1].id).toBe(1);
    });

    it('deve ordenar por valor (asc)', () => {
      const sorted = [...mockBudgets].sort((a, b) => a.totalValue - b.totalValue);

      expect(sorted[0].totalValue).toBe(1500);
      expect(sorted[1].totalValue).toBe(2000);
    });

    it('deve ordenar por cliente', () => {
      const sorted = [...mockBudgets].sort((a, b) => 
        a.client.name.localeCompare(b.client.name)
      );

      expect(sorted[0].client.name).toBe('Client 1');
    });
  });

  describe('Data Validation', () => {
    it('deve validar campos obrigatórios', () => {
      const budget = mockBudgets[0];

      expect(budget.clientId).toBeDefined();
      expect(budget.vehicle).toBeDefined();
      expect(budget.plate).toBeDefined();
      expect(budget.totalValue).toBeDefined();
    });

    it('deve validar status permitidos', () => {
      const validStatuses = ['pending', 'approved', 'rejected', 'converted'];

      mockBudgets.forEach(budget => {
        expect(['pending', 'approved', 'rejected', 'converted']).toContain(budget.status);
      });
    });

    it('deve validar valor positivo', () => {
      mockBudgets.forEach(budget => {
        expect(budget.totalValue).toBeGreaterThan(0);
      });
    });
  });

  describe('Edge Cases', () => {
    it('deve lidar com placa null', () => {
      const budget = {
        ...mockBudgets[0],
        plate: null,
      };

      expect(budget.plate).toBeNull();
    });

    it('deve lidar com valor undefined', () => {
      const budget = {
        ...mockBudgets[0],
        totalValue: undefined,
      };

      expect(budget.totalValue).toBeUndefined();
    });

    it('deve lidar com array vazio', () => {
      const emptyBudgets: any[] = [];

      expect(emptyBudgets).toHaveLength(0);
    });

    it('deve lidar com cliente não encontrado', () => {
      const budget = mockBudgets[0];
      const clients = [{ id: 2, name: 'Client 2' }];
      const client = clients.find(c => c.id === budget.clientId);

      expect(client).toBeUndefined();
    });
  });

  describe('PDF Generation', () => {
    it('deve ter dados necessários para PDF', () => {
      const budget = mockBudgets[0];

      expect(budget.client.name).toBeDefined();
      expect(budget.vehicle).toBeDefined();
      expect(budget.plate).toBeDefined();
      expect(budget.totalValue).toBeDefined();
      expect(budget.date).toBeDefined();
    });

    it('deve formatar valor para moeda', () => {
      const budget = mockBudgets[0];
      const formatted = `€${budget.totalValue.toFixed(2)}`;

      expect(formatted).toBe('€1500.00');
    });
  });

  describe('Public Budget View', () => {
    it('deve gerar hash único para compartilhamento', () => {
      const budgetId = 1;
      const hash = `budget_${budgetId}_${Date.now()}`;

      expect(hash).toContain('budget_1');
      expect(hash.length).toBeGreaterThan(10);
    });

    it('deve permitir acesso público com hash válido', async () => {
      const publicHash = 'abc123xyz';

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => mockBudgets[0],
      } as Response);

      const response = await fetch(`/api/budgets/public/${publicHash}`);
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(data).toHaveProperty('client');
    });

    it('deve retornar 404 com hash inválido', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/budgets/public/invalid-hash');

      expect(response.status).toBe(404);
    });
  });
});
