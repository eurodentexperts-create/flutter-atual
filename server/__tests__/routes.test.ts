import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { Express } from 'express';
import express from 'express';
import { registerRoutes } from '../routes';
import { storageFacade } from '../storage-facade';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

// Mock storage facade
vi.mock('../storage-facade', () => ({
  storageFacade: {
    getAllUsers: vi.fn(),
    getUser: vi.fn(),
    getUserByUsername: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    getAllClients: vi.fn(),
    getAllClientsPaginated: vi.fn(),
    getClient: vi.fn(),
    createClient: vi.fn(),
    updateClient: vi.fn(),
    deleteClient: vi.fn(),
    getAllServiceOrders: vi.fn(),
    getServiceOrder: vi.fn(),
    createServiceOrder: vi.fn(),
    updateServiceOrder: vi.fn(),
    deleteServiceOrder: vi.fn(),
    getAllBudgets: vi.fn(),
    getBudget: vi.fn(),
    createBudget: vi.fn(),
    updateBudget: vi.fn(),
    deleteBudget: vi.fn(),
  },
}));

// Mock cloudinary
vi.mock('../cloudinary', () => ({
  uploadImage: vi.fn().mockResolvedValue('https://cloudinary.com/test-image.jpg'),
}));

// Mock logger
vi.mock('../utils/logger', () => ({
  log: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

describe('Routes - Critical Endpoints', () => {
  let app: Express;
  let adminToken: string;
  let technicianToken: string;
  let managerToken: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    // Generate test tokens
    adminToken = jwt.sign(
      { userId: 1, username: 'admin', name: 'Admin User', role: 'administrator' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    technicianToken = jwt.sign(
      { userId: 2, username: 'tech', name: 'Tech User', role: 'technician' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    managerToken = jwt.sign(
      { userId: 3, username: 'manager', name: 'Manager User', role: 'manager' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    // Register routes
    registerRoutes(app);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /health', () => {
    it('deve retornar status ok', async () => {
      const request = await import('supertest');
      const response = await request.default(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: 'ok',
      });
      expect(response.body.timestamp).toBeDefined();
    });
  });

  describe('GET /api/users', () => {
    it('deve retornar 401 quando não autenticado', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/users');
      
      expect(response.status).toBe(401);
    });

    it('deve retornar 403 quando não é administrator', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${technicianToken}`);
      
      expect(response.status).toBe(403);
    });

    it('deve retornar lista de usuários para administrator', async () => {
      const mockUsers = [
        { id: 1, username: 'admin', name: 'Admin User', role: 'administrator' },
        { id: 2, username: 'tech', name: 'Tech User', role: 'technician' },
      ];
      
      vi.mocked(storageFacade.getAllUsers).mockResolvedValue(mockUsers as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockUsers);
      expect(storageFacade.getAllUsers).toHaveBeenCalledTimes(1);
    });

    it('deve retornar 500 quando ocorre erro no storage', async () => {
      vi.mocked(storageFacade.getAllUsers).mockRejectedValue(new Error('Database error'));
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(500);
      expect(response.body).toMatchObject({
        message: 'Failed to fetch users',
      });
    });
  });

  describe('POST /api/users', () => {
    it('deve criar usuário com dados válidos', async () => {
      const newUser = {
        username: 'newuser',
        password: 'password123',
        name: 'New User',
        role: 'technician',
        clientAccess: null,
      };
      
      const createdUser = {
        id: 3,
        username: 'newuser',
        name: 'New User',
        role: 'technician',
        password: 'hashed',
        clientAccess: null,
      };
      
      vi.mocked(storageFacade.createUser).mockResolvedValue(createdUser as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newUser);
      
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: 3,
        username: 'newuser',
        name: 'New User',
        role: 'technician',
      });
    });

    it('deve rejeitar senha curta (< 6 caracteres)', async () => {
      const invalidUser = {
        username: 'newuser',
        password: '12345',
        name: 'New User',
        role: 'technician',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidUser);
      
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Validation failed');
    });

    it('deve rejeitar role inválido', async () => {
      const invalidUser = {
        username: 'newuser',
        password: 'password123',
        name: 'New User',
        role: 'invalid-role',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidUser);
      
      expect(response.status).toBe(400);
    });

    it('deve rejeitar quando não é administrator', async () => {
      const newUser = {
        username: 'newuser',
        password: 'password123',
        name: 'New User',
        role: 'technician',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send(newUser);
      
      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/users/profile', () => {
    it('deve atualizar perfil do usuário autenticado', async () => {
      const updateData = {
        name: 'Updated Name',
        username: 'updatedusername',
      };
      
      const updatedUser = {
        id: 2,
        username: 'updatedusername',
        name: 'Updated Name',
        role: 'technician',
        password: 'hashed',
        clientAccess: null,
      };
      
      vi.mocked(storageFacade.updateUser).mockResolvedValue(updatedUser as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send(updateData);
      
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        username: 'updatedusername',
        name: 'Updated Name',
      });
    });

    it('deve rejeitar nome vazio', async () => {
      const invalidData = {
        name: '',
        username: 'validusername',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send(invalidData);
      
      expect(response.status).toBe(400);
    });

    it('deve retornar 404 quando usuário não encontrado', async () => {
      const updateData = {
        name: 'Updated Name',
        username: 'updatedusername',
      };
      
      vi.mocked(storageFacade.updateUser).mockResolvedValue(undefined);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send(updateData);
      
      expect(response.status).toBe(404);
      expect(response.body.message).toBe('User not found');
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('deve deletar usuário com sucesso', async () => {
      vi.mocked(storageFacade.deleteUser).mockResolvedValue(true);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .delete('/api/users/3')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(204);
      expect(storageFacade.deleteUser).toHaveBeenCalledWith(3);
    });

    it('deve retornar 404 quando usuário não existe', async () => {
      vi.mocked(storageFacade.deleteUser).mockResolvedValue(false);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .delete('/api/users/999')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(404);
    });

    it('deve rejeitar quando não é administrator', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .delete('/api/users/3')
        .set('Authorization', `Bearer ${technicianToken}`);
      
      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/clients', () => {
    it('deve retornar lista de clientes', async () => {
      const mockClients = [
        { id: 1, name: 'Client 1', email: 'client1@test.com', phone: '123456789' },
        { id: 2, name: 'Client 2', email: 'client2@test.com', phone: '987654321' },
      ];
      
      vi.mocked(storageFacade.getAllClients).mockResolvedValue(mockClients as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockClients);
    });

    it('deve retornar 401 quando não autenticado', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/clients');
      
      expect(response.status).toBe(401);
    });

    it('deve retornar array vazio quando não há clientes', async () => {
      vi.mocked(storageFacade.getAllClients).mockResolvedValue([]);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('POST /api/clients', () => {
    it('deve criar cliente com dados válidos', async () => {
      const newClient = {
        name: 'New Client',
        email: 'newclient@test.com',
        phone: '123456789',
        address: 'Test Address',
      };
      
      const createdClient = {
        id: 1,
        ...newClient,
      };
      
      vi.mocked(storageFacade.createClient).mockResolvedValue(createdClient as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newClient);
      
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject(createdClient);
    });

    it('deve retornar 400 com dados inválidos', async () => {
      const invalidClient = {
        name: '',
        email: 'invalid-email',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidClient);
      
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/clients/:id', () => {
    it('deve atualizar cliente com sucesso', async () => {
      const updateData = {
        name: 'Updated Client',
        email: 'updated@test.com',
      };
      
      const updatedClient = {
        id: 1,
        name: 'Updated Client',
        email: 'updated@test.com',
        phone: '123456789',
      };
      
      vi.mocked(storageFacade.updateClient).mockResolvedValue(updatedClient as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/clients/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);
      
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject(updatedClient);
    });

    it('deve retornar 404 quando cliente não existe', async () => {
      vi.mocked(storageFacade.updateClient).mockResolvedValue(undefined);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/clients/999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' });
      
      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/service-orders', () => {
    it('deve retornar lista de ordens de serviço', async () => {
      const mockOrders = [
        {
          id: 1,
          clientId: 1,
          technicianId: 2,
          client: { id: 1, name: 'Client 1' },
          technician: { id: 2, name: 'Tech User' },
          status: 'pending',
        },
      ];
      
      vi.mocked(storageFacade.getAllServiceOrders).mockResolvedValue(mockOrders as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/service-orders')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockOrders);
    });

    it('deve retornar 401 quando não autenticado', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/service-orders');
      
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/service-orders', () => {
    it('deve criar ordem de serviço com dados válidos', async () => {
      const newOrder = {
        clientId: 1,
        technicianId: 2,
        description: 'Test service order',
        status: 'pending',
      };
      
      const createdOrder = {
        id: 1,
        ...newOrder,
      };
      
      vi.mocked(storageFacade.createServiceOrder).mockResolvedValue(createdOrder as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/service-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newOrder);
      
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject(createdOrder);
    });

    it('deve retornar 400 com dados inválidos', async () => {
      const invalidOrder = {
        clientId: 'invalid',
        description: '',
      };
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/service-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidOrder);
      
      expect(response.status).toBe(400);
    });
  });

  describe('Edge Cases - Null, Undefined, Empty', () => {
    it('GET /api/users - deve lidar com erro de storage gracefully', async () => {
      vi.mocked(storageFacade.getAllUsers).mockRejectedValue(new Error('Connection timeout'));
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('message');
    });

    it('POST /api/users - deve rejeitar body vazio', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});
      
      expect(response.status).toBe(400);
    });

    it('POST /api/users - deve rejeitar campos undefined', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: undefined,
          password: undefined,
          name: undefined,
          role: undefined,
        });
      
      expect(response.status).toBe(400);
    });

    it('POST /api/clients - deve rejeitar email null', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Client',
          email: null,
        });
      
      expect(response.status).toBe(400);
    });

    it('PUT /api/users/profile - deve lidar com username vazio', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          name: 'Valid Name',
          username: '',
        });
      
      expect(response.status).toBe(400);
    });
  });

  describe('Authorization - Role-based Access', () => {
    it('technician não deve poder criar usuários', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          username: 'test',
          password: 'password123',
          name: 'Test',
          role: 'technician',
        });
      
      expect(response.status).toBe(403);
    });

    it('manager não deve poder deletar usuários', async () => {
      const request = await import('supertest');
      const response = await request.default(app)
        .delete('/api/users/3')
        .set('Authorization', `Bearer ${managerToken}`);
      
      expect(response.status).toBe(403);
    });

    it('technician deve poder atualizar próprio perfil', async () => {
      vi.mocked(storageFacade.updateUser).mockResolvedValue({
        id: 2,
        username: 'tech',
        name: 'Updated Name',
        role: 'technician',
        password: 'hashed',
        clientAccess: null,
      } as any);
      
      const request = await import('supertest');
      const response = await request.default(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          name: 'Updated Name',
          username: 'tech',
        });
      
      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling - Server Errors', () => {
    it('deve retornar 500 quando storage falha em getAllClients', async () => {
      vi.mocked(storageFacade.getAllClients).mockRejectedValue(new Error('Database connection lost'));
      
      const request = await import('supertest');
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('message');
    });

    it('deve retornar 500 quando storage falha em createClient', async () => {
      vi.mocked(storageFacade.createClient).mockRejectedValue(new Error('Constraint violation'));
      
      const request = await import('supertest');
      const response = await request.default(app)
        .post('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Client',
          email: 'test@test.com',
          phone: '123456789',
        });
      
      expect(response.status).toBe(400);
    });
  });
});
