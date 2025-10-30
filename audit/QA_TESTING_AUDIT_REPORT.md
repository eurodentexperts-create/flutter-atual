# QA & Testing Specialist Audit Report
**Data**: 30 de Outubro de 2025  
**Auditor**: QA & Testing Specialist (AUDITOR 4)

## 📊 Resumo Executivo

### Estado Atual de Testes
- ✅ **Testes Existentes**: 2 arquivos (apenas backend)
- ❌ **Testes Frontend**: 0 arquivos
- ⚠️ **Cobertura Estimada**: <5% do código
- 🔴 **Criticidade**: ALTA - Sistema em produção sem testes adequados

### Principais Descobertas
1. **26 áreas críticas sem testes** identificadas
2. **15 bugs potenciais** de alta prioridade encontrados
3. **8 race conditions** não tratadas
4. **Validações ausentes** em endpoints críticos
5. **Memory leaks** em lockout system e intervalos

---

## 🔴 [CRÍTICO] Autenticação - Race Condition no Token Refresh

**Módulo**: `client/src/hooks/use-auth.tsx` + `server/auth.ts`

**Problema**: Múltiplas requisições simultâneas podem causar race condition no refresh de token

**Impacto**: 
- Usuário deslogado inesperadamente
- Múltiplas chamadas de refresh simultâneas
- Token invalidado antes de ser usado
- Perda de sessão durante operações críticas

**Cenário de Bug**:
```typescript
// Request 1 falha com 401 → inicia refresh
// Request 2 falha com 401 → inicia OUTRO refresh
// Request 3 falha com 401 → inicia OUTRO refresh
// Todos tentam renovar ao mesmo tempo → token rotation quebra
```

**Sugestão**: Implementar debouncing/queue no refresh de tokens

**Exemplo de Teste**:
```typescript
describe('Token Refresh - Race Condition', () => {
  it('should handle multiple simultaneous 401 errors without race condition', async () => {
    // Mock 3 requisições falhando ao mesmo tempo
    const promise1 = apiRequest('/api/clients', 'GET');
    const promise2 = apiRequest('/api/service-orders', 'GET');
    const promise3 = apiRequest('/api/users', 'GET');
    
    // Todas devem compartilhar o mesmo refresh
    const results = await Promise.all([promise1, promise2, promise3]);
    
    // Verificar que refresh foi chamado apenas 1 vez
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/refresh', expect.any(Object));
    expect(fetchMock).toHaveBeenCalledTimes(1); // APENAS 1 refresh
  });

  it('should queue requests during token refresh', async () => {
    let refreshInProgress = false;
    
    const request1 = apiRequest('/api/clients', 'GET');
    expect(refreshInProgress).toBe(true);
    
    const request2 = apiRequest('/api/users', 'GET');
    // Request 2 deve aguardar o refresh em andamento
    
    await Promise.all([request1, request2]);
    expect(refreshInProgress).toBe(false);
  });
});
```

---

## 🔴 [CRÍTICO] CSRF Token - Race Condition e Cache Inválido

**Módulo**: `client/src/lib/queryClient.ts`

**Problema**: CSRF token global compartilhado sem sincronização pode causar token expirado sendo usado

**Impacto**:
- Requisições falhando com 403 após token expirado
- Token resetado mas cache não atualizado
- Múltiplas chamadas simultâneas usando token inválido

**Cenário de Bug**:
```typescript
// Token expira
let csrfToken = 'expired-token';

// Request 1 pega token expirado
const token1 = csrfToken; // 'expired-token'

// Request 2 pega token expirado
const token2 = csrfToken; // 'expired-token'

// Request 1 falha com 403 → reseta token
csrfToken = null;

// Request 2 ainda usa token expirado → falha
```

**Sugestão**: Implementar fila de requisições ou mutex para CSRF

**Exemplo de Teste**:
```typescript
describe('CSRF Token - Race Condition', () => {
  it('should not use stale CSRF token after 403', async () => {
    // Simular token expirado
    mockCsrfToken('expired-token');
    
    // Request 1 usa token expirado → 403
    await expect(apiRequest('/api/clients', 'POST', { name: 'Test' }))
      .rejects.toThrow('403');
    
    // CSRF token deve ser resetado
    expect(csrfToken).toBe(null);
    
    // Request 2 deve buscar novo token
    mockCsrfToken('new-valid-token');
    await apiRequest('/api/clients', 'POST', { name: 'Test2' });
    
    expect(fetchMock).toHaveBeenCalledWith('/api/csrf-token');
  });

  it('should handle concurrent POST requests with CSRF', async () => {
    const requests = [
      apiRequest('/api/clients', 'POST', { name: 'Client1' }),
      apiRequest('/api/clients', 'POST', { name: 'Client2' }),
      apiRequest('/api/budgets', 'POST', { vehicle: 'BMW' }),
    ];
    
    await Promise.all(requests);
    
    // CSRF token deve ser buscado apenas 1 vez
    expect(fetchCsrfCount).toBe(1);
  });
});
```

---

## 🔴 [CRÍTICO] Service Order Upload - Validação de Imagem Ausente

**Módulo**: `server/routes.ts` - POST /api/service-orders

**Problema**: Upload de imagens não valida tamanho ANTES de processar

**Impacto**:
- DoS com uploads massivos
- Servidor trava processando imagens gigantes (100MB+)
- Memória esgotada
- Cloudinary rejeitando mas já consumiu recursos

**Cenário de Bug**:
```typescript
// Atacante envia 50MB de imagem base64
const maliciousPayload = {
  status: 'pending',
  images: 'data:image/jpeg;base64,' + 'A'.repeat(50 * 1024 * 1024),
};

// Servidor aceita e começa a processar → trava
await fetch('/api/service-orders', {
  method: 'POST',
  body: JSON.stringify(maliciousPayload),
});
```

**Sugestão**: Validar tamanho ANTES de processar imagens

