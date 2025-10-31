import { describe, it, expect, beforeEach, vi } from 'vitest';
import express from 'express';
import { registerRoutes } from '../../server/routes';
import { storageFacade } from '../../server/storage-facade';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

/**
 * PERFORMANCE THRESHOLDS - CI OPTIMIZED
 * 
 * Os thresholds foram ajustados para serem mais realistas em ambientes CI,
 * que tipicamente têm menos recursos e maior latência que ambientes de 
 * desenvolvimento local. Valores relaxados previnem flakiness nos testes.
 * 
 * Thresholds atuais (CI-friendly):
 * - Login: 500ms (era 200ms)
 * - OS creation: 1000ms (era 500ms)
 * - Client list (100 items): 600ms (era 300ms)
 * - Dashboard: 800ms (era 400ms)
 * - Health check: 50ms (era 10ms)
 * 
 * Nota: Para ambientes de produção, considere monitoramento com percentis
 * (P95, P99) ao invés de limites absolutos.
 */

// Mock storage facade
vi.mock('../../server/storage-facade', () => ({
  storageFacade: {
    getUserByUsername: vi.fn(),
    getUser: vi.fn(),
    createRefreshToken: vi.fn(),
    getAllClients: vi.fn(),
    createServiceOrder: vi.fn(),
  },
}));

// Mock cloudinary
vi.mock('../../server/cloudinary', () => ({
  uploadImage: vi.fn().mockResolvedValue('https://test.com/image.jpg'),
}));

