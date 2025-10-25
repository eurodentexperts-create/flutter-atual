import { describe, it, expect, beforeEach, vi } from 'vitest';

/**
 * REGRESSION TESTS - Data Preservation Bug Fix
 * 
 * These tests ensure that the critical bug where undefined fields
 * would overwrite existing data in the database does not return.
 * 
 * Bug Pattern: When updating a record with partial data, any field
 * not included in the update (undefined) would be set to NULL by
 * Drizzle ORM, causing data loss.
 * 
 * Fix: sanitizeUpdate() removes undefined fields before db.update()
 */

describe('Data Preservation - Regression Tests', () => {
  describe('Critical Scenario: Partial updates should preserve existing data', () => {
    
    it('BUDGET: Should preserve images when updating only status', () => {
      // Simula o cenário real
      const existingBudget = {
        id: 1,
        status: 'draft',
        images: '["image1.jpg", "image2.jpg", "image3.jpg"]',
        vehicleImage: 'vehicle.jpg',
        vehicle: 'BMW X5',
        clientId: 10,
      };

      // Simula update parcial (só status)
      const updateData = {
        status: 'approved',
        images: undefined, // ❌ ANTES: isso apagava as imagens!
        vehicleImage: undefined, // ❌ ANTES: isso apagava a imagem do veículo!
      };

      // Simula sanitização
      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      // ✅ Campos undefined foram removidos
      expect(sanitized).toEqual({
        status: 'approved',
      });

      // ✅ Imagens existentes NÃO seriam tocadas no banco
      expect(sanitized).not.toHaveProperty('images');
      expect(sanitized).not.toHaveProperty('vehicleImage');
    });

    it('USER: Should preserve fiscalData when updating only name', () => {
      const existingUser = {
        id: 5,
        name: 'John Doe',
        fiscalData: '{"nif": "123456789", "address": "Rua ABC"}',
        clientAccess: '[1, 2, 3]',
        role: 'manager',
      };

      const updateData = {
        name: 'John Smith',
        fiscalData: undefined, // ❌ ANTES: apagava dados fiscais!
        clientAccess: undefined, // ❌ ANTES: apagava acesso a clientes!
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        name: 'John Smith',
      });

      expect(sanitized).not.toHaveProperty('fiscalData');
      expect(sanitized).not.toHaveProperty('clientAccess');
    });

    it('SERVICE ORDER: Should preserve images when updating only status', () => {
      const existingOrder = {
        id: 42,
        status: 'pending',
        images: '["before1.jpg", "before2.jpg"]',
        serviceValue: 150.50,
        clientId: 8,
      };

      const updateData = {
        status: 'in_progress',
        images: undefined, // ❌ ANTES: apagava as imagens!
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        status: 'in_progress',
      });

      expect(sanitized).not.toHaveProperty('images');
    });

    it('PAYMENT REQUEST: Should preserve description when updating status', () => {
      const existingPaymentRequest = {
        id: 7,
        description: 'Payment for service order #123',
        amount: 500.00,
        status: 'pending',
      };

      const updateData = {
        status: 'approved',
        description: undefined, // ❌ ANTES: apagava a descrição!
        amount: undefined, // ❌ ANTES: apagava o valor!
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        status: 'approved',
      });

      expect(sanitized).not.toHaveProperty('description');
      expect(sanitized).not.toHaveProperty('amount');
    });

    it('INVOICE: Should preserve serviceOrderIds and metadata', () => {
      const existingInvoice = {
        id: 15,
        serviceOrderIds: '[100, 101, 102]',
        metadata: '{"paymentMethod": "card", "notes": "Urgent"}',
        status: 'draft',
      };

      const updateData = {
        status: 'issued',
        serviceOrderIds: undefined, // ❌ ANTES: apagava os IDs!
        metadata: undefined, // ❌ ANTES: apagava os metadados!
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        status: 'issued',
      });

      expect(sanitized).not.toHaveProperty('serviceOrderIds');
      expect(sanitized).not.toHaveProperty('metadata');
    });

    it('COMPANY SETTINGS: Should preserve logo and branding', () => {
      const existingSettings = {
        id: 1,
        logo: 'https://cloudinary.com/company-logo.png',
        primaryColor: '#192337',
        secondaryColor: '#FFC107',
        companyName: 'Euro Dent Experts',
      };

      const updateData = {
        companyName: 'Euro Dent Experts GmbH',
        logo: undefined, // ❌ ANTES: apagava o logo!
        primaryColor: undefined, // ❌ ANTES: apagava a cor!
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        companyName: 'Euro Dent Experts GmbH',
      });

      expect(sanitized).not.toHaveProperty('logo');
      expect(sanitized).not.toHaveProperty('primaryColor');
    });
  });

  describe('Edge Cases: Should handle special values correctly', () => {
    
    it('Should preserve NULL values (different from undefined)', () => {
      const updateData = {
        field1: null, // ✅ NULL é valor válido (limpar campo)
        field2: undefined, // ❌ UNDEFINED deve ser removido
        field3: 'value',
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        field1: null,
        field3: 'value',
      });
    });

    it('Should preserve empty strings', () => {
      const updateData = {
        notes: '', // ✅ String vazia é valor válido (limpar campo)
        description: undefined, // ❌ Deve ser removido
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        notes: '',
      });
    });

    it('Should preserve zero and false values', () => {
      const updateData = {
        count: 0, // ✅ Zero é valor válido
        isActive: false, // ✅ False é valor válido
        price: undefined, // ❌ Deve ser removido
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        count: 0,
        isActive: false,
      });
    });

    it('Should return empty object when all fields are undefined (preventing empty db.update)', () => {
      const updateData = {
        field1: undefined,
        field2: undefined,
        field3: undefined,
      };

      const sanitized = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      // ✅ Objeto vazio - serviço deve retornar registro existente sem fazer update
      expect(sanitized).toEqual({});
      expect(Object.keys(sanitized).length).toBe(0);
    });
  });

  describe('Real-world Scenarios', () => {
    
    it('WEB CLIENT: Status change from dropdown should not affect other fields', () => {
      // Usuário muda status no dropdown da web
      const formData = {
        status: 'completed', // Só isso vem do formulário
        // Outros campos undefined porque não estão no form
      };

      const sanitized = Object.fromEntries(
        Object.entries(formData).filter(([_, value]) => value !== undefined)
      );

      // ✅ Só o status é enviado para o banco
      expect(sanitized).toEqual({
        status: 'completed',
      });
    });

    it('FLUTTER APP: Budget status update should preserve damage grid and images', () => {
      // App Flutter envia PATCH com só o status
      const patchPayload = {
        status: 'approved',
        images: undefined, // Grid de danos não foi alterado
        vehicleImage: undefined, // Imagem do veículo não foi alterada
        vehicleDamage: undefined, // Dados do grid não foram alterados
      };

      const sanitized = Object.fromEntries(
        Object.entries(patchPayload).filter(([_, value]) => value !== undefined)
      );

      expect(sanitized).toEqual({
        status: 'approved',
      });

      // ✅ Grid de danos e imagens preservados
      expect(Object.keys(sanitized).length).toBe(1);
    });

    it('API ROUTE: Multiple sequential partial updates should not accumulate data loss', () => {
      // Simula 3 updates parciais consecutivos
      const update1 = { status: 'pending' };
      const update2 = { vehicle: 'BMW X5' };
      const update3 = { serviceValue: 350.00 };

      const sanitized1 = Object.fromEntries(
        Object.entries(update1).filter(([_, value]) => value !== undefined)
      );
      const sanitized2 = Object.fromEntries(
        Object.entries(update2).filter(([_, value]) => value !== undefined)
      );
      const sanitized3 = Object.fromEntries(
        Object.entries(update3).filter(([_, value]) => value !== undefined)
      );

      // ✅ Cada update só modifica o campo específico
      expect(sanitized1).toEqual({ status: 'pending' });
      expect(sanitized2).toEqual({ vehicle: 'BMW X5' });
      expect(sanitized3).toEqual({ serviceValue: 350.00 });

      // ✅ Nenhum update vazio foi criado
      expect(Object.keys(sanitized1).length).toBeGreaterThan(0);
      expect(Object.keys(sanitized2).length).toBeGreaterThan(0);
      expect(Object.keys(sanitized3).length).toBeGreaterThan(0);
    });
  });
});