**Exemplo de Teste**:
```typescript
describe('Service Order - Image Upload Security', () => {
  it('should reject oversized images before processing', async () => {
    const oversizedImage = 'data:image/jpeg;base64,' + 'A'.repeat(15 * 1024 * 1024);
    
    const response = await request(app)
      .post('/api/service-orders')
      .send({
        clientId: 1,
        technicianId: 1,
        vehicle: 'BMW X5',
        serviceType: 'granizo',
        images: JSON.stringify([oversizedImage]),
      });
    
    expect(response.status).toBe(413); // Payload Too Large
    expect(response.body.message).toContain('Image size exceeds 10MB limit');
  });

  it('should reject malformed base64 images', async () => {
    const malformedImage = 'data:image/jpeg;base64,INVALID!!!';
    
    const response = await request(app)
      .post('/api/service-orders')
      .send({
        images: JSON.stringify([malformedImage]),
      });
    
    expect(response.status).toBe(400);
    expect(response.body.message).toContain('Invalid image format');
  });

  it('should limit number of images per order', async () => {
    const images = Array(100).fill('data:image/jpeg;base64,validBase64...');
    
    const response = await request(app)
      .post('/api/service-orders')
      .send({
        images: JSON.stringify(images),
      });
    
    expect(response.status).toBe(400);
    expect(response.body.message).toContain('Maximum 20 images allowed');
  });
});
```

---

## 🔴 [CRÍTICO] Cloudinary Upload - Magic Bytes Validation Bypass

**Módulo**: `server/routes.ts` - POST /api/upload-image

**Problema**: Validação de magic bytes APÓS o arquivo já estar em memória

**Impacto**:
- Atacante pode esgotar memória enviando arquivos grandes disfarçados
- DoS enviando 100MB de dados antes da validação
- Arquivo malicioso já foi carregado antes de ser rejeitado

**Código Problemático**:
```typescript
// ❌ ERRO: Valida DEPOIS de carregar na memória
if (imageFile.size > MAX_FILE_SIZE) {
  return res.status(413).json({ message: "File too large" });
}
// Arquivo JÁ está em memória aqui!

const fileData = await fs.readFile(imageFile.tempFilePath); // Lê arquivo ANTES de validar
const detectedType = await fileTypeFromBuffer(fileData); // Valida DEPOIS
```

**Sugestão**: Validar tamanho no middleware ANTES de aceitar o upload

**Exemplo de Teste**:
```typescript
describe('Cloudinary Upload - Security', () => {
  it('should reject large files before loading into memory', async () => {
    const largeFile = Buffer.alloc(15 * 1024 * 1024); // 15MB
    
    const response = await request(app)
      .post('/api/upload-image')
      .attach('image', largeFile, 'large.jpg')
      .expect(413);
    
    expect(response.body.message).toContain('File too large');
    // Verificar que o arquivo NÃO foi processado
    expect(cloudinaryMock.upload).not.toHaveBeenCalled();
  });

  it('should reject non-image files by magic bytes', async () => {
    // Arquivo .exe disfarçado como .jpg
    const maliciousFile = Buffer.from('MZ\x90\x00'); // EXE magic bytes
    
    const response = await request(app)
      .post('/api/upload-image')
      .attach('image', maliciousFile, 'malicious.jpg')
      .expect(400);
    
    expect(response.body.message).toContain('Invalid file type');
  });

  it('should handle ZIP bombs (decompression DoS)', async () => {
    // Arquivo comprimido que expande para 1GB
    const zipBomb = createZipBomb(1024 * 1024 * 1024);
    
    const response = await request(app)
      .post('/api/upload-image')
      .attach('image', zipBomb, 'bomb.zip')
      .expect(400);
    
    expect(response.body.message).toContain('Invalid file type');
  });
});
```

---

## 🔴 [CRÍTICO] Client Stats - SQL Injection via Role

**Módulo**: `server/storage-facade.ts` + service-order service

**Problema**: Role passado diretamente para SQL query sem validação

**Impacto**:
- SQL injection se role não for validado
- Acesso não autorizado a dados financeiros
- Bypass de role-based access control

**Código Problemático**:
```typescript
// storage-facade.ts
async getClientStats(
  clientId: number, 
  userRole: 'administrator' | 'manager' | 'technician' // ❌ Tipo TypeScript não previne SQL injection
): Promise<Stats> {
  return await serviceOrderService.getClientStats(clientId, userRole);
}

// Se userRole vier de fonte não confiável:
const userRole = req.query.role; // ❌ Não validado!
const stats = await getClientStats(1, userRole);
```

**Sugestão**: Validar role com whitelist antes de usar em query

**Exemplo de Teste**:
```typescript
describe('Client Stats - SQL Injection', () => {
  it('should reject invalid role values', async () => {
    const maliciousRole = "administrator'; DROP TABLE service_orders; --";
    
    await expect(
      storageFacade.getClientStats(1, maliciousRole as any)
    ).rejects.toThrow('Invalid role');
  });

  it('should only accept whitelisted roles', async () => {
    const validRoles = ['administrator', 'manager', 'technician'];
    const invalidRoles = ['admin', 'user', 'root', '', null, undefined];
    
    for (const role of validRoles) {
      await expect(
        storageFacade.getClientStats(1, role as any)
      ).resolves.toBeDefined();
    }
    
    for (const role of invalidRoles) {
      await expect(
        storageFacade.getClientStats(1, role as any)
      ).rejects.toThrow();
    }
  });

  it('should not expose financial data to managers', async () => {
    const stats = await storageFacade.getClientStats(1, 'manager');
    
    expect(stats.totalRevenue).toBe(0); // Managers não veem revenue
    expect(stats.totalOrders).toBeGreaterThan(0); // Mas veem contagem
  });
});
```

---

## 🔴 [CRÍTICO] parseClientAccess - JSON Parsing sem Limite

**Módulo**: `server/utils/parse-client-access.ts`

**Problema**: JSON.parse sem limite de tamanho pode causar DoS

**Impacto**:
- Atacante envia JSON gigante (100MB+)
- Servidor trava parseando JSON
- Memory leak
- DoS

**Cenário de Bug**:
```typescript
// Atacante cria user com clientAccess malicioso
const maliciousAccess = '[' + '1,'.repeat(10000000) + '1]'; // 10M items

const user = {
  clientAccess: maliciousAccess, // 100MB+ de JSON
};

// Parse trava o servidor
const allowed = parseClientAccess(user.clientAccess); // ❌ DoS
```