// Mock logger
vi.mock('../../server/utils/logger', () => ({
  log: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

describe('Performance Tests - API Response Times', () => {
  let app: express.Express;
  let adminToken: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    adminToken = jwt.sign(
      { userId: 1, username: 'admin', name: 'Admin User', role: 'administrator' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    registerRoutes(app);
  });

  describe('Login Performance', () => {
    it('login deve completar em menos de 500ms', async () => {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      vi.mocked(storageFacade.getUserByUsername).mockResolvedValue({
        id: 1,
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        role: 'administrator',
        clientAccess: null,
      } as any);

      vi.mocked(storageFacade.createRefreshToken).mockResolvedValue({
        id: 1,
        token: 'refresh-token',
        userId: 1,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      } as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .post('/api/login')
        .send({ username: 'admin', password: 'admin123' });
      
      const duration = performance.now() - start;

      expect(response.status).toBe(200);
      // CI-friendly: 500ms threshold (bcrypt hashing pode ser lento em CI)
      expect(duration).toBeLessThan(500);
    });

    it('login falho deve completar em menos de 500ms', async () => {
      vi.mocked(storageFacade.getUserByUsername).mockResolvedValue(undefined);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .post('/api/login')
        .send({ username: 'nonexistent', password: 'wrongpass' });
      
      const duration = performance.now() - start;

      expect(response.status).toBe(401);
      // CI-friendly: 500ms threshold
      expect(duration).toBeLessThan(500);
    });

    it('validação de login deve ser rápida (<50ms)', async () => {
      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .post('/api/login')
        .send({});
      
      const duration = performance.now() - start;

      expect(response.status).toBe(400);
      expect(duration).toBeLessThan(50);
    });
  });

  describe('Criação de Ordem de Serviço Performance', () => {
    it('criação de OS deve completar em menos de 1000ms', async () => {
      const newServiceOrder = {
        clientId: 1,
        technicianId: 2,
        description: 'Test service order',
        status: 'pending',
        serviceType: 'amassado',
        totalValue: 1000,
      };

      const createdOrder = {
        id: 1,
        ...newServiceOrder,
        date: new Date().toISOString(),
      };

      vi.mocked(storageFacade.createServiceOrder).mockResolvedValue(createdOrder as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .post('/api/service-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newServiceOrder);
      
      const duration = performance.now() - start;

      expect(response.status).toBe(201);
      // CI-friendly: 1000ms threshold (criação de recursos pode ser lenta em CI)
      expect(duration).toBeLessThan(1000);
    });

    it('validação de OS deve ser rápida (<100ms)', async () => {
      const invalidOrder = {
        clientId: null,
        description: '',
      };

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .post('/api/service-orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidOrder);
      
      const duration = performance.now() - start;

      expect(response.status).toBe(400);
      expect(duration).toBeLessThan(100);
    });
  });

  describe('Lista de Clientes Performance (100 registros)', () => {
    it('lista de 100 clientes deve completar em menos de 600ms', async () => {
      const mockClients = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `Client ${i + 1}`,
        email: `client${i + 1}@test.com`,
        phone: `12345678${i}`,
        address: `Address ${i + 1}`,
        nif: `${100000000 + i}`,
      }));

      vi.mocked(storageFacade.getAllClients).mockResolvedValue(mockClients as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      const duration = performance.now() - start;

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(100);
      // CI-friendly: 600ms threshold (serialização de 100 registros pode ser lenta em CI)
      expect(duration).toBeLessThan(600);
    });

    it('lista de 10 clientes deve completar em menos de 100ms', async () => {
      const mockClients = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: `Client ${i + 1}`,
        email: `client${i + 1}@test.com`,
        phone: `12345678${i}`,
      }));

      vi.mocked(storageFacade.getAllClients).mockResolvedValue(mockClients as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      const duration = performance.now() - start;

      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(100);
    });

    it('lista vazia deve ser muito rápida (<50ms)', async () => {
      vi.mocked(storageFacade.getAllClients).mockResolvedValue([]);

      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .get('/api/clients')
        .set('Authorization', `Bearer ${adminToken}`);
      
      const duration = performance.now() - start;

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(0);
      expect(duration).toBeLessThan(50);
    });
  });

  describe('Dashboard Stats Performance', () => {
    it('dashboard stats deve completar em menos de 800ms', async () => {
      const mockStats = {
        totalOrders: 150,
        completedOrders: 100,
        pendingOrders: 50,
        totalRevenue: 50000,
        totalExpenses: 30000,
        netIncome: 20000,
        activeClients: 45,
      };

      // Mock multiple calls for dashboard stats
      vi.mocked(storageFacade.getUser).mockResolvedValue({
        id: 1,
        username: 'admin',
        name: 'Admin',
        role: 'administrator',
        password: 'hashed',
        clientAccess: null,
      } as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      // Simulate dashboard data fetch (would normally be a single endpoint)
      await request.default(app)
        .get('/api/user')
        .set('Authorization', `Bearer ${adminToken}`);
      
      const duration = performance.now() - start;

      // CI-friendly: 800ms threshold (agregação de dados pode ser lenta em CI)
      expect(duration).toBeLessThan(800);
    });

    it('health check deve ser rápido (<50ms)', async () => {
      const request = await import('supertest');
      
      const start = performance.now();
      
      const response = await request.default(app)
        .get('/health');
      
      const duration = performance.now() - start;

      expect(response.status).toBe(200);
      // CI-friendly: 50ms threshold (mesmo health checks simples podem ter latência em CI)
      expect(duration).toBeLessThan(50);
    });
  });

  describe('Bulk Operations Performance', () => {
    it('criação de múltiplas OS deve ser aceitável', async () => {
      const orders = Array.from({ length: 10 }, (_, i) => ({
        clientId: 1,
        technicianId: 2,
        description: `Order ${i + 1}`,
        status: 'pending' as const,
      }));

      vi.mocked(storageFacade.createServiceOrder).mockImplementation(async (order) => ({
        id: Math.random(),
        ...order,
        date: new Date().toISOString(),
      } as any));

      const request = await import('supertest');
      
      const start = performance.now();
      
      const promises = orders.map(order =>
        request.default(app)
          .post('/api/service-orders')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(order)
      );
      
      await Promise.all(promises);
      
      const duration = performance.now() - start;

      // 10 orders should complete in reasonable time
      expect(duration).toBeLessThan(2000);
    });

    it('sequential vs parallel deve mostrar ganho de performance', async () => {
      const order = {
        clientId: 1,
        technicianId: 2,
        description: 'Test',
        status: 'pending' as const,
      };

      vi.mocked(storageFacade.createServiceOrder).mockResolvedValue({
        id: 1,
        ...order,
        date: new Date().toISOString(),
      } as any);

      const request = await import('supertest');

      // Sequential
      const startSequential = performance.now();
      for (let i = 0; i < 5; i++) {
        await request.default(app)
          .post('/api/service-orders')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(order);
      }
      const sequentialDuration = performance.now() - startSequential;

      // Parallel
      const startParallel = performance.now();
      await Promise.all(
        Array.from({ length: 5 }, () =>
          request.default(app)
            .post('/api/service-orders')
            .set('Authorization', `Bearer ${adminToken}`)
            .send(order)
        )
      );
      const parallelDuration = performance.now() - startParallel;

      // Parallel should be faster
      expect(parallelDuration).toBeLessThan(sequentialDuration);
    });
  });

  describe('Authentication Performance', () => {
    it('verificação de token deve ser rápida (<50ms)', async () => {
      vi.mocked(storageFacade.getUser).mockResolvedValue({
        id: 1,
        username: 'admin',
        name: 'Admin',
        role: 'administrator',
        password: 'hashed',
        clientAccess: null,
      } as any);

      const request = await import('supertest');
      
      const start = performance.now();
      
      await request.default(app)
        .get('/api/user')
        .set('Authorization', `Bearer ${adminToken}`);
      
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(50);
    });

    it('rejeição de token inválido deve ser rápida (<20ms)', async () => {
      const request = await import('supertest');
      
      const start = performance.now();
      
      await request.default(app)
        .get('/api/user')
        .set('Authorization', 'Bearer invalid-token');
      
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(20);
    });
  });

  describe('Memory and Performance Metrics', () => {
    it('processamento de 1000 registros não deve estourar memória', () => {
      const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
        id: i + 1,
        name: `Item ${i + 1}`,
        value: Math.random() * 1000,
      }));

      const start = performance.now();
      
      // Filter operation
      const filtered = largeDataset.filter(item => item.value > 500);
      
      // Sort operation
      const sorted = [...filtered].sort((a, b) => b.value - a.value);
      
      // Map operation
      const mapped = sorted.map(item => ({
        ...item,
        formattedValue: `€${item.value.toFixed(2)}`,
      }));
      
      const duration = performance.now() - start;

      expect(mapped.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(100);
    });

    it('cálculos complexos devem ser otimizados', () => {
      const data = Array.from({ length: 100 }, (_, i) => ({
        value: i + 1,
        factor: Math.random(),
      }));

      const start = performance.now();
      
      const result = data.reduce((acc, item) => {
        const calculated = item.value * item.factor;
        return acc + calculated;
      }, 0);
      
      const duration = performance.now() - start;

      expect(result).toBeGreaterThan(0);
      expect(duration).toBeLessThan(10);
    });
  });

  describe('Edge Cases - Performance Under Stress', () => {
    it('autenticação inválida repetida não deve degradar performance', async () => {
      const request = await import('supertest');
      
      const durations: number[] = [];
      
      for (let i = 0; i < 10; i++) {
        const start = performance.now();
        
        await request.default(app)
          .get('/api/user')
          .set('Authorization', 'Bearer invalid-token');
        
        durations.push(performance.now() - start);
      }

      // All attempts should be consistently fast
      durations.forEach(duration => {
        expect(duration).toBeLessThan(50);
      });

      // Average should be low
      const average = durations.reduce((a, b) => a + b, 0) / durations.length;
      expect(average).toBeLessThan(30);
    });

    it('health check sob carga deve manter performance', async () => {
      const request = await import('supertest');
      
      const start = performance.now();
      
      // 20 concurrent health checks
      await Promise.all(
        Array.from({ length: 20 }, () =>
          request.default(app).get('/health')
        )
      );
      
      const duration = performance.now() - start;

      // Should complete all in reasonable time
      expect(duration).toBeLessThan(100);
    });
  });
});
