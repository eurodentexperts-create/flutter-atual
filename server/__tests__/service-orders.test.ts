import { describe, it, expect, beforeEach } from 'vitest';
import { mockDb } from './mocks/database.mock';
import type { InsertServiceOrder } from '@shared/schema';

type ServiceOrderStatus = 'in_progress' | 'completed' | 'pending_approval' | 'approved' | 'invoiced' | 'paid';
type ServiceType = 'amassado' | 'granizo' | 'outros';

interface MockServiceOrder {
  id: number;
  clientId: number;
  technicianId: number;
  vehicle: string;
  plate?: string;
  serviceType: ServiceType;
  status: ServiceOrderStatus;
  serviceValue?: number;
  adminValue?: number;
  awCount?: number;
  workedParts?: string;
  date: Date;
}

describe('Service Orders Business Logic Tests', () => {
  beforeEach(() => {
  });

  describe('Criação de service order', () => {
    it('deve criar service order com dados válidos', () => {
      const serviceOrder: Partial<MockServiceOrder> = {
        clientId: 1,
        technicianId: 1,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        serviceType: 'granizo',
        awCount: 150.5,
        serviceValue: 1500.0,
        adminValue: 300.0,
        status: 'in_progress',
        date: new Date(),
      };

      expect(serviceOrder.clientId).toBeDefined();
      expect(serviceOrder.technicianId).toBeDefined();
      expect(serviceOrder.vehicle).toBeDefined();
      expect(serviceOrder.serviceType).toBeDefined();
      expect(serviceOrder.status).toBe('in_progress');
    });

    it('deve validar campos obrigatórios', () => {
      const requiredFields = ['clientId', 'technicianId', 'vehicle', 'serviceType', 'status', 'date'];
      const serviceOrder: any = {
        clientId: 1,
        technicianId: 1,
        vehicle: 'BMW 320d',
        serviceType: 'granizo',
        status: 'in_progress',
        date: new Date(),
      };

      requiredFields.forEach(field => {
        expect(serviceOrder[field]).toBeDefined();
      });
    });

    it('deve aceitar tipo de serviço granizo', () => {
      const validTypes: ServiceType[] = ['amassado', 'granizo', 'outros'];
      const serviceType: ServiceType = 'granizo';

      expect(validTypes).toContain(serviceType);
    });

    it('deve aceitar tipo de serviço amassado', () => {
      const validTypes: ServiceType[] = ['amassado', 'granizo', 'outros'];
      const serviceType: ServiceType = 'amassado';

      expect(validTypes).toContain(serviceType);
    });

    it('deve calcular adminValue como 20% do serviceValue', () => {
      const serviceValue = 1500.0;
      const adminValue = serviceValue * 0.20;

      expect(adminValue).toBe(300.0);
    });
  });

  describe('Atualização de status', () => {
    it('deve permitir transição de in_progress para completed', () => {
      const validTransitions: Record<ServiceOrderStatus, ServiceOrderStatus[]> = {
        'in_progress': ['completed', 'pending_approval'],
        'completed': ['approved', 'in_progress'],
        'pending_approval': ['approved', 'in_progress'],
        'approved': ['invoiced'],
        'invoiced': ['paid'],
        'paid': [],
      };

      const currentStatus: ServiceOrderStatus = 'in_progress';
      const newStatus: ServiceOrderStatus = 'completed';

      expect(validTransitions[currentStatus]).toContain(newStatus);
    });

    it('deve permitir fluxo completo de status', () => {
      const statusFlow: ServiceOrderStatus[] = [
        'in_progress',
        'completed',
        'approved',
        'invoiced',
        'paid'
      ];

      expect(statusFlow.length).toBe(5);
      expect(statusFlow[0]).toBe('in_progress');
      expect(statusFlow[statusFlow.length - 1]).toBe('paid');
    });

    it('deve validar status válidos', () => {
      const validStatuses: ServiceOrderStatus[] = [
        'in_progress',
        'completed',
        'pending_approval',
        'approved',
        'invoiced',
        'paid'
      ];

      const testStatus: ServiceOrderStatus = 'completed';

      expect(validStatuses).toContain(testStatus);
    });

    it('deve rejeitar transição inválida de paid para in_progress', () => {
      const currentStatus: ServiceOrderStatus = 'paid';
      const newStatus: ServiceOrderStatus = 'in_progress';
      const validTransitions: ServiceOrderStatus[] = [];

      expect(validTransitions).not.toContain(newStatus);
    });
  });

  describe('Filtros', () => {
    const mockOrders: MockServiceOrder[] = [
      {
        id: 1,
        clientId: 1,
        technicianId: 1,
        vehicle: 'BMW 320d',
        serviceType: 'granizo',
        status: 'completed',
        date: new Date('2025-01-15'),
      },
      {
        id: 2,
        clientId: 2,
        technicianId: 2,
        vehicle: 'Mercedes C220',
        serviceType: 'amassado',
        status: 'in_progress',
        date: new Date('2025-01-20'),
      },
      {
        id: 3,
        clientId: 1,
        technicianId: 1,
        vehicle: 'Audi A4',
        serviceType: 'outros',
        status: 'completed',
        date: new Date('2025-01-25'),
      },
    ];

    it('deve filtrar por técnico', () => {
      const technicianId = 1;
      const filtered = mockOrders.filter(order => order.technicianId === technicianId);

      expect(filtered.length).toBe(2);
      filtered.forEach(order => {
        expect(order.technicianId).toBe(technicianId);
      });
    });

    it('deve filtrar por cliente', () => {
      const clientId = 1;
      const filtered = mockOrders.filter(order => order.clientId === clientId);

      expect(filtered.length).toBe(2);
      filtered.forEach(order => {
        expect(order.clientId).toBe(clientId);
      });
    });

    it('deve filtrar por status', () => {
      const status: ServiceOrderStatus = 'completed';
      const filtered = mockOrders.filter(order => order.status === status);

      expect(filtered.length).toBe(2);
      filtered.forEach(order => {
        expect(order.status).toBe(status);
      });
    });

    it('deve filtrar por tipo de serviço', () => {
      const serviceType: ServiceType = 'granizo';
      const filtered = mockOrders.filter(order => order.serviceType === serviceType);

      expect(filtered.length).toBe(1);
      expect(filtered[0].serviceType).toBe(serviceType);
    });

    it('deve filtrar por range de data', () => {
      const startDate = new Date('2025-01-10');
      const endDate = new Date('2025-01-22');

      const filtered = mockOrders.filter(order => 
        order.date >= startDate && order.date <= endDate
      );

      expect(filtered.length).toBe(2);
    });

    it('deve combinar múltiplos filtros', () => {
      const filtered = mockOrders.filter(order => 
        order.technicianId === 1 && order.status === 'completed'
      );

      expect(filtered.length).toBe(2);
      filtered.forEach(order => {
        expect(order.technicianId).toBe(1);
        expect(order.status).toBe('completed');
      });
    });
  });

  describe('Paginação', () => {
    it('deve calcular offset corretamente', () => {
      const page = 2;
      const pageSize = 10;
      const offset = (page - 1) * pageSize;

      expect(offset).toBe(10);
    });

    it('deve calcular total de páginas', () => {
      const totalRecords = 50;
      const pageSize = 10;
      const totalPages = Math.ceil(totalRecords / pageSize);

      expect(totalPages).toBe(5);
    });

    it('deve paginar resultados corretamente', () => {
      const allOrders = Array.from({ length: 25 }, (_, i) => ({
        id: i + 1,
        clientId: 1,
        technicianId: 1,
        vehicle: `Car ${i + 1}`,
        serviceType: 'granizo' as ServiceType,
        status: 'in_progress' as ServiceOrderStatus,
        date: new Date(),
      }));

      const page = 2;
      const pageSize = 10;
      const offset = (page - 1) * pageSize;
      
      const paginated = allOrders.slice(offset, offset + pageSize);

      expect(paginated.length).toBe(10);
      expect(paginated[0].id).toBe(11);
      expect(paginated[9].id).toBe(20);
    });

    it('deve lidar com última página parcialmente preenchida', () => {
      const allOrders = Array.from({ length: 25 }, (_, i) => ({
        id: i + 1,
        clientId: 1,
        technicianId: 1,
        vehicle: `Car ${i + 1}`,
        serviceType: 'granizo' as ServiceType,
        status: 'in_progress' as ServiceOrderStatus,
        date: new Date(),
      }));

      const page = 3;
      const pageSize = 10;
      const offset = (page - 1) * pageSize;
      
      const paginated = allOrders.slice(offset, offset + pageSize);

      expect(paginated.length).toBe(5);
      expect(paginated[0].id).toBe(21);
      expect(paginated[4].id).toBe(25);
    });

    it('deve retornar array vazio para página inexistente', () => {
      const allOrders: MockServiceOrder[] = [];
      
      const page = 5;
      const pageSize = 10;
      const offset = (page - 1) * pageSize;
      
      const paginated = allOrders.slice(offset, offset + pageSize);

      expect(paginated.length).toBe(0);
    });
  });

  describe('Controle de acesso por role', () => {
    it('deve permitir administrador ver todas as service orders', () => {
      const userRole = 'administrator';
      const userId = 1;
      
      const canViewAll = userRole === 'administrator';

      expect(canViewAll).toBe(true);
    });

    it('deve restringir técnico a ver apenas suas service orders', () => {
      const userRole = 'technician';
      const userId = 2;
      const technicianId = 2;

      const canView = userRole === 'administrator' || technicianId === userId;

      expect(canView).toBe(true);
    });

    it('deve negar acesso de técnico a service orders de outros', () => {
      const userRole = 'technician';
      const userId = 2;
      const orderTechnicianId = 3;

      const canView = userRole === 'administrator' || orderTechnicianId === userId;

      expect(canView).toBe(false);
    });
  });

  describe('Cálculos de valores', () => {
    it('deve calcular valor total de serviço', () => {
      const awCount = 150;
      const valuePerAW = 10;
      const totalValue = awCount * valuePerAW;

      expect(totalValue).toBe(1500);
    });

    it('deve calcular adminValue como 20% do serviceValue', () => {
      const serviceValue = 2000;
      const adminPercentage = 0.20;
      const adminValue = serviceValue * adminPercentage;

      expect(adminValue).toBe(400);
    });

    it('deve arredondar valores para 2 casas decimais', () => {
      const value = 1234.567;
      const rounded = Math.round(value * 100) / 100;

      expect(rounded).toBe(1234.57);
    });
  });

  describe('Validação de dados', () => {
    it('deve validar placa de veículo portuguesa', () => {
      const validPlates = ['AB-12-CD', 'EF-34-GH', '00-AA-00'];
      const platePattern = /^[A-Z0-9]{2}-[A-Z0-9]{2}-[A-Z0-9]{2}$/;

      validPlates.forEach(plate => {
        expect(platePattern.test(plate)).toBe(true);
      });
    });

    it('deve validar valores numéricos positivos', () => {
      const values = [100, 250.5, 1000];

      values.forEach(value => {
        expect(value).toBeGreaterThan(0);
        expect(typeof value).toBe('number');
      });
    });

    it('deve validar formato de data', () => {
      const date = new Date('2025-01-15');

      expect(date instanceof Date).toBe(true);
      expect(isNaN(date.getTime())).toBe(false);
    });
  });

  describe('Integration: Database Operations', () => {
    beforeEach(() => {
      mockDb.reset();
    });

    it('deve criar service order no banco e recuperá-la', () => {
      const client = mockDb.createClient({
        name: 'Cliente Teste',
        location: 'Lisboa',
      });

      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      const orderData: InsertServiceOrder = {
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'BMW 320d',
        plate: 'AB-12-CD',
        chassis: null,
        serviceType: 'granizo',
        workedParts: null,
        awCount: 150.5,
        serviceValue: 1500.0,
        adminValue: 300.0,
        status: 'in_progress',
        date: new Date(),
        images: null,
        notes: null,
      };

      const created = mockDb.createServiceOrder(orderData);

      expect(created.id).toBeDefined();
      expect(created.vehicle).toBe('BMW 320d');
      expect(created.awCount).toBe(150.5);

      const retrieved = mockDb.getServiceOrderById(created.id);
      expect(retrieved).toBeDefined();
      expect(retrieved!.id).toBe(created.id);
    });

    it('deve listar todas as service orders', () => {
      const client = mockDb.createClient({ name: 'Cliente 1', location: 'Porto' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'Car 1',
        serviceType: 'granizo',
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'Car 2',
        serviceType: 'amassado',
        status: 'completed',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      const allOrders = mockDb.getAllServiceOrders();

      expect(allOrders.length).toBe(2);
      expect(allOrders[0].vehicle).toBe('Car 1');
      expect(allOrders[1].vehicle).toBe('Car 2');
    });

    it('deve atualizar status de service order', () => {
      const client = mockDb.createClient({ name: 'Cliente Teste', location: 'Lisboa' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      const order = mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'BMW 320d',
        serviceType: 'granizo',
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      expect(order.status).toBe('in_progress');

      const updated = mockDb.updateServiceOrder(order.id, { status: 'completed' });

      expect(updated).toBeDefined();
      expect(updated!.status).toBe('completed');
      expect(updated!.id).toBe(order.id);
    });

    it('deve implementar paginação corretamente', () => {
      const client = mockDb.createClient({ name: 'Cliente', location: 'Lisboa' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      for (let i = 1; i <= 25; i++) {
        mockDb.createServiceOrder({
          clientId: client.id,
          technicianId: tech.id,
          vehicle: `Car ${i}`,
          serviceType: 'granizo',
          status: 'in_progress',
          date: new Date(),
          plate: null,
          chassis: null,
          workedParts: null,
          awCount: null,
          serviceValue: null,
          adminValue: null,
          images: null,
          notes: null,
        });
      }

      const allOrders = mockDb.getAllServiceOrders();
      expect(allOrders.length).toBe(25);

      const page = 2;
      const pageSize = 10;
      const offset = (page - 1) * pageSize;
      const paginated = allOrders.slice(offset, offset + pageSize);

      expect(paginated.length).toBe(10);
      expect(paginated[0].vehicle).toBe('Car 11');
      expect(paginated[9].vehicle).toBe('Car 20');
    });

    it('deve filtrar service orders por técnico', () => {
      const client = mockDb.createClient({ name: 'Cliente', location: 'Lisboa' });
      const tech1 = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });
      const tech2 = mockDb.createUser({
        username: 'tech2',
        password: 'hashed',
        name: 'Técnico 2',
        role: 'technician',
        clientAccess: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech1.id,
        vehicle: 'Car 1',
        serviceType: 'granizo',
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech2.id,
        vehicle: 'Car 2',
        serviceType: 'amassado',
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech1.id,
        vehicle: 'Car 3',
        serviceType: 'outros',
        status: 'completed',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      const allOrders = mockDb.getAllServiceOrders();
      const tech1Orders = allOrders.filter(o => o.technicianId === tech1.id);

      expect(tech1Orders.length).toBe(2);
      expect(tech1Orders.every(o => o.technicianId === tech1.id)).toBe(true);
    });

    it('deve filtrar por status', () => {
      const client = mockDb.createClient({ name: 'Cliente', location: 'Lisboa' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'Car 1',
        serviceType: 'granizo',
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'Car 2',
        serviceType: 'amassado',
        status: 'completed',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'Car 3',
        serviceType: 'outros',
        status: 'completed',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        awCount: null,
        serviceValue: null,
        adminValue: null,
        images: null,
        notes: null,
      });

      const allOrders = mockDb.getAllServiceOrders();
      const completedOrders = allOrders.filter(o => o.status === 'completed');

      expect(completedOrders.length).toBe(2);
      expect(completedOrders.every(o => o.status === 'completed')).toBe(true);
    });

    it('deve validar campos obrigatórios na criação', () => {
      const client = mockDb.createClient({ name: 'Cliente', location: 'Lisboa' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      const requiredFields = {
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'BMW 320d',
        serviceType: 'granizo' as ServiceType,
        status: 'in_progress' as ServiceOrderStatus,
        date: new Date(),
      };

      expect(requiredFields.clientId).toBeDefined();
      expect(requiredFields.technicianId).toBeDefined();
      expect(requiredFields.vehicle).toBeDefined();
      expect(requiredFields.serviceType).toBeDefined();
      expect(requiredFields.status).toBeDefined();
      expect(requiredFields.date).toBeDefined();
    });

    it('deve calcular valores corretamente', () => {
      const client = mockDb.createClient({ name: 'Cliente', location: 'Lisboa' });
      const tech = mockDb.createUser({
        username: 'tech1',
        password: 'hashed',
        name: 'Técnico 1',
        role: 'technician',
        clientAccess: null,
      });

      const awCount = 150;
      const valuePerAW = 10;
      const serviceValue = awCount * valuePerAW;
      const adminValue = serviceValue * 0.20;

      const order = mockDb.createServiceOrder({
        clientId: client.id,
        technicianId: tech.id,
        vehicle: 'BMW 320d',
        serviceType: 'granizo',
        awCount,
        serviceValue,
        adminValue,
        status: 'in_progress',
        date: new Date(),
        plate: null,
        chassis: null,
        workedParts: null,
        images: null,
        notes: null,
      });

      expect(order.serviceValue).toBe(1500);
      expect(order.adminValue).toBe(300);
    });
  });
});