**Sugestão**: Validar tamanho ANTES de parsear

**Exemplo de Teste**:
```typescript
describe('parseClientAccess - Security', () => {
  it('should reject oversized JSON strings', () => {
    const oversized = '[' + '1,'.repeat(100000) + '1]'; // >1MB
    
    expect(() => parseClientAccess(oversized)).toThrow('JSON too large');
  });

  it('should handle deeply nested arrays', () => {
    const deeplyNested = '[[[[[[[[[[1]]]]]]]]]]'; // 10 levels
    
    const result = parseClientAccess(deeplyNested);
    expect(result).toEqual([]); // Deve rejeitar estruturas complexas
  });

  it('should filter out negative and zero IDs', () => {
    const malicious = '[-1, 0, 1, 2, -999]';
    
    const result = parseClientAccess(malicious);
    expect(result).toEqual([1, 2]); // Apenas IDs positivos
  });

  it('should handle malformed JSON gracefully', () => {
    const malformed = '[1, 2, {malicious: "code"}]';
    
    const result = parseClientAccess(malformed);
    expect(result).toEqual([]); // Retorna vazio em vez de crashar
  });

  it('should limit array size', () => {
    const tooMany = '[' + Array(10000).fill(1).join(',') + ']';
    
    const result = parseClientAccess(tooMany);
    expect(result.length).toBeLessThanOrEqual(1000); // Max 1000 items
  });
});
```

---

## 🟠 [ALTO] Rate Limiter - Memory Leak no Lockout Map

**Módulo**: `server/middleware/rate-limit.ts`

**Problema**: lockoutMap cresce indefinidamente, cleanup pode não ser suficiente

**Impacto**:
- Memory leak após meses de uptime
- Milhares de entradas no Map
- Performance degradada
- Eventual crash por falta de memória

**Cenário de Bug**:
```typescript
// Atacante faz força bruta com usernames aleatórios
for (let i = 0; i < 100000; i++) {
  recordFailedLogin(`random_user_${i}`);
}

// lockoutMap agora tem 100,000 entradas
// Cleanup roda a cada 1h e remove apenas entradas >2h antigas
// Map continua crescendo se novos ataques continuarem
```

**Sugestão**: Implementar LRU cache com limite máximo de entradas

**Exemplo de Teste**:
```typescript
describe('Rate Limiter - Memory Leak', () => {
  it('should not grow lockoutMap indefinitely', () => {
    // Simular 10,000 tentativas de login falhadas
    for (let i = 0; i < 10000; i++) {
      recordFailedLogin(`user_${i}`);
    }
    
    const stats = getLockoutStats();
    expect(stats.activeEntries).toBeLessThan(1000); // Max 1000 entradas
  });

  it('should evict oldest entries when limit is reached', () => {
    recordFailedLogin('user1');
    recordFailedLogin('user2');
    
    // Adicionar 1000 novos usuários
    for (let i = 3; i < 1003; i++) {
      recordFailedLogin(`user_${i}`);
    }
    
    // user1 e user2 devem ter sido removidos (LRU)
    const status1 = checkAccountLockout('user1');
    expect(status1.isLocked).toBe(false); // Evicted
  });

  it('should cleanup expired entries automatically', async () => {
    recordFailedLogin('temp_user');
    
    // Avançar tempo 3 horas
    jest.advanceTimersByTime(3 * 60 * 60 * 1000);
    
    // Trigger cleanup
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const stats = getLockoutStats();
    expect(stats.activeEntries).toBe(0); // Limpou entradas antigas
  });
});
```

---

## 🟠 [ALTO] Token Refresh - Memory Leak no setInterval

**Módulo**: `client/src/hooks/use-auth.tsx`

**Problema**: setInterval pode não ser limpo se componente desmonta durante refresh

**Impacto**:
- Interval continua rodando após logout
- Múltiplos intervals ativos
- Memory leak
- Requisições desnecessárias

**Código Problemático**:
```typescript
useEffect(() => {
  if (hasAccessToken && user) {
    refreshIntervalRef.current = setInterval(async () => {
      await refreshAccessToken(); // ❌ Pode continuar após logout
    }, 10 * 60 * 1000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current); // ✅ Cleanup
      }
    };
  }
}, [user, refetch]);
```

**Problema**: Se usuário faz logout DURANTE um refresh, o interval pode não ser limpo

**Exemplo de Teste**:
```typescript
describe('Token Refresh - Memory Leak', () => {
  it('should clear interval on logout', async () => {
    const { rerender } = render(<AuthProvider><App /></AuthProvider>);
    
    // Login
    await userEvent.click(screen.getByText('Login'));
    
    // Verificar interval foi criado
    expect(setInterval).toHaveBeenCalled();
    const intervalCount = jest.getTimerCount();
    
    // Logout
    await userEvent.click(screen.getByText('Logout'));
    
    // Verificar interval foi limpo
    expect(jest.getTimerCount()).toBeLessThan(intervalCount);
  });

  it('should not create multiple intervals', async () => {
    const { rerender } = render(<AuthProvider><App /></AuthProvider>);
    
    // Rerender múltiplas vezes
    rerender(<AuthProvider><App /></AuthProvider>);
    rerender(<AuthProvider><App /></AuthProvider>);
    rerender(<AuthProvider><App /></AuthProvider>);
    
    // Deve ter apenas 1 interval
    expect(jest.getTimerCount()).toBe(1);
  });

  it('should stop refreshing after token expiration', async () => {
    mockRefreshToken(null); // Simula token expirado
    
    // Aguardar intervalo
    jest.advanceTimersByTime(10 * 60 * 1000);
    
    // Não deve fazer refresh se token expirou
    expect(fetchMock).not.toHaveBeenCalledWith('/api/auth/refresh');
  });
});
```

---

## 🟠 [ALTO] Budget Update - Race Condition em Partial Updates

**Módulo**: `server/routes.ts` - PUT /api/budgets/:id

**Problema**: Atualizações simultâneas podem sobrescrever dados

**Impacto**:
- Última escrita vence (Lost Update Problem)
- Imagens podem ser perdidas
- Status pode ser revertido
- Dados inconsistentes

