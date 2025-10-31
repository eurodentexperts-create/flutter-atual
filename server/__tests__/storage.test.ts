import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storageFacade } from '../storage-facade';
import { mockDb } from './mocks/database.mock';

// Mock all services
vi.mock('../services', () => ({
  userService: {
    getById: vi.fn(),
    getByUsername: vi.fn(),
    create: vi.fn(),
    getAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    changePassword: vi.fn(),
  },
  clientService: {
    getAll: vi.fn(),
    getAllPaginated: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  serviceOrderService: {
    getAll: vi.fn(),
    getAllPaginated: vi.fn(),
    getById: vi.fn(),
    getByTechnician: vi.fn(),
    getByClient: vi.fn(),
    getClientStats: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  budgetService: {
    getAll: vi.fn(),
    getAllPaginated: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  scheduleService: {},
  paymentRequestService: {},
  financialRecordService: {},
  invoiceService: {},
  auditService: {},
  companySettingsService: {},
  refreshTokenService: {},
}));

import { userService, clientService, serviceOrderService, budgetService } from '../services';

describe('Storage Facade - CRUD Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('User Operations', () => {
    describe('getUser', () => {
      it('deve retornar usuário por ID', async () => {
        const mockUser = {
          id: 1,
          username: 'admin',
          name: 'Admin User',
          role: 'administrator',
          password: 'hashed',
          clientAccess: null,
        };
        
        vi.mocked(userService.getById).mockResolvedValue(mockUser as any);
        
        const result = await storageFacade.getUser(1);
        
        expect(result).toEqual(mockUser);
        expect(userService.getById).toHaveBeenCalledWith(1);
      });

      it('deve retornar undefined quando usuário não existe', async () => {
        vi.mocked(userService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUser(999);
        
        expect(result).toBeUndefined();
      });

      it('deve lidar com ID null', async () => {
        vi.mocked(userService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUser(null as any);
        
        expect(result).toBeUndefined();
      });

      it('deve lidar com ID negativo', async () => {
        vi.mocked(userService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUser(-1);
        
        expect(result).toBeUndefined();
      });
    });

    describe('getUserByUsername', () => {
      it('deve retornar usuário por username', async () => {
        const mockUser = {
          id: 1,
          username: 'admin',
          name: 'Admin User',
          role: 'administrator',
          password: 'hashed',
          clientAccess: null,
        };
        
        vi.mocked(userService.getByUsername).mockResolvedValue(mockUser as any);
        
        const result = await storageFacade.getUserByUsername('admin');
        
        expect(result).toEqual(mockUser);
        expect(userService.getByUsername).toHaveBeenCalledWith('admin');
      });

      it('deve retornar undefined quando username não existe', async () => {
        vi.mocked(userService.getByUsername).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUserByUsername('nonexistent');
        
        expect(result).toBeUndefined();
      });

      it('deve lidar com username vazio', async () => {
        vi.mocked(userService.getByUsername).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUserByUsername('');
        
        expect(result).toBeUndefined();
      });

      it('deve lidar com username null', async () => {
        vi.mocked(userService.getByUsername).mockResolvedValue(undefined);
        
        const result = await storageFacade.getUserByUsername(null as any);
        
        expect(result).toBeUndefined();
      });
    });

    describe('createUser', () => {
      it('deve criar usuário com dados válidos', async () => {
        const newUser = {
          username: 'newuser',
          password: 'password123',
          name: 'New User',
          role: 'technician' as const,
          clientAccess: null,
        };
        
        const createdUser = {
          id: 1,
          ...newUser,
        };
        
        vi.mocked(userService.create).mockResolvedValue(createdUser as any);
        
        const result = await storageFacade.createUser(newUser);
        
        expect(result).toEqual(createdUser);
        expect(userService.create).toHaveBeenCalledWith(newUser);
      });

      it('deve criar administrator', async () => {
        const adminUser = {
          username: 'admin',
          password: 'password123',
          name: 'Admin User',
          role: 'administrator' as const,
          clientAccess: null,
        };
        
        const createdUser = { id: 1, ...adminUser };
        vi.mocked(userService.create).mockResolvedValue(createdUser as any);
        
        const result = await storageFacade.createUser(adminUser);
        
        expect(result.role).toBe('administrator');
      });

      it('deve criar manager com clientAccess', async () => {
        const managerUser = {
          username: 'manager',
          password: 'password123',
          name: 'Manager User',
          role: 'manager' as const,
          clientAccess: JSON.stringify([1, 2, 3]),
        };
        
        const createdUser = { id: 1, ...managerUser };
        vi.mocked(userService.create).mockResolvedValue(createdUser as any);
        
        const result = await storageFacade.createUser(managerUser);
        
        expect(result.clientAccess).toBe(JSON.stringify([1, 2, 3]));
      });
    });

    describe('getAllUsers', () => {
      it('deve retornar lista de todos os usuários', async () => {
        const mockUsers = [
          { id: 1, username: 'admin', name: 'Admin', role: 'administrator' },
          { id: 2, username: 'tech', name: 'Tech', role: 'technician' },
        ];
        
        vi.mocked(userService.getAll).mockResolvedValue(mockUsers as any);
        
        const result = await storageFacade.getAllUsers();
        
        expect(result).toEqual(mockUsers);
        expect(result).toHaveLength(2);
      });

      it('deve retornar array vazio quando não há usuários', async () => {
        vi.mocked(userService.getAll).mockResolvedValue([]);
        
        const result = await storageFacade.getAllUsers();
        
        expect(result).toEqual([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('updateUser', () => {
      it('deve atualizar usuário com dados parciais', async () => {
        const updateData = { name: 'Updated Name' };
        const updatedUser = {
          id: 1,
          username: 'admin',
          name: 'Updated Name',
          role: 'administrator',
          password: 'hashed',
          clientAccess: null,
        };
        
        vi.mocked(userService.update).mockResolvedValue(updatedUser as any);
        
        const result = await storageFacade.updateUser(1, updateData);
        
        expect(result).toEqual(updatedUser);
        expect(userService.update).toHaveBeenCalledWith(1, updateData);
      });

      it('deve retornar undefined quando usuário não existe', async () => {
        vi.mocked(userService.update).mockResolvedValue(undefined);
        
        const result = await storageFacade.updateUser(999, { name: 'Test' });
        
        expect(result).toBeUndefined();
      });

      it('deve permitir atualizar apenas username', async () => {
        const updateData = { username: 'newusername' };
        const updatedUser = {
          id: 1,
          username: 'newusername',
          name: 'User',
          role: 'technician',
          password: 'hashed',
          clientAccess: null,
        };
        
        vi.mocked(userService.update).mockResolvedValue(updatedUser as any);
        
        const result = await storageFacade.updateUser(1, updateData);
        
        expect(result?.username).toBe('newusername');
      });

      it('deve lidar com update vazio', async () => {
        vi.mocked(userService.update).mockResolvedValue(undefined);
        
        const result = await storageFacade.updateUser(1, {});
        
        expect(userService.update).toHaveBeenCalledWith(1, {});
      });
    });

    describe('deleteUser', () => {
      it('deve deletar usuário com sucesso', async () => {
        vi.mocked(userService.delete).mockResolvedValue(true);
        
        const result = await storageFacade.deleteUser(1);
        
        expect(result).toBe(true);
        expect(userService.delete).toHaveBeenCalledWith(1);
      });

      it('deve retornar false quando usuário não existe', async () => {
        vi.mocked(userService.delete).mockResolvedValue(false);
        
        const result = await storageFacade.deleteUser(999);
        
        expect(result).toBe(false);
      });

      it('deve lidar com ID inválido', async () => {
        vi.mocked(userService.delete).mockResolvedValue(false);
        
        const result = await storageFacade.deleteUser(-1);
        
        expect(result).toBe(false);
      });
    });

    describe('changePassword', () => {
      it('deve alterar senha com sucesso', async () => {
        vi.mocked(userService.changePassword).mockResolvedValue(true);
        
        const result = await storageFacade.changePassword(1, 'oldpass', 'newpass');
        
        expect(result).toBe(true);
        expect(userService.changePassword).toHaveBeenCalledWith(1, 'oldpass', 'newpass');
      });

      it('deve falhar com senha atual incorreta', async () => {
        vi.mocked(userService.changePassword).mockResolvedValue(false);
        
        const result = await storageFacade.changePassword(1, 'wrongpass', 'newpass');
        
        expect(result).toBe(false);
      });
    });
  });

  describe('Client Operations', () => {
    describe('getAllClients', () => {
      it('deve retornar lista de todos os clientes', async () => {
        const mockClients = [
          { id: 1, name: 'Client 1', email: 'client1@test.com', phone: '123' },
          { id: 2, name: 'Client 2', email: 'client2@test.com', phone: '456' },
        ];
        
        vi.mocked(clientService.getAll).mockResolvedValue(mockClients as any);
        
        const result = await storageFacade.getAllClients();
        
        expect(result).toEqual(mockClients);
        expect(result).toHaveLength(2);
      });

      it('deve retornar array vazio quando não há clientes', async () => {
        vi.mocked(clientService.getAll).mockResolvedValue([]);
        
        const result = await storageFacade.getAllClients();
        
        expect(result).toEqual([]);
      });
    });

    describe('getClient', () => {
      it('deve retornar cliente por ID', async () => {
        const mockClient = {
          id: 1,
          name: 'Test Client',
          email: 'test@test.com',
          phone: '123456789',
        };
        
        vi.mocked(clientService.getById).mockResolvedValue(mockClient as any);
        
        const result = await storageFacade.getClient(1);
        
        expect(result).toEqual(mockClient);
      });

      it('deve retornar undefined quando cliente não existe', async () => {
        vi.mocked(clientService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getClient(999);
        
        expect(result).toBeUndefined();
      });
    });

    describe('createClient', () => {
      it('deve criar cliente com dados completos', async () => {
        const newClient = {
          name: 'New Client',
          email: 'newclient@test.com',
          phone: '123456789',
          address: 'Test Address',
          nif: '123456789',
          notes: 'Test notes',
        };
        
        const createdClient = { id: 1, ...newClient };
        vi.mocked(clientService.create).mockResolvedValue(createdClient as any);
        
        const result = await storageFacade.createClient(newClient);
        
        expect(result).toEqual(createdClient);
      });

      it('deve criar cliente com dados mínimos', async () => {
        const minimalClient = {
          name: 'Minimal Client',
          email: 'minimal@test.com',
          phone: '123',
        };
        
        const createdClient = { id: 1, ...minimalClient };
        vi.mocked(clientService.create).mockResolvedValue(createdClient as any);
        
        const result = await storageFacade.createClient(minimalClient as any);
        
        expect(result.name).toBe('Minimal Client');
      });
    });

    describe('updateClient', () => {
      it('deve atualizar cliente com sucesso', async () => {
        const updateData = { name: 'Updated Client' };
        const updatedClient = {
          id: 1,
          name: 'Updated Client',
          email: 'test@test.com',
          phone: '123',
        };
        
        vi.mocked(clientService.update).mockResolvedValue(updatedClient as any);
        
        const result = await storageFacade.updateClient(1, updateData);
        
        expect(result).toEqual(updatedClient);
      });

      it('deve retornar undefined quando cliente não existe', async () => {
        vi.mocked(clientService.update).mockResolvedValue(undefined);
        
        const result = await storageFacade.updateClient(999, { name: 'Test' });
        
        expect(result).toBeUndefined();
      });
    });

    describe('deleteClient', () => {
      it('deve deletar cliente com sucesso', async () => {
        vi.mocked(clientService.delete).mockResolvedValue(true);
        
        const result = await storageFacade.deleteClient(1);
        
        expect(result).toBe(true);
      });

      it('deve retornar false quando cliente não existe', async () => {
        vi.mocked(clientService.delete).mockResolvedValue(false);
        
        const result = await storageFacade.deleteClient(999);
        
        expect(result).toBe(false);
      });
    });
  });

  describe('Service Order Operations', () => {
    describe('getAllServiceOrders', () => {
      it('deve retornar lista de ordens com cliente e técnico', async () => {
        const mockOrders = [
          {
            id: 1,
            clientId: 1,
            technicianId: 2,
            description: 'Test order',
            status: 'pending',
            client: { id: 1, name: 'Client 1' },
            technician: { id: 2, name: 'Tech User' },
          },
        ];
        
        vi.mocked(serviceOrderService.getAll).mockResolvedValue(mockOrders as any);
        
        const result = await storageFacade.getAllServiceOrders();
        
        expect(result).toHaveLength(1);
        expect(result[0].client).toBeDefined();
        expect(result[0].technician).toBeDefined();
      });

      it('deve filtrar ordens sem cliente ou técnico', async () => {
        const mockOrders = [
          {
            id: 1,
            client: { id: 1, name: 'Client 1' },
            technician: { id: 2, name: 'Tech' },
          },
          {
            id: 2,
            client: null,
            technician: { id: 2, name: 'Tech' },
          },
          {
            id: 3,
            client: { id: 1, name: 'Client 1' },
            technician: null,
          },
        ];
        
        vi.mocked(serviceOrderService.getAll).mockResolvedValue(mockOrders as any);
        
        const result = await storageFacade.getAllServiceOrders();
        
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe(1);
      });

      it('deve retornar array vazio quando não há ordens', async () => {
        vi.mocked(serviceOrderService.getAll).mockResolvedValue([]);
        
        const result = await storageFacade.getAllServiceOrders();
        
        expect(result).toEqual([]);
      });
    });

    describe('getServiceOrder', () => {
      it('deve retornar ordem específica com cliente e técnico', async () => {
        const mockOrder = {
          id: 1,
          clientId: 1,
          technicianId: 2,
          description: 'Test order',
          status: 'pending',
          client: { id: 1, name: 'Client 1' },
          technician: { id: 2, name: 'Tech User' },
        };
        
        vi.mocked(serviceOrderService.getById).mockResolvedValue(mockOrder as any);
        
        const result = await storageFacade.getServiceOrder(1);
        
        expect(result).toBeDefined();
        expect(result?.client).toBeDefined();
        expect(result?.technician).toBeDefined();
      });

      it('deve retornar undefined quando ordem não existe', async () => {
        vi.mocked(serviceOrderService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getServiceOrder(999);
        
        expect(result).toBeUndefined();
      });

      it('deve retornar undefined quando ordem não tem cliente', async () => {
        const mockOrder = {
          id: 1,
          client: null,
          technician: { id: 2, name: 'Tech' },
        };
        
        vi.mocked(serviceOrderService.getById).mockResolvedValue(mockOrder as any);
        
        const result = await storageFacade.getServiceOrder(1);
        
        expect(result).toBeUndefined();
      });
    });

    describe('createServiceOrder', () => {
      it('deve criar ordem de serviço com dados válidos', async () => {
        const newOrder = {
          clientId: 1,
          technicianId: 2,
          description: 'Test order',
          status: 'pending' as const,
        };
        
        const createdOrder = { id: 1, ...newOrder };
        vi.mocked(serviceOrderService.create).mockResolvedValue(createdOrder as any);
        
        const result = await storageFacade.createServiceOrder(newOrder);
        
        expect(result).toEqual(createdOrder);
      });
    });

    describe('updateServiceOrder', () => {
      it('deve atualizar ordem com sucesso', async () => {
        const updateData = { status: 'completed' as const };
        const updatedOrder = {
          id: 1,
          clientId: 1,
          technicianId: 2,
          status: 'completed',
        };
        
        vi.mocked(serviceOrderService.update).mockResolvedValue(updatedOrder as any);
        
        const result = await storageFacade.updateServiceOrder(1, updateData);
        
        expect(result?.status).toBe('completed');
      });

      it('deve retornar undefined quando ordem não existe', async () => {
        vi.mocked(serviceOrderService.update).mockResolvedValue(undefined);
        
        const result = await storageFacade.updateServiceOrder(999, {});
        
        expect(result).toBeUndefined();
      });
    });

    describe('deleteServiceOrder', () => {
      it('deve deletar ordem com sucesso', async () => {
        vi.mocked(serviceOrderService.delete).mockResolvedValue(true);
        
        const result = await storageFacade.deleteServiceOrder(1);
        
        expect(result).toBe(true);
      });

      it('deve retornar false quando ordem não existe', async () => {
        vi.mocked(serviceOrderService.delete).mockResolvedValue(false);
        
        const result = await storageFacade.deleteServiceOrder(999);
        
        expect(result).toBe(false);
      });
    });

    describe('getClientStats', () => {
      it('deve retornar estatísticas do cliente', async () => {
        const mockStats = {
          totalOrders: 10,
          completedOrders: 7,
          pendingOrders: 3,
          totalRevenue: 5000,
        };
        
        vi.mocked(serviceOrderService.getClientStats).mockResolvedValue(mockStats);
        
        const result = await storageFacade.getClientStats(1, 'administrator');
        
        expect(result).toEqual(mockStats);
      });

      it('deve retornar zeros quando cliente não tem ordens', async () => {
        const emptyStats = {
          totalOrders: 0,
          completedOrders: 0,
          pendingOrders: 0,
          totalRevenue: 0,
        };
        
        vi.mocked(serviceOrderService.getClientStats).mockResolvedValue(emptyStats);
        
        const result = await storageFacade.getClientStats(999, 'administrator');
        
        expect(result.totalOrders).toBe(0);
        expect(result.totalRevenue).toBe(0);
      });
    });
  });

  describe('Budget Operations', () => {
    describe('getAllBudgets', () => {
      it('deve retornar lista de orçamentos com cliente', async () => {
        const mockBudgets = [
          {
            id: 1,
            clientId: 1,
            totalValue: 1000,
            client: { id: 1, name: 'Client 1' },
          },
        ];
        
        vi.mocked(budgetService.getAll).mockResolvedValue(mockBudgets as any);
        
        const result = await storageFacade.getAllBudgets();
        
        expect(result).toHaveLength(1);
        expect(result[0].client).toBeDefined();
      });

      it('deve retornar array vazio quando não há orçamentos', async () => {
        vi.mocked(budgetService.getAll).mockResolvedValue([]);
        
        const result = await storageFacade.getAllBudgets();
        
        expect(result).toEqual([]);
      });
    });

    describe('getBudget', () => {
      it('deve retornar orçamento por ID', async () => {
        const mockBudget = {
          id: 1,
          clientId: 1,
          totalValue: 1000,
          client: { id: 1, name: 'Client 1' },
        };
        
        vi.mocked(budgetService.getById).mockResolvedValue(mockBudget as any);
        
        const result = await storageFacade.getBudget(1);
        
        expect(result).toBeDefined();
        expect(result?.client).toBeDefined();
      });

      it('deve retornar undefined quando orçamento não existe', async () => {
        vi.mocked(budgetService.getById).mockResolvedValue(undefined);
        
        const result = await storageFacade.getBudget(999);
        
        expect(result).toBeUndefined();
      });
    });

    describe('createBudget', () => {
      it('deve criar orçamento com sucesso', async () => {
        const newBudget = {
          clientId: 1,
          totalValue: 1500,
          status: 'pending' as const,
        };
        
        const createdBudget = { id: 1, ...newBudget };
        vi.mocked(budgetService.create).mockResolvedValue(createdBudget as any);
        
        const result = await storageFacade.createBudget(newBudget);
        
        expect(result).toEqual(createdBudget);
      });
    });

    describe('updateBudget', () => {
      it('deve atualizar orçamento com sucesso', async () => {
        const updateData = { totalValue: 2000 };
        const updatedBudget = {
          id: 1,
          clientId: 1,
          totalValue: 2000,
        };
        
        vi.mocked(budgetService.update).mockResolvedValue(updatedBudget as any);
        
        const result = await storageFacade.updateBudget(1, updateData);
        
        expect(result?.totalValue).toBe(2000);
      });

      it('deve retornar undefined quando orçamento não existe', async () => {
        vi.mocked(budgetService.update).mockResolvedValue(undefined);
        
        const result = await storageFacade.updateBudget(999, {});
        
        expect(result).toBeUndefined();
      });
    });

    describe('deleteBudget', () => {
      it('deve deletar orçamento com sucesso', async () => {
        vi.mocked(budgetService.delete).mockResolvedValue(true);
        
        const result = await storageFacade.deleteBudget(1);
        
        expect(result).toBe(true);
      });

      it('deve retornar false quando orçamento não existe', async () => {
        vi.mocked(budgetService.delete).mockResolvedValue(false);
        
        const result = await storageFacade.deleteBudget(999);
        
        expect(result).toBe(false);
      });
    });
  });

  describe('Edge Cases - Error Handling', () => {
    it('deve lidar com erro de serviço em getAllUsers', async () => {
      vi.mocked(userService.getAll).mockRejectedValue(new Error('Database error'));
      
      await expect(storageFacade.getAllUsers()).rejects.toThrow('Database error');
    });

    it('deve lidar com erro de serviço em createClient', async () => {
      vi.mocked(clientService.create).mockRejectedValue(new Error('Constraint violation'));
      
      await expect(
        storageFacade.createClient({ name: 'Test', email: 'test@test.com', phone: '123' } as any)
      ).rejects.toThrow('Constraint violation');
    });

    it('deve lidar com erro de serviço em updateServiceOrder', async () => {
      vi.mocked(serviceOrderService.update).mockRejectedValue(new Error('Update failed'));
      
      await expect(
        storageFacade.updateServiceOrder(1, { status: 'completed' })
      ).rejects.toThrow('Update failed');
    });

    it('deve lidar com erro de serviço em deleteUser', async () => {
      vi.mocked(userService.delete).mockRejectedValue(new Error('Foreign key constraint'));
      
      await expect(storageFacade.deleteUser(1)).rejects.toThrow('Foreign key constraint');
    });
  });

  describe('Pagination Support', () => {
    it('deve retornar clientes paginados', async () => {
      const mockPaginated = {
        data: [
          { id: 1, name: 'Client 1' },
          { id: 2, name: 'Client 2' },
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
        },
      };
      
      vi.mocked(clientService.getAllPaginated).mockResolvedValue(mockPaginated as any);
      
      const result = await storageFacade.getAllClientsPaginated({ page: 1, limit: 10 });
      
      expect(result.data).toHaveLength(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.total).toBe(2);
    });

    it('deve retornar ordens de serviço paginadas', async () => {
      const mockPaginated = {
        data: [
          {
            id: 1,
            client: { id: 1, name: 'Client 1' },
            technician: { id: 2, name: 'Tech' },
          },
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };
      
      vi.mocked(serviceOrderService.getAllPaginated).mockResolvedValue(mockPaginated as any);
      
      const result = await storageFacade.getAllServiceOrdersPaginated({ page: 1, limit: 10 });
      
      expect(result.data).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });
  });
});
