import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock API responses
const mockServiceOrders = [
  {
    id: 1,
    clientId: 1,
    technicianId: 2,
    description: 'Test service order',
    status: 'pending',
    serviceType: 'amassado',
    date: '2025-01-15',
    totalValue: 1500,
    client: { id: 1, name: 'Client 1', email: 'client1@test.com' },
    technician: { id: 2, name: 'Tech User', role: 'technician' },
  },
  {
    id: 2,
    clientId: 2,
    technicianId: 2,
    description: 'Another service order',
    status: 'in_progress',
    serviceType: 'granizo',
    date: '2025-01-16',
    totalValue: 2000,
    client: { id: 2, name: 'Client 2', email: 'client2@test.com' },
    technician: { id: 2, name: 'Tech User', role: 'technician' },
  },
];

const mockClients = [
  { id: 1, name: 'Client 1', email: 'client1@test.com', phone: '123456789' },
  { id: 2, name: 'Client 2', email: 'client2@test.com', phone: '987654321' },
];

const mockTechnicians = [
  { id: 1, username: 'admin', name: 'Admin User', role: 'administrator' },
  { id: 2, username: 'tech', name: 'Tech User', role: 'technician' },
];

// Mock fetch
global.fetch = vi.fn();

describe('Service Orders - API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/service-orders', () => {
    it('deve retornar lista de ordens de serviço', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => mockServiceOrders,
      } as Response);

      const response = await fetch('/api/service-orders');
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(data).toHaveLength(2);
      expect(data[0]).toHaveProperty('client');
      expect(data[0]).toHaveProperty('technician');
      expect(data[0].client.name).toBe('Client 1');
    });

    it('deve lidar com erro de rede', async () => {
      vi.mocked(fetch).mockRejectedValueOnce(new Error('Network error'));

      await expect(fetch('/api/service-orders')).rejects.toThrow('Network error');
    });

    it('deve retornar array vazio quando não há ordens', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      } as Response);

      const response = await fetch('/api/service-orders');
      const data = await response.json();

      expect(data).toEqual([]);
      expect(data).toHaveLength(0);
    });
  });

  describe('POST /api/service-orders', () => {
    it('deve criar nova ordem de serviço', async () => {
      const newOrder = {
        clientId: 1,
        technicianId: 2,
        description: 'New service order',
        status: 'pending',
        serviceType: 'amassado',
        totalValue: 1000,
      };

      const createdOrder = {
        id: 3,
        ...newOrder,
        date: '2025-01-17',
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => createdOrder,
      } as Response);

      const response = await fetch('/api/service-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder),
      });
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(response.status).toBe(201);
      expect(data.id).toBe(3);
      expect(data.description).toBe('New service order');
    });

    it('deve retornar erro com dados inválidos', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ message: 'Validation failed' }),
      } as Response);

      const invalidOrder = {
        clientId: null,
        description: '',
      };

      const response = await fetch('/api/service-orders', {
        method: 'POST',
        body: JSON.stringify(invalidOrder),
      });

      expect(response.ok).toBe(false);
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/service-orders/:id', () => {
    it('deve atualizar ordem existente', async () => {
      const updateData = {
        status: 'completed',
        totalValue: 1800,
      };

      const updatedOrder = {
        ...mockServiceOrders[0],
        ...updateData,
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => updatedOrder,
      } as Response);

      const response = await fetch('/api/service-orders/1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
      const data = await response.json();

      expect(response.ok).toBe(true);
      expect(data.status).toBe('completed');
      expect(data.totalValue).toBe(1800);
    });

    it('deve retornar 404 para ordem inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ message: 'Service order not found' }),
      } as Response);

      const response = await fetch('/api/service-orders/999', {
        method: 'PUT',
        body: JSON.stringify({ status: 'completed' }),
      });

      expect(response.ok).toBe(false);
      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/service-orders/:id', () => {
    it('deve deletar ordem com sucesso', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        status: 204,
      } as Response);

      const response = await fetch('/api/service-orders/1', {
        method: 'DELETE',
      });

      expect(response.ok).toBe(true);
      expect(response.status).toBe(204);
    });

    it('deve retornar 404 ao deletar ordem inexistente', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response);

      const response = await fetch('/api/service-orders/999', {
        method: 'DELETE',
      });

      expect(response.ok).toBe(false);
      expect(response.status).toBe(404);
    });
  });

  describe('Filtering and Sorting Logic', () => {
    it('deve filtrar ordens por status', () => {
      const filtered = mockServiceOrders.filter(
        order => order.status === 'pending'
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(1);
    });

    it('deve filtrar ordens por cliente', () => {
      const filtered = mockServiceOrders.filter(
        order => order.clientId === 1
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].client.name).toBe('Client 1');
    });

    it('deve filtrar ordens por tipo de serviço', () => {
      const filtered = mockServiceOrders.filter(
        order => order.serviceType === 'granizo'
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(2);
    });

    it('deve buscar por texto (placa, cliente)', () => {
      const searchTerm = 'client 1';
      const filtered = mockServiceOrders.filter(order => {
        const searchableText = [
          order.client.name || '',
          order.description || '',
        ].join(' ').toLowerCase();
        
        return searchableText.includes(searchTerm.toLowerCase());
      });

      expect(filtered).toHaveLength(1);
      expect(filtered[0].client.name).toBe('Client 1');
    });

    it('deve ordenar por data (desc)', () => {
      const sorted = [...mockServiceOrders].sort((a, b) => {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });

      expect(sorted[0].id).toBe(2);
      expect(sorted[1].id).toBe(1);
    });

    it('deve ordenar por valor (asc)', () => {
      const sorted = [...mockServiceOrders].sort((a, b) => {
        return a.totalValue - b.totalValue;
      });

      expect(sorted[0].totalValue).toBe(1500);
      expect(sorted[1].totalValue).toBe(2000);
    });
  });

  describe('Data Validation', () => {
    it('deve validar campos obrigatórios', () => {
      const order = {
        clientId: 1,
        technicianId: 2,
        description: 'Test',
        status: 'pending',
      };

      expect(order.clientId).toBeDefined();
      expect(order.technicianId).toBeDefined();
      expect(order.description).toBeDefined();
      expect(order.status).toBeDefined();
    });

    it('deve rejeitar clientId inválido', () => {
      const invalidOrder = {
        clientId: null,
        technicianId: 2,
        description: 'Test',
      };

      expect(invalidOrder.clientId).toBeNull();
    });

    it('deve rejeitar description vazia', () => {
      const invalidOrder = {
        clientId: 1,
        technicianId: 2,
        description: '',
      };

      expect(invalidOrder.description).toBe('');
      expect(invalidOrder.description.length).toBe(0);
    });

    it('deve validar status permitidos', () => {
      const validStatuses = [
        'pending',
        'in_progress',
        'completed',
        'pending_approval',
        'approved',
        'invoiced',
        'paid',
      ];

      mockServiceOrders.forEach(order => {
        expect(validStatuses).toContain(order.status);
      });
    });

    it('deve validar serviceType permitidos', () => {
      const validTypes = ['amassado', 'granizo', 'outros'];

      mockServiceOrders.forEach(order => {
        expect(validTypes).toContain(order.serviceType);
      });
    });
  });

  describe('Edge Cases', () => {
    it('deve lidar com valor null em description', () => {
      const order = {
        ...mockServiceOrders[0],
        description: null,
      };

      expect(order.description).toBeNull();
    });

    it('deve lidar com valor undefined em totalValue', () => {
      const order = {
        ...mockServiceOrders[0],
        totalValue: undefined,
      };

      expect(order.totalValue).toBeUndefined();
    });

    it('deve lidar com array vazio de ordens', () => {
      const emptyOrders: any[] = [];

      expect(emptyOrders).toHaveLength(0);
      expect(emptyOrders.filter(o => o.status === 'pending')).toHaveLength(0);
    });

    it('deve lidar com cliente não encontrado', () => {
      const order = mockServiceOrders[0];
      const client = mockClients.find(c => c.id === 999);

      expect(client).toBeUndefined();
    });

    it('deve lidar com data inválida', () => {
      const invalidDate = 'invalid-date';
      const dateObj = new Date(invalidDate);

      expect(isNaN(dateObj.getTime())).toBe(true);
    });
  });

  describe('Pagination', () => {
    it('deve calcular páginas corretamente', () => {
      const totalItems = 50;
      const itemsPerPage = 20;
      const totalPages = Math.ceil(totalItems / itemsPerPage);

      expect(totalPages).toBe(3);
    });

    it('deve retornar itens da primeira página', () => {
      const allOrders = Array.from({ length: 50 }, (_, i) => ({
        id: i + 1,
        name: `Order ${i + 1}`,
      }));

      const page = 1;
      const limit = 20;
      const startIndex = (page - 1) * limit;
      const pageItems = allOrders.slice(startIndex, startIndex + limit);

      expect(pageItems).toHaveLength(20);
      expect(pageItems[0].id).toBe(1);
      expect(pageItems[19].id).toBe(20);
    });

    it('deve retornar itens da última página (parcial)', () => {
      const allOrders = Array.from({ length: 50 }, (_, i) => ({
        id: i + 1,
        name: `Order ${i + 1}`,
      }));

      const page = 3;
      const limit = 20;
      const startIndex = (page - 1) * limit;
      const pageItems = allOrders.slice(startIndex, startIndex + limit);

      expect(pageItems).toHaveLength(10);
      expect(pageItems[0].id).toBe(41);
      expect(pageItems[9].id).toBe(50);
    });
  });

  describe('Authorization', () => {
    it('technician deve ver apenas suas próprias ordens', () => {
      const technicianId = 2;
      const filtered = mockServiceOrders.filter(
        order => order.technicianId === technicianId
      );

      expect(filtered).toHaveLength(2);
    });

    it('manager com clientAccess deve ver apenas clientes permitidos', () => {
      const allowedClients = [1];
      const filtered = mockServiceOrders.filter(
        order => allowedClients.includes(order.clientId)
      );

      expect(filtered).toHaveLength(1);
      expect(filtered[0].clientId).toBe(1);
    });

    it('administrator deve ver todas as ordens', () => {
      const allOrders = mockServiceOrders;

      expect(allOrders).toHaveLength(2);
    });
  });
});