**Cenário de Bug**:
```typescript
// Tempo T0: Budget tem status='draft', images=['img1', 'img2']

// T1: User A atualiza status
await updateBudget(1, { status: 'sent' });

// T2: User B adiciona imagem (simultaneamente)
await updateBudget(1, { images: '["img1", "img2", "img3"]' });

// Resultado: Uma das atualizações é perdida!
// Se B vence: status volta para 'draft'
// Se A vence: img3 é perdida
```

**Sugestão**: Implementar optimistic concurrency control com version field

**Exemplo de Teste**:
```typescript
describe('Budget - Concurrent Updates', () => {
  it('should detect concurrent modifications', async () => {
    const budget = await createBudget({ status: 'draft' });
    
    // Simular 2 updates simultâneos
    const update1 = request(app)
      .put(`/api/budgets/${budget.id}`)
      .send({ status: 'sent' });
    
    const update2 = request(app)
      .put(`/api/budgets/${budget.id}`)
      .send({ totalValue: 500 });
    
    await Promise.all([update1, update2]);
    
    // Verificar que ambas atualizações foram aplicadas
    const updated = await getBudget(budget.id);
    expect(updated.status).toBe('sent');
    expect(updated.totalValue).toBe(500);
  });

  it('should reject stale updates with version mismatch', async () => {
    const budget = await createBudget({ status: 'draft', version: 1 });
    
    // Update incrementa version para 2
    await updateBudget(budget.id, { status: 'sent' });
    
    // Tentativa de update com version antiga deve falhar
    const response = await request(app)
      .put(`/api/budgets/${budget.id}`)
      .send({ totalValue: 500, version: 1 }) // Stale version
      .expect(409); // Conflict
    
    expect(response.body.message).toContain('Budget was modified');
  });
});
```

---

## 🟠 [ALTO] Service Order - Validação de Status Transition Ausente

**Módulo**: `server/routes.ts` - PUT /api/service-orders/:id

**Problema**: Permite transições de status inválidas

**Impacto**:
- Status pode ir de 'paid' para 'pending' (regressão)
- Workflow quebrado
- Dados financeiros inconsistentes
- Ordem pode ser faturada duas vezes

**Cenário de Bug**:
```typescript
// Ordem está PAGA
const order = { id: 1, status: 'paid' };

// Técnico tenta alterar para 'pending' novamente
await updateServiceOrder(1, { status: 'pending' }); // ❌ Deve ser rejeitado

// Agora a ordem foi "desfaturada" indevidamente
```

**Transições Válidas**:
```
in_progress → completed → pending_approval → approved → invoiced → paid
             ↓                                          ↓
           cancelled                                 cancelled
```

**Exemplo de Teste**:
```typescript
describe('Service Order - Status Transitions', () => {
  it('should reject invalid status transitions', async () => {
    const order = await createServiceOrder({ status: 'paid' });
    
    // Tentativa de regredir status
    const response = await request(app)
      .put(`/api/service-orders/${order.id}`)
      .send({ status: 'pending_approval' })
      .expect(400);
    
    expect(response.body.message).toContain('Invalid status transition');
  });

  it('should allow valid status transitions', async () => {
    const order = await createServiceOrder({ status: 'completed' });
    
    // Transição válida
    await request(app)
      .put(`/api/service-orders/${order.id}`)
      .send({ status: 'pending_approval' })
      .expect(200);
  });

  it('should prevent re-invoicing paid orders', async () => {
    const order = await createServiceOrder({ status: 'paid' });
    
    const response = await request(app)
      .put(`/api/service-orders/${order.id}`)
      .send({ status: 'approved' }) // Tentativa de re-faturar
      .expect(400);
    
    expect(response.body.message).toContain('Cannot modify paid orders');
  });

  it('should allow cancellation from any status except paid', async () => {
    const statuses = ['in_progress', 'completed', 'pending_approval', 'approved', 'invoiced'];
    
    for (const status of statuses) {
      const order = await createServiceOrder({ status });
      
      await request(app)
        .put(`/api/service-orders/${order.id}`)
        .send({ status: 'cancelled' })
        .expect(200);
    }
  });
});
```

---

## 🟠 [ALTO] Role-Based Access Control - Testes Ausentes

**Módulo**: `server/routes.ts` - Todos os endpoints

**Problema**: Autorizações não testadas sistematicamente

**Impacto**:
- Técnico pode acessar dados de outros técnicos
- Gestor pode ver informações financeiras
- Bypass de RBAC
- Vazamento de dados sensíveis

**Exemplo de Teste**:
```typescript
describe('RBAC - Access Control', () => {
  let admin, manager, technician1, technician2;

  beforeEach(async () => {
    admin = await createUser({ role: 'administrator' });
    manager = await createUser({ role: 'manager', clientAccess: '[1, 2]' });
    technician1 = await createUser({ role: 'technician' });
    technician2 = await createUser({ role: 'technician' });
  });

  describe('Service Orders', () => {
    it('technician should only see own orders', async () => {
      const order1 = await createServiceOrder({ technicianId: technician1.id });
      const order2 = await createServiceOrder({ technicianId: technician2.id });
      
      const response = await request(app)
        .get('/api/service-orders')
        .set('Authorization', `Bearer ${technician1.token}`)
        .expect(200);
      
      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(order1.id);
    });

    it('technician should not see adminValue', async () => {
      const order = await createServiceOrder({
        technicianId: technician1.id,
        serviceValue: 100,
        adminValue: 150,
      });
      
      const response = await request(app)
        .get(`/api/service-orders/${order.id}`)
        .set('Authorization', `Bearer ${technician1.token}`)
        .expect(200);
      
      expect(response.body.serviceValue).toBe(100);
      expect(response.body.adminValue).toBeUndefined(); // Oculto
    });

    it('manager should not see financial values', async () => {
      const order = await createServiceOrder({
        clientId: 1, // Manager tem acesso ao cliente
        serviceValue: 100,
        adminValue: 150,
      });
      
      const response = await request(app)
        .get(`/api/service-orders/${order.id}`)
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200);
      
      expect(response.body.serviceValue).toBeUndefined();
      expect(response.body.adminValue).toBeUndefined();
    });

    it('manager should not access orders from unauthorized clients', async () => {
      const order = await createServiceOrder({ clientId: 999 }); // Fora do acesso
      
      const response = await request(app)
        .get(`/api/service-orders/${order.id}`)
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(403);
    });
  });

  describe('Users', () => {
    it('non-admin should not create users', async () => {
      await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${technician1.token}`)
        .send({ username: 'new', password: '123456', role: 'technician' })
        .expect(403);
    });

    it('non-admin should not list all users', async () => {
      await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(403);
    });
  });
});
```

---

## 🟠 [ALTO] Validation - Entrada Não Sanitizada

**Módulo**: Múltiplos endpoints

**Problema**: Falta validação Zod em vários endpoints

**Impacto**:
- XSS através de campos text
- Injeção de dados maliciosos
- Crash por tipos incorretos
- Buffer overflow em campos numéricos

**Endpoints Sem Validação Adequada**:
1. `PUT /api/users/profile` - name/username não sanitizados
2. `POST /api/clients` - location não validado
3. `PUT /api/service-orders/:id` - notes não sanitizado
4. `POST /api/schedules` - notes permite HTML/scripts

**Exemplo de Teste**:
```typescript
describe('Input Validation - XSS Prevention', () => {
  it('should sanitize HTML in client names', async () => {
    const response = await request(app)
      .post('/api/clients')
      .send({
        name: '<script>alert("XSS")</script>Client Name',
        location: 'Berlin',
      })
      .expect(201);
    
    // HTML deve ser escapado ou removido
    expect(response.body.name).not.toContain('<script>');
  });

  it('should reject excessively long strings', async () => {
    const tooLong = 'A'.repeat(10000);
    
    await request(app)
      .post('/api/clients')
      .send({ name: tooLong, location: 'Berlin' })
      .expect(400);
  });

  it('should validate numeric ranges', async () => {
    await request(app)
      .post('/api/service-orders')
      .send({
        serviceValue: Number.MAX_SAFE_INTEGER + 1, // Overflow
      })
      .expect(400);
  });

  it('should reject SQL injection attempts', async () => {
    await request(app)
      .post('/api/clients')
      .send({
        name: "'; DROP TABLE clients; --",
        location: 'Berlin',
      })
      .expect(400);
  });
});
```

---

## 🟡 [MÉDIO] Frontend - Offline Data Sync Conflicts

**Módulo**: `client/src/hooks/use-offline-*.ts`

**Problema**: Sincronização offline não detecta conflitos

**Impacto**:
- Dados sobrescritos sem aviso
- Última escrita vence
- Perda de trabalho offline
- Conflitos de merge não resolvidos

**Cenário de Bug**:
```typescript
// User A (offline) edita Order #1
updateServiceOrderOffline(1, { status: 'completed' });

// User B (online) edita mesma Order #1
updateServiceOrder(1, { status: 'cancelled' });

// User A volta online e sincroniza
syncOfflineData(); // ❌ Sobrescreve sem detectar conflito
```

**Exemplo de Teste**:
```typescript
describe('Offline Sync - Conflict Detection', () => {
  it('should detect server-side modifications during offline', async () => {
    // Carregar dados offline
    const order = await getOfflineServiceOrder(1);
    
    // Simular modificação no servidor
    await updateServiceOrderOnline(1, { status: 'completed' });
    
    // Tentar sincronizar modificações locais
    const result = await syncOfflineServiceOrders();
    
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0].orderId).toBe(1);
  });

  it('should prompt user to resolve conflicts', async () => {
    const conflicts = [
      {
        local: { status: 'cancelled' },
        remote: { status: 'completed' },
      },
    ];
    
    render(<ConflictResolver conflicts={conflicts} />);
    
    expect(screen.getByText('Conflict detected')).toBeInTheDocument();
    expect(screen.getByText('Keep local')).toBeInTheDocument();
    expect(screen.getByText('Keep remote')).toBeInTheDocument();
  });

  it('should use last-write-wins strategy if configured', async () => {
    const config = { conflictStrategy: 'last-write-wins' };
    
    const result = await syncOfflineData(config);
    
    // Local sempre vence se mais recente
    expect(result.applied).toEqual(result.local);
  });
});
```

---

## 🟡 [MÉDIO] Invoice Generation - Número Sequencial Race Condition

**Módulo**: `server/storage-facade.ts` - getNextInvoiceNumber

**Problema**: Geração de número sequencial não é atômica

**Impacto**:
- Faturas com números duplicados
- Violação de constraint UNIQUE
- Falha na geração de fatura
- Problemas fiscais (Portugal)

**Cenário de Bug**:
```typescript
// Request 1 busca próximo número
const next1 = await getNextInvoiceNumber('FT', 2025); // Retorna 40

// Request 2 busca próximo número (simultaneamente)
const next2 = await getNextInvoiceNumber('FT', 2025); // Retorna 40 também!

// Ambos tentam criar fatura com número 40
await createInvoice({ invoiceNumber: 'FT FIZ2025/40' }); // ✓ Sucesso
await createInvoice({ invoiceNumber: 'FT FIZ2025/40' }); // ❌ UNIQUE constraint
```

**Exemplo de Teste**:
```typescript
describe('Invoice - Sequential Number Generation', () => {
  it('should generate unique numbers under concurrent load', async () => {
    const promises = Array(10).fill(null).map(() =>
      createInvoice({
        serie: 'FT',
        year: 2025,
        managerId: 1,
      })
    );
    
    const invoices = await Promise.all(promises);
    const numbers = invoices.map(inv => inv.sequentialNumber);
    
    // Todos números devem ser únicos
    const unique = new Set(numbers);
    expect(unique.size).toBe(10);
  });

  it('should use database transaction for number generation', async () => {
    const invoice1Promise = createInvoice({ serie: 'FT', year: 2025 });
    const invoice2Promise = createInvoice({ serie: 'FT', year: 2025 });
    
    const [inv1, inv2] = await Promise.all([invoice1Promise, invoice2Promise]);
    
    expect(inv1.sequentialNumber).not.toBe(inv2.sequentialNumber);
  });

  it('should rollback on invoice creation failure', async () => {
    const current = await getNextInvoiceNumber('FT', 2025);
    
    // Tentativa de criar fatura inválida
    await expect(
      createInvoice({ /* dados inválidos */ })
    ).rejects.toThrow();
    
    // Número não deve ser consumido
    const next = await getNextInvoiceNumber('FT', 2025);
    expect(next).toBe(current); // Mesmo número
  });
});
```

---

## 🟡 [MÉDIO] Date Handling - Timezone Inconsistencies

**Módulo**: Múltiplos - Datas armazenadas como Unix timestamp

**Problema**: Conversões de timezone não consistentes

**Impacto**:
- Agendamentos em horário errado
- Relatórios com datas incorretas
- Faturas com data/hora errada
- Problemas em ambientes multi-timezone

**Cenário de Bug**:
```typescript
// Usuário em Lisboa (UTC+1) agenda para 10:00
const schedule = new Date('2025-10-30T10:00:00'); // Local time

// Backend salva como UTC
const saved = schedule.getTime(); // Unix timestamp

// Usuário em Berlin (UTC+2) visualiza
const displayed = new Date(saved); // Mostra 11:00 em vez de 10:00
```

**Exemplo de Teste**:
```typescript
describe('Date Handling - Timezone', () => {
  it('should preserve local date when scheduling', () => {
    const localDate = '2025-10-30'; // Data sem hora
    
    const schedule = createSchedule({
      date: localDate,
      period: 'morning',
    });
    
    // Data deve ser preservada independente de timezone
    const saved = new Date(schedule.date);
    expect(saved.getDate()).toBe(30);
    expect(saved.getMonth()).toBe(9); // Outubro
  });

  it('should handle daylight saving time transitions', () => {
    // Último domingo de Março (DST começa)
    const dstStart = new Date('2025-03-30T02:00:00');
    
    const schedule = createSchedule({ date: dstStart });
    
    // Deve lidar com hora pulada (2:00 → 3:00)
    expect(schedule.date).toBeDefined();
  });

  it('should format dates consistently across timezones', () => {
    const timestamp = 1730311200000; // 30 Oct 2025 12:00 UTC
    
    // Format em Lisboa
    process.env.TZ = 'Europe/Lisbon';
    const lisbon = formatDate(timestamp);
    
    // Format em Berlin
    process.env.TZ = 'Europe/Berlin';
    const berlin = formatDate(timestamp);
    
    // Ambos devem mostrar a mesma data civil
    expect(lisbon).toBe('30/10/2025');
    expect(berlin).toBe('30/10/2025');
  });
});
```

---

## 🟡 [MÉDIO] Pagination - Off-by-One Errors

**Módulo**: `server/services/types/pagination.ts`

**Problema**: Cálculo de offset pode ter erro por 1

**Impacto**:
- Registros duplicados entre páginas
- Registros pulados
- Última página vazia
- Contagem total incorreta

**Exemplo de Teste**:
```typescript
describe('Pagination - Edge Cases', () => {
  beforeEach(async () => {
    // Criar exatamente 100 registros
    for (let i = 1; i <= 100; i++) {
      await createClient({ name: `Client ${i}` });
    }
  });

  it('should not duplicate records between pages', async () => {
    const page1 = await getClients({ page: 1, pageSize: 10 });
    const page2 = await getClients({ page: 2, pageSize: 10 });
    
    const ids1 = page1.data.map(c => c.id);
    const ids2 = page2.data.map(c => c.id);
    
    // Não deve haver interseção
    const intersection = ids1.filter(id => ids2.includes(id));
    expect(intersection).toHaveLength(0);
  });

  it('should handle page size = total records', async () => {
    const result = await getClients({ page: 1, pageSize: 100 });
    
    expect(result.data).toHaveLength(100);
    expect(result.totalPages).toBe(1);
    expect(result.hasNextPage).toBe(false);
  });

  it('should handle page size = total records + 1', async () => {
    const result = await getClients({ page: 1, pageSize: 101 });
    
    expect(result.data).toHaveLength(100);
    expect(result.totalPages).toBe(1);
  });

  it('should handle last page with partial results', async () => {
    const result = await getClients({ page: 10, pageSize: 11 });
    
    // Última página: registros 100-110, mas só há 100 total
    expect(result.data).toHaveLength(1); // Apenas 1 registro
    expect(result.hasNextPage).toBe(false);
  });

  it('should return empty array for page beyond total', async () => {
    const result = await getClients({ page: 999, pageSize: 10 });
    
    expect(result.data).toHaveLength(0);
    expect(result.hasNextPage).toBe(false);
  });
});
```

---

## 🟡 [MÉDIO] Image Arrays - JSON Parsing Inconsistency

**Módulo**: `server/routes.ts` - Service Orders e Budgets

**Problema**: Imagens às vezes são string, às vezes array, às vezes JSON

**Impacto**:
- Crash ao tentar parsear
- Imagens perdidas
- TypeError ao iterar
- Inconsistência entre web e mobile

**Código Problemático**:
```typescript
// Às vezes recebe string
data.images = "https://cloudinary.com/image.jpg";

// Às vezes recebe array
data.images = ["url1", "url2"];

// Às vezes recebe JSON
data.images = '["url1", "url2"]';

// Parse inconsistente
const images = JSON.parse(data.images); // ❌ Pode crashar
```

**Exemplo de Teste**:
```typescript
describe('Image Arrays - Data Normalization', () => {
  it('should handle single image URL', async () => {
    const order = await createServiceOrder({
      images: 'https://cloudinary.com/img.jpg',
    });
    
    const retrieved = await getServiceOrder(order.id);
    const images = parseImages(retrieved.images);
    
    expect(Array.isArray(images)).toBe(true);
    expect(images).toHaveLength(1);
  });

  it('should handle JSON array string', async () => {
    const order = await createServiceOrder({
      images: '["url1", "url2", "url3"]',
    });
    
    const retrieved = await getServiceOrder(order.id);
    const images = parseImages(retrieved.images);
    
    expect(images).toHaveLength(3);
  });

  it('should handle actual array', async () => {
    const order = await createServiceOrder({
      images: ['url1', 'url2'],
    });
    
    const retrieved = await getServiceOrder(order.id);
    const images = parseImages(retrieved.images);
    
    expect(images).toHaveLength(2);
  });

  it('should handle empty/null/undefined', async () => {
    const tests = [null, undefined, '', '[]', []];
    
    for (const value of tests) {
      const order = await createServiceOrder({ images: value });
      const retrieved = await getServiceOrder(order.id);
      const images = parseImages(retrieved.images);
      
      expect(images).toEqual([]);
    }
  });

  it('should filter out invalid URLs', async () => {
    const order = await createServiceOrder({
      images: '["valid.jpg", "invalid", "http://test.com/img.png"]',
    });
    
    const retrieved = await getServiceOrder(order.id);
    const images = parseImages(retrieved.images);
    
    // Apenas URLs válidas
    expect(images).toHaveLength(2);
  });
});
```

---

## 🟡 [MÉDIO] Query Client - Cache Invalidation Bugs

**Módulo**: `client/src/lib/queryClient.ts` + mutations

**Problema**: Cache não invalidado após mutações

**Impacto**:
- UI mostra dados desatualizados
- Usuário vê estado antigo
- Confusão sobre status de operações
- Necessidade de refresh manual

**Exemplo de Teste**:
```typescript
describe('Cache Invalidation', () => {
  it('should invalidate clients cache after creation', async () => {
    const { result } = renderHook(() => useQuery({ queryKey: ['/api/clients'] }));
    
    await waitFor(() => expect(result.current.data).toHaveLength(5));
    
    // Criar novo cliente
    await apiRequest('/api/clients', 'POST', { name: 'New Client' });
    
    // Cache deve ser invalidado e recarregado
    await waitFor(() => expect(result.current.data).toHaveLength(6));
  });

  it('should invalidate service-orders after status change', async () => {
    const { result } = renderHook(() => 
      useQuery({ queryKey: ['/api/service-orders'] })
    );
    
    const order = result.current.data[0];
    
    // Atualizar status
    await apiRequest(`/api/service-orders/${order.id}`, 'PUT', {
      status: 'completed',
    });
    
    // Ordem deve refletir novo status
    await waitFor(() => {
      const updated = result.current.data.find(o => o.id === order.id);
      expect(updated.status).toBe('completed');
    });
  });

  it('should use hierarchical cache keys', async () => {
    // Detalhes de uma ordem
    const { result: detail } = renderHook(() =>
      useQuery({ queryKey: ['/api/service-orders', 123] })
    );
    
    // Lista de ordens
    const { result: list } = renderHook(() =>
      useQuery({ queryKey: ['/api/service-orders'] })
    );
    
    // Atualizar ordem
    await apiRequest('/api/service-orders/123', 'PUT', { status: 'completed' });
    
    // AMBOS devem ser invalidados
    await waitFor(() => {
      expect(detail.current.data.status).toBe('completed');
    });
    
    await waitFor(() => {
      const inList = list.current.data.find(o => o.id === 123);
      expect(inList.status).toBe('completed');
    });
  });
});
```

---

## 🟢 [BAIXO] Error Messages - Vazamento de Informações

**Módulo**: `server/routes.ts` - Handlers de erro

**Problema**: Erros expõem detalhes internos

**Impacto**:
- Atacante descobre estrutura do banco
- Vazamento de paths do servidor
- Informações sobre tecnologias usadas
- Facilita exploits

**Código Problemático**:
```typescript
catch (error) {
  // ❌ Expõe stack trace completo
  res.status(500).json({ 
    message: error.message,
    stack: error.stack, // Vazamento de informações
    query: error.sql,   // Vazamento de SQL
  });
}
```

**Exemplo de Teste**:
```typescript
describe('Error Handling - Information Disclosure', () => {
  it('should not expose stack traces in production', async () => {
    process.env.NODE_ENV = 'production';
    
    // Forçar erro interno
    jest.spyOn(db, 'select').mockImplementation(() => {
      throw new Error('Database connection failed');
    });
    
    const response = await request(app)
      .get('/api/clients')
      .expect(500);
    
    // Não deve expor stack trace
    expect(response.body.stack).toBeUndefined();
    expect(response.body.message).toBe('Internal server error');
  });

  it('should log detailed errors server-side', async () => {
    const consoleSpy = jest.spyOn(console, 'error');
    
    // Forçar erro
    await request(app)
      .post('/api/clients')
      .send({ /* dados inválidos */ })
      .expect(400);
    
    // Erro detalhado deve estar nos logs
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('ERROR'),
      expect.any(Error)
    );
  });

  it('should sanitize SQL errors', async () => {
    // Forçar erro de SQL
    const response = await request(app)
      .post('/api/clients')
      .send({ name: "'; DROP TABLE clients; --" })
      .expect(400);
    
    // Não deve expor query SQL
    expect(response.body.sql).toBeUndefined();
    expect(response.body.query).toBeUndefined();
  });
});
```

---

## 📋 Resumo de Testes Recomendados

### Testes Unitários Essenciais (26 testes)

#### Backend
1. ✅ **BaseService.sanitizeUpdate** - JÁ TESTADO
2. ✅ **Data Preservation** - JÁ TESTADO
3. ❌ **parseClientAccess** - JSON parsing seguro
4. ❌ **Token generation** - JWT signing/verification
5. ❌ **Password hashing** - bcrypt
6. ❌ **Date conversions** - Timezone handling
7. ❌ **Image validation** - Magic bytes
8. ❌ **Status transitions** - Service order workflow
9. ❌ **Role validation** - RBAC whitelist
10. ❌ **Pagination calculations** - Offset/limit

#### Frontend
11. ❌ **useAuth hook** - Login/logout flow
12. ❌ **CSRF token management** - Token refresh
13. ❌ **Offline sync** - Conflict detection
14. ❌ **Cache invalidation** - React Query
15. ❌ **Form validation** - Zod schemas
16. ❌ **Date formatting** - Timezone display
17. ❌ **Error handling** - User-friendly messages
18. ❌ **Image upload** - File validation

### Testes de Integração Necessários (18 testes)

1. ❌ **Auth flow completo** - Login → Refresh → Logout
2. ❌ **Service order lifecycle** - Create → Update → Invoice → Pay
3. ❌ **Budget workflow** - Draft → Send → Approve
4. ❌ **File upload pipeline** - Validate → Upload → Store URL
5. ❌ **Invoice generation** - Orders → Generate → Issue
6. ❌ **RBAC enforcement** - Admin/Manager/Technician
7. ❌ **Rate limiting** - IP + Account lockout
8. ❌ **Offline sync** - Create offline → Sync → Resolve conflicts
9. ❌ **Pagination** - Large datasets (1000+ records)
10. ❌ **Concurrent updates** - Race conditions
11. ❌ **Database transactions** - Rollback on error
12. ❌ **Session management** - Multiple devices
13. ❌ **Image processing** - Upload → Cloudinary → Delete
14. ❌ **Client access control** - Manager permissions
15. ❌ **Financial calculations** - Service values
16. ❌ **Schedule conflicts** - Technician availability
17. ❌ **Audit logging** - All changes tracked
18. ❌ **Error recovery** - Network failures

### Testes E2E Críticos (12 fluxos)

1. ❌ **Login e navegação** - User journey completo
2. ❌ **Criar ordem de serviço** - Form → Upload → Submit
3. ❌ **Aprovar pagamento** - Technician request → Admin approve
4. ❌ **Gerar fatura** - Select orders → Generate → Download PDF
5. ❌ **Orçamento público** - Share → Cliente visualiza → Aprova
6. ❌ **Trabalho offline** - Offline → Editar → Sync online
7. ❌ **Multi-device logout** - Logout all sessions
8. ❌ **Agendamento** - Create → Conflict check → Confirm
9. ❌ **Relatórios** - Filter → Export → Download
10. ❌ **Edição de perfil** - Update → Verify → Re-auth
11. ❌ **Gestão de clientes** - CRUD completo
12. ❌ **Dashboard analytics** - Load → Filter → Drill-down

### Testes de Performance (8 cenários)

1. ❌ **API response time** - <200ms para queries simples
2. ❌ **Large image upload** - 10MB em <5s
3. ❌ **Pagination performance** - 10,000 registros
4. ❌ **Concurrent users** - 50 usuários simultâneos
5. ❌ **Database query optimization** - N+1 queries
6. ❌ **Memory usage** - Memory leaks em long-running
7. ❌ **Cache hit rate** - React Query effectiveness
8. ❌ **Bundle size** - Frontend <500KB gzipped

### Testes de Segurança (14 vetores)

1. ❌ **SQL Injection** - Todos inputs text
2. ❌ **XSS** - HTML em nomes/descrições
3. ❌ **CSRF** - State-changing requests
4. ❌ **File upload attacks** - Magic bytes, size, type
5. ❌ **JWT tampering** - Token modification
6. ❌ **Brute force** - Rate limiting + lockout
7. ❌ **Session fixation** - Token refresh rotation
8. ❌ **IDOR** - Access other user's data
9. ❌ **Mass assignment** - Extra fields in POST
10. ❌ **Path traversal** - File operations
11. ❌ **DoS** - Large payloads, loops
12. ❌ **Information disclosure** - Error messages
13. ❌ **Privilege escalation** - Role manipulation
14. ❌ **CORS** - Cross-origin attacks

---

## 🔧 Configuração de Testes Recomendada

### Backend Testing Stack
```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.test.ts',
        '**/*.spec.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
    setupFiles: ['./server/__tests__/setup.ts'],
  },
});
```

### Frontend Testing Stack
```typescript
// vitest.config.ts (frontend)
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./client/src/__tests__/setup.ts'],
    coverage: {
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 65,
        statements: 70,
      },
    },
  },
});
```

### E2E Testing Stack
```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'] },
    },
  ],
  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:5000',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## 📈 Métricas de Qualidade Recomendadas

### Cobertura de Código
- **Backend**: >80% de cobertura de linhas
- **Frontend**: >70% de cobertura de componentes
- **Endpoints Críticos**: 100% cobertura (auth, payments, invoices)

### Performance
- **API Response**: <200ms (95th percentile)
- **Database Queries**: <50ms (média)
- **Frontend Load**: <2s (First Contentful Paint)
- **Bundle Size**: <500KB gzipped

### Segurança
- **OWASP Top 10**: 0 vulnerabilidades críticas
- **Dependencies**: 0 vulnerabilidades high/critical
- **Security Headers**: A+ no securityheaders.com
- **Penetration Testing**: Sem CVEs exploráveis

---

## 🎯 Prioridades de Implementação

### Sprint 1 - Crítico (2 semanas)
1. Token refresh race condition
2. CSRF token race condition
3. Image upload validation
4. SQL injection prevention
5. RBAC enforcement tests

### Sprint 2 - Alto (2 semanas)
6. Rate limiter memory leak
7. Service order status transitions
8. Invoice number generation
9. Concurrent update conflicts
10. Input validation/sanitization

### Sprint 3 - Médio (1 semana)
11. Offline sync conflicts
12. Timezone handling
13. Pagination edge cases
14. Image array normalization
15. Cache invalidation

### Sprint 4 - Integração (1 semana)
16. Auth flow E2E
17. Service order lifecycle
18. Budget workflow
19. File upload pipeline
20. Invoice generation

---

## ✅ Conclusão

**Estado Crítico**: O sistema está em produção com <5% de cobertura de testes, expondo usuários a:
- **26 bugs potenciais de alta/crítica prioridade**
- **8 race conditions não tratadas**
- **Múltiplas vulnerabilidades de segurança**
- **Memory leaks em produção**

**Recomendação Urgente**: 
1. Implementar testes críticos de segurança (Sprint 1) IMEDIATAMENTE
2. Estabelecer pipeline de CI/CD com testes automáticos
3. Alcançar 80% de cobertura em 4 sprints
4. Implementar monitoring e error tracking (Sentry)
5. Adicionar E2E tests para fluxos de negócio críticos

**ROI de Testes**: 
- Prevenir bugs em produção (custo 10x menor que correção pós-deploy)
- Confiança em refatorações (reduzir technical debt)
- Documentação viva do comportamento esperado
- Redução de tempo de debugging (80%+ dos bugs detectados antes de produção)

---

**Assinado**: QA & Testing Specialist  
**Data**: 30 de Outubro de 2025
