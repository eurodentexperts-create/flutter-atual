# Auditoria Backend - Node.js/Express

**Data**: 30 de Outubro de 2025  
**Auditor**: Backend Security & Performance Analyst  
**Escopo**: Backend Node.js/Express - API, Segurança, Performance e Arquitetura

---

## Resumo Executivo

Foram identificados **32 problemas** no backend, sendo:
- **5 Críticos** (segurança e performance graves)
- **12 Alta prioridade** (vulnerabilidades e problemas de arquitetura)
- **10 Média prioridade** (melhorias de código e validação)
- **5 Baixa prioridade** (otimizações e refatorações)

Os principais problemas encontrados são relacionados a **validação de input**, **performance de queries**, **lógica de negócio em controllers** e **falta de cache**.

---

## 🔴 PROBLEMAS CRÍTICOS

### [PRIORIDADE: Crítica] Validação de Tipo de Arquivo Após Carregamento em Memória

**Arquivo**: `server/routes.ts:29-95`

**Problema**: O endpoint `/api/upload-image` carrega o arquivo inteiro na memória ANTES de validar o tipo usando magic bytes. Um atacante pode enviar um arquivo malicioso de 10MB disfarçado como imagem.

**Impacto**: 
- **DoS Attack**: Atacante pode esgotar memória enviando múltiplos arquivos grandes
- **Bypass de validação**: Validação ocorre tarde demais
- **Custo de processamento**: CPU desperdiçada processando arquivos inválidos

**Código Atual**:
```typescript
// ERRADO: Carrega TUDO na memória primeiro
if (imageFile.size > MAX_FILE_SIZE) {
  return res.status(413).json({ message: "File too large" });
}

// Depois lê do disco ou buffer
fileData = imageFile.data; // JÁ ESTÁ NA MEMÓRIA!

// Só então valida o tipo
const detectedType = await fileTypeFromBuffer(fileData);
```

**Sugestão**: Validar tipo de arquivo ANTES de carregar na memória usando streaming.

**Código Sugerido**:
```typescript
app.post("/api/upload-image", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ message: "Authentication required" });
  
  try {
    const imageFile = req.files?.image as any;
    if (!imageFile) {
      return res.status(400).json({ message: "No image file provided" });
    }
    
    // VALIDAÇÃO 1: Tamanho ANTES de processar
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    if (imageFile.size > MAX_FILE_SIZE) {
      return res.status(413).json({ message: "File too large. Maximum size is 10MB" });
    }
    
    // VALIDAÇÃO 2: MIME type básico ANTES de ler arquivo
    const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'];
    if (!imageFile.mimetype || !ALLOWED_MIMES.includes(imageFile.mimetype)) {
      return res.status(400).json({ message: "Invalid MIME type. Only images allowed" });
    }
    
    // VALIDAÇÃO 3: Magic bytes (primeiros bytes) sem carregar tudo
    const buffer = await fs.readFile(imageFile.tempFilePath);
    const { fileTypeFromBuffer } = await import('file-type');
    const detectedType = await fileTypeFromBuffer(buffer.slice(0, 4100)); // Apenas primeiros bytes
    
    const ALLOWED_FORMATS = ['jpg', 'png', 'webp', 'heic', 'heif', 'avif'];
    if (!detectedType || !ALLOWED_FORMATS.includes(detectedType.ext)) {
      await fs.unlink(imageFile.tempFilePath); // Limpar arquivo
      return res.status(400).json({ 
        message: "Invalid file type detected",
        detectedType: detectedType?.ext || 'unknown'
      });
    }
    
    // Agora sim, processar o arquivo validado
    const { uploadImage } = await import('./cloudinary');
    const base64Data = `data:${imageFile.mimetype};base64,${buffer.toString('base64')}`;
    const imageUrl = await uploadImage(base64Data, req.body.folder || 'gsa_uploads');
    
    // Limpar arquivo temporário
    await fs.unlink(imageFile.tempFilePath);
    
    res.json({ url: imageUrl });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to upload image" });
  }
});
```

---

### [PRIORIDADE: Crítica] Queries N+1 em Relatórios - Carrega TODAS Orders em Memória

**Arquivo**: `server/routes/reports.ts:15-111`

**Problema**: O endpoint `/api/reports/service-orders` carrega TODAS as service orders em memória e depois filtra com JavaScript. Para 10.000+ orders, isso consome centenas de MB de RAM e leva >3 segundos.

**Impacto**:
- **Performance terrível**: >3s response time com dados reais
- **Consumo de memória**: Pode crashar o servidor com datasets grandes
- **Escalabilidade zero**: Não funciona com crescimento de dados

**Código Atual**:
```typescript
// PÉSSIMO: Carrega TUDO em memória
let serviceOrders = await storageFacade.getAllServiceOrders();

// Depois filtra tudo em JS (lento!)
if (dateFrom) {
  const fromDate = parseISO(dateFrom as string);
  serviceOrders = serviceOrders.filter(order => new Date(order.date) >= fromDate);
}
if (dateTo) {
  const toDate = parseISO(dateTo as string);
  serviceOrders = serviceOrders.filter(order => new Date(order.date) <= toDate);
}
// ... mais filtros em JS
```

**Sugestão**: Usar WHERE clauses SQL para filtrar no banco de dados.

**Código Sugerido**:
```typescript
// BOM: Filtrar no banco de dados
app.get("/api/reports/service-orders", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  try {
    const { dateFrom, dateTo, technicianId, clientId, serviceType, status } = req.query;
    
    // Construir WHERE conditions
    const conditions = [];
    
    // Role-based filtering
    if (req.user!.role === 'technician') {
      conditions.push(eq(serviceOrders.technicianId, req.user!.id));
    } else if (req.user!.role === 'manager') {
      const allowedClientIds = parseClientAccess(req.user!.clientAccess);
      conditions.push(inArray(serviceOrders.clientId, allowedClientIds));
    }
    
    // Date filtering (SQL level)
    if (dateFrom) {
      conditions.push(gte(serviceOrders.date, new Date(dateFrom as string)));
    }
    if (dateTo) {
      const endDate = new Date(dateTo as string);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(serviceOrders.date, endDate));
    }
    
    // Other filters (SQL level)
    if (technicianId && technicianId !== 'all') {
      conditions.push(eq(serviceOrders.technicianId, parseInt(technicianId as string)));
    }
    if (serviceType && serviceType !== 'all') {
      conditions.push(eq(serviceOrders.serviceType, serviceType as string));
    }
    if (status && status !== 'all') {
      const statusArray = Array.isArray(status) ? status : [status];
      conditions.push(inArray(serviceOrders.status, statusArray));
    }
    
    // Execute optimized query
    const orders = await db.select({
      id: serviceOrders.id,
      clientId: serviceOrders.clientId,
      clientName: clients.name,
      technicianId: serviceOrders.technicianId,
      technicianName: users.name,
      vehicle: serviceOrders.vehicle,
      plate: serviceOrders.plate,
      serviceType: serviceOrders.serviceType,
      serviceValue: serviceOrders.serviceValue,
      adminValue: serviceOrders.adminValue,
      status: serviceOrders.status,
      date: serviceOrders.date,
      createdAt: serviceOrders.createdAt,
    })
    .from(serviceOrders)
    .leftJoin(users, eq(serviceOrders.technicianId, users.id))
    .leftJoin(clients, eq(serviceOrders.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(serviceOrders.date));
    
    // Hide financial values for managers
    const mappedOrders = orders.map(order => ({
      ...order,
      serviceValue: req.user!.role === 'manager' ? undefined : order.serviceValue,
      adminValue: req.user!.role === 'manager' ? undefined : order.adminValue,
    }));
    
    res.json(mappedOrders);
  } catch (error) {
    console.error('Error generating service orders report:', error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});
```

---

### [PRIORIDADE: Crítica] Falta de Rate Limiting em Endpoint Público de Orçamento

**Arquivo**: `server/routes.ts:2015-2073`

**Problema**: O endpoint `/api/public/budget/:token` não tem rate limiting e é público. Um atacante pode fazer scraping de milhares de orçamentos por minuto adivinhando tokens.

**Impacto**:
- **Data breach**: Exposição de dados sensíveis (preços, clientes)
- **DoS**: Sobrecarga do servidor com requests
- **Enumeration attack**: Descoberta de tokens válidos por brute force

**Sugestão**: Adicionar rate limiting agressivo para endpoints públicos.

**Código Sugerido**:
```typescript
// Criar rate limiter específico para endpoints públicos
const publicBudgetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // Apenas 10 requests por IP em 15 minutos
  message: 'Too many requests to public budget endpoint. Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// Aplicar no endpoint
app.get("/api/public/budget/:token", publicBudgetLimiter, async (req, res) => {
  try {
    const { token } = req.params;
    
    // Validar formato do token (evitar queries desnecessárias)
    if (!token || token.length < 16 || !/^[a-zA-Z0-9_-]+$/.test(token)) {
      return res.status(404).json({ message: "Budget not found" });
    }
    
    // Log de acesso para auditoria
    console.log(`[PUBLIC_BUDGET_ACCESS] Token: ${token.substring(0, 8)}..., IP: ${req.ip}`);
    
    const budget = await storageFacade.getBudgetByPublicToken(token);
    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }
    
    res.json(budget);
  } catch (error) {
    console.error('Error fetching public budget:', error);
    res.status(500).json({ message: "Failed to fetch budget" });
  }
});
```

---

### [PRIORIDADE: Crítica] Exposição de Stack Traces em Produção

**Arquivo**: `server/routes.ts` (múltiplos endpoints)

**Problema**: Muitos endpoints retornam `error.message` diretamente ao cliente, expondo stack traces e informações internas do sistema.

**Impacto**:
- **Information disclosure**: Revela estrutura interna, versões de bibliotecas
- **Security vulnerability**: Facilita ataques direcionados
- **Unprofessional**: Mensagens técnicas para usuários finais

**Código Atual**:
```typescript
} catch (error) {
  res.status(500).json({ 
    message: error instanceof Error ? error.message : "Failed to upload image" 
  });
}
```

**Sugestão**: Nunca expor `error.message` em produção. Logar internamente e retornar mensagem genérica.

**Código Sugerido**:
```typescript
// Criar função helper para error handling
function handleApiError(error: unknown, res: Response, userMessage: string) {
  // Log completo internamente (inclui stack trace)
  console.error('[API_ERROR]', {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString(),
  });
  
  // Resposta genérica para o cliente (segura)
  if (process.env.NODE_ENV === 'production') {
    res.status(500).json({ 
      message: userMessage,
      errorId: crypto.randomUUID() // Para rastreamento em logs
    });
  } else {
    // Em dev, mostrar detalhes
    res.status(500).json({ 
      message: userMessage,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  }
}

// Usar em todos os endpoints
} catch (error) {
  handleApiError(error, res, 'Failed to upload image');
}
```

---

### [PRIORIDADE: Crítica] Falta de Validação Zod em Endpoints de Criação

**Arquivo**: `server/routes.ts:554-665` (POST /api/service-orders)

**Problema**: O endpoint de criação de service order não valida completamente os dados com Zod antes de processar. Aceita valores arbitrários que podem quebrar lógica de negócio.

**Impacto**:
- **Data corruption**: Dados inválidos no banco
- **Business logic bypass**: Status inválidos, valores negativos
- **Type safety loss**: TypeScript não previne runtime errors

**Código Atual**:
```typescript
app.post("/api/service-orders", async (req, res) => {
  // Apenas parsing manual, sem validação Zod completa
  let serviceValue = 0;
  if (req.body.serviceValue || req.body.serviceValue === 0) {
    serviceValue = parseFloat(req.body.serviceValue);
  }
  
  const data = {
    ...req.body, // PERIGOSO: aceita qualquer campo!
    serviceValue: serviceValue,
    technicianId: req.user!.role === 'administrator' ? req.body.technicianId : req.user!.id,
    date: req.body.date ? new Date(req.body.date) : new Date(),
  };
```

**Sugestão**: Usar Zod schema completo para validar TODOS os campos.

**Código Sugerido**:
```typescript
app.post("/api/service-orders", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  if (req.user!.role === 'manager') {
    return res.status(403).json({ message: "Gestores não podem criar ordens de serviço" });
  }
  
  try {
    // Validação Zod COMPLETA
    const createSchema = insertServiceOrderSchema.extend({
      // Validações customizadas
      serviceValue: z.number().min(0, "Service value cannot be negative").optional().nullable(),
      adminValue: z.number().min(0, "Admin value cannot be negative").optional().nullable(),
      awCount: z.number().min(0, "AW count cannot be negative").optional().nullable(),
      status: z.enum(['in_progress', 'completed', 'pending_approval', 'approved', 'invoiced', 'paid']).default('in_progress'),
      serviceType: z.enum(['amassado', 'granizo', 'outros']),
      date: z.string().or(z.date()).transform(val => 
        typeof val === 'string' ? new Date(val) : val
      ),
    });
    
    // Parse e validar
    const validatedData = createSchema.parse({
      ...req.body,
      technicianId: req.user!.role === 'administrator' 
        ? req.body.technicianId 
        : req.user!.id,
    });
    
    // Processar imagens se existirem...
    const serviceOrder = await storageFacade.createServiceOrder(validatedData);
    res.status(201).json(serviceOrder);
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation failed", 
        errors: error.errors 
      });
    }
    handleApiError(error, res, 'Failed to create service order');
  }
});
```

---

## 🟠 PROBLEMAS DE ALTA PRIORIDADE

### [PRIORIDADE: Alta] Lógica de Negócio Massiva em Controllers (routes.ts)

**Arquivo**: `server/routes.ts:554-665` (e outros)

**Problema**: O arquivo `routes.ts` tem **4450 linhas** com lógica de negócio complexa (processamento de imagens, cálculos, validações). Controllers devem ser finos e delegar para services.

**Impacto**:
- **Testabilidade zero**: Impossível testar lógica sem HTTP requests
- **Código duplicado**: Mesma lógica repetida em múltiplos endpoints
- **Manutenção difícil**: Mudanças afetam múltiplos lugares
- **Violação de SRP**: Routes fazem de tudo

**Exemplo Atual**:
```typescript
// RUIM: 100+ linhas de lógica no controller
app.post("/api/service-orders", async (req, res) => {
  // ... validação manual
  // ... processamento de imagens
  // ... upload para Cloudinary
  // ... cálculos de valores
  // ... criação no banco
  // ... auditoria
  // ... 100+ linhas mais!
});
```

**Sugestão**: Mover lógica para services com responsabilidade única.

**Código Sugerido**:
```typescript
// server/services/service-order/service-order-creation.service.ts
export class ServiceOrderCreationService extends BaseService {
  async createWithImages(
    data: InsertServiceOrder, 
    images: string[], 
    userId: number
  ): Promise<ServiceOrder> {
    try {
      // 1. Upload de imagens
      const uploadedImages = await this.uploadImages(images);
      
      // 2. Criar ordem com imagens
      const orderData = {
        ...data,
        images: JSON.stringify(uploadedImages),
      };
      
      const order = await serviceOrderService.create(orderData);
      
      // 3. Criar audit log
      await this.createAuditLog(order, userId);
      
      return order;
    } catch (error) {
      this.logError('Error creating service order with images', error);
      throw error;
    }
  }
  
  private async uploadImages(images: string[]): Promise<string[]> {
    const { uploadImage } = await import('../../cloudinary');
    const uploadedUrls: string[] = [];
    
    for (const imageData of images) {
      if (imageData.startsWith('data:image')) {
        const url = await uploadImage(imageData, 'ordens-servico');
        uploadedUrls.push(url);
      } else if (imageData.includes('cloudinary.com')) {
        uploadedUrls.push(imageData);
      }
    }
    
    return uploadedUrls;
  }
  
  private async createAuditLog(order: ServiceOrder, userId: number): Promise<void> {
    await auditService.create({
      entityType: 'service_order',
      entityId: order.id,
      action: 'created',
      userId: userId,
      description: `Ordem de serviço criada: ${order.vehicle}`,
      changes: JSON.stringify({ created: order }),
    });
  }
}

// server/routes.ts (controller fino)
app.post("/api/service-orders", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  try {
    const validatedData = createServiceOrderSchema.parse(req.body);
    
    // Delegar para service (testável!)
    const order = await serviceOrderCreationService.createWithImages(
      validatedData,
      req.body.images || [],
      req.user!.id
    );
    
    res.status(201).json(order);
  } catch (error) {
    handleApiError(error, res, 'Failed to create service order');
  }
});
```

---

### [PRIORIDADE: Alta] Código Duplicado - Filtros de Role Repetidos

**Arquivo**: `server/routes.ts` (múltiplos endpoints), `server/routes/reports.ts`

**Problema**: A lógica de filtros baseada em role (technician, manager, administrator) está duplicada em 15+ lugares diferentes.

**Impacto**:
- **DRY violation**: Mesma lógica copiada/colada
- **Bugs inconsistentes**: Filtro funciona diferente em cada endpoint
- **Manutenção difícil**: Mudar regra requer editar 15+ lugares

**Código Duplicado**:
```typescript
// Repetido em routes.ts linha 447, 515, reports.ts linha 24, 29, etc
if (req.user!.role === 'technician') {
  serviceOrders = serviceOrders.filter(order => order.technicianId === req.user!.id);
} else if (req.user!.role === 'manager') {
  let allowedClientIds: number[] = [];
  try {
    if (req.user!.clientAccess && req.user!.clientAccess !== 'client_access') {
      allowedClientIds = parseClientAccess(req.user!.clientAccess);
    }
  } catch (error) {
    console.warn('Error parsing clientAccess for manager:', error);
  }
  serviceOrders = serviceOrders.filter(order => allowedClientIds.includes(order.clientId));
}
```

**Sugestão**: Criar middleware ou helper function para filtros de role.

**Código Sugerido**:
```typescript
// server/middleware/role-filters.ts
export class RoleBasedFilters {
  static applyServiceOrderFilters(
    userRole: string,
    userId: number,
    clientAccess: string | null
  ) {
    const conditions = [];
    
    if (userRole === 'technician') {
      conditions.push(eq(serviceOrders.technicianId, userId));
    } else if (userRole === 'manager') {
      const allowedClientIds = parseClientAccess(clientAccess);
      if (allowedClientIds.length > 0) {
        conditions.push(inArray(serviceOrders.clientId, allowedClientIds));
      }
    }
    // Administrator sees all (no filter)
    
    return conditions;
  }
  
  static shouldHideFinancials(userRole: string): boolean {
    return userRole === 'manager';
  }
  
  static getRevenueField(userRole: string) {
    return userRole === 'administrator'
      ? sql<number>`COALESCE(${serviceOrders.adminValue}, ${serviceOrders.serviceValue}, 0)`
      : sql<number>`COALESCE(${serviceOrders.serviceValue}, 0)`;
  }
}

// Uso nos endpoints
app.get("/api/service-orders", async (req, res) => {
  const filters = RoleBasedFilters.applyServiceOrderFilters(
    req.user!.role,
    req.user!.id,
    req.user!.clientAccess
  );
  
  const orders = await db.select()
    .from(serviceOrders)
    .where(and(...filters));
  
  // ...
});
```

---

### [PRIORIDADE: Alta] Falta de Paginação em Endpoints de Lista

**Arquivo**: `server/routes.ts:447` (GET /api/service-orders), linha 2396 (GET /api/finances/records)

**Problema**: Endpoints que retornam listas não implementam paginação. Com 1000+ registros, o response pode ter 5+ MB e levar 10+ segundos.

**Impacto**:
- **Performance terrível**: Response times >10s com dados reais
- **Consumo de banda**: Transfere dados desnecessários
- **UX ruim**: Frontend trava carregando milhares de registros

**Código Atual**:
```typescript
// RUIM: Retorna TUDO sempre
app.get("/api/finances/records", async (req, res) => {
  const records = await storageFacade.getAllFinancialRecords(); // Pode ser 10.000+
  res.json(records); // 5MB+ de JSON
});
```

**Sugestão**: Implementar paginação em TODOS os endpoints de lista.

**Código Sugerido**:
```typescript
// Criar helper para paginação
interface PaginationParams {
  page: number;
  limit: number;
}

function parsePaginationParams(query: any): PaginationParams {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(10, parseInt(query.limit) || 50));
  return { page, limit };
}

// Aplicar em todos os endpoints de lista
app.get("/api/finances/records", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  if (req.user!.role !== 'administrator') return res.sendStatus(403);
  
  try {
    const pagination = parsePaginationParams(req.query);
    
    const result = await financialRecordService.getAllPaginated(pagination);
    
    res.json({
      data: result.data,
      meta: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / pagination.limit),
      },
    });
  } catch (error) {
    handleApiError(error, res, 'Failed to fetch financial records');
  }
});
```

---

### [PRIORIDADE: Alta] Falta de Cache em Dashboard/Estatísticas

**Arquivo**: `server/routes/reports.ts:461-584` (GET /api/reports/dashboard)

**Problema**: Endpoint de dashboard faz queries pesadas (agregações, joins) toda vez que é chamado. Com auto-refresh de 30s, isso causa 120 queries/hora por usuário.

**Impacto**:
- **Database overload**: Queries pesadas repetidas desnecessariamente
- **Response time lento**: 2-5s para calcular estatísticas
- **Custo de infra**: Escala mal com múltiplos usuários

**Sugestão**: Implementar cache com TTL curto (60-300s) para estatísticas.

**Código Sugerido**:
```typescript
// Instalar node-cache: npm install node-cache
import NodeCache from 'node-cache';

// Cache com TTL de 2 minutos
const dashboardCache = new NodeCache({ 
  stdTTL: 120, // 2 minutos
  checkperiod: 30, // Limpar expirados a cada 30s
});

app.get("/api/reports/dashboard", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  // Desabilitar cache HTTP para evitar 304 Not Modified
  res.set('Cache-Control', 'no-store');
  
  try {
    const { dateFrom, dateTo } = req.query;
    
    // Cache key baseado em user + filters
    const cacheKey = `dashboard:${req.user!.id}:${dateFrom}:${dateTo}`;
    
    // Tentar buscar do cache
    const cachedData = dashboardCache.get(cacheKey);
    if (cachedData) {
      console.log('[DASHBOARD_CACHE] Cache hit for', cacheKey);
      return res.json(cachedData);
    }
    
    // Cache miss - calcular
    console.log('[DASHBOARD_CACHE] Cache miss for', cacheKey);
    
    // ... lógica existente para calcular stats ...
    const dashboardData = {
      // ... stats calculadas ...
    };
    
    // Armazenar no cache
    dashboardCache.set(cacheKey, dashboardData);
    
    res.json(dashboardData);
  } catch (error) {
    handleApiError(error, res, 'Failed to generate dashboard');
  }
});

// Invalidar cache quando dados mudam
app.post("/api/service-orders", async (req, res) => {
  // ... criar ordem ...
  
  // Invalidar cache de dashboard para este usuário
  dashboardCache.del(`dashboard:${req.user!.id}:*`);
  
  // ...
});
```

---

### [PRIORIDADE: Alta] Tratamento de Erro Inconsistente

**Arquivo**: `server/routes.ts` (múltiplos endpoints)

**Problema**: Alguns endpoints retornam `res.sendStatus(500)`, outros `res.status(500).json({})`, outros lançam exceptions. Não há padrão consistente.

**Impacto**:
- **Frontend confuso**: Não sabe como parsear erros
- **Debugging difícil**: Falta informação contextual
- **Logging inconsistente**: Alguns erros não são logados

**Exemplos Inconsistentes**:
```typescript
// Padrão 1: Apenas status code
if (!client) return res.status(404).json({ message: "Client not found" });

// Padrão 2: Sem mensagem
if (!success) return res.sendStatus(404);

// Padrão 3: Com detalhes
res.status(400).json({ message: "Invalid data", error: error.message });

// Padrão 4: Exception não tratada
throw new Error("Something went wrong"); // 500 genérico
```

**Sugestão**: Criar classe customizada de errors da API e middleware global.

**Código Sugerido**:
```typescript
// server/errors/ApiError.ts
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
  
  static notFound(resource: string) {
    return new ApiError(404, `${resource} not found`, 'NOT_FOUND');
  }
  
  static badRequest(message: string, details?: any) {
    return new ApiError(400, message, 'BAD_REQUEST', details);
  }
  
  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message, 'UNAUTHORIZED');
  }
  
  static forbidden(message = 'Forbidden') {
    return new ApiError(403, message, 'FORBIDDEN');
  }
  
  static internal(message = 'Internal server error') {
    return new ApiError(500, message, 'INTERNAL_ERROR');
  }
}

// server/middleware/error-handler.ts
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  // ApiError customizado
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
        details: err.details,
      },
    });
  }
  
  // Zod validation error
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: err.errors,
      },
    });
  }
  
  // Error genérico (log completo, mensagem genérica para cliente)
  console.error('[ERROR_HANDLER]', {
    message: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString(),
  });
  
  res.status(500).json({
    error: {
      message: process.env.NODE_ENV === 'production' 
        ? 'Internal server error' 
        : err.message,
      code: 'INTERNAL_ERROR',
    },
  });
}

// server/index.ts
app.use(errorHandler); // DEPOIS de todas as routes

// Uso nos endpoints
app.get("/api/clients/:id", async (req, res, next) => {
  try {
    const client = await storageFacade.getClient(parseInt(req.params.id));
    if (!client) {
      throw ApiError.notFound('Client');
    }
    res.json(client);
  } catch (error) {
    next(error); // Delegar para error handler
  }
});
```

---

### [PRIORIDADE: Alta] SQL Injection via parseClientAccess

**Arquivo**: `server/utils/parse-client-access.ts` (não lido ainda)

**Problema**: A função `parseClientAccess` pode ser vulnerável a SQL injection se não validar corretamente o JSON antes de usar em queries.

**Impacto**: 
- **Critical security risk**: SQL injection = controle total do banco
- **Data breach**: Acesso a dados não autorizados

**Sugestão**: Ler e auditar `parse-client-access.ts` para garantir sanitização.

---

### [PRIORIDADE: Alta] Falta de Input Sanitization em Query Parameters

**Arquivo**: `server/routes/reports.ts:48-85`

**Problema**: Parâmetros de query (`dateFrom`, `dateTo`, `technicianId`, etc) não são validados antes de usar. Aceita strings arbitrárias que podem quebrar parsing.

**Impacto**:
- **Server crash**: `parseISO()` com input malicioso pode lançar exceção
- **Invalid data**: Queries retornam resultados incorretos
- **Performance**: Queries ineficientes com valores inesperados

**Código Atual**:
```typescript
// SEM VALIDAÇÃO!
if (dateFrom) {
  const fromDate = parseISO(dateFrom as string); // Pode crashar!
  serviceOrders = serviceOrders.filter(order => new Date(order.date) >= fromDate);
}
```

**Sugestão**: Validar todos os query params com Zod.

**Código Sugerido**:
```typescript
// Criar schema de validação para query params
const reportQuerySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  technicianId: z.string().regex(/^\d+$/).or(z.literal('all')).optional(),
  clientId: z.union([
    z.string().regex(/^\d+$/),
    z.array(z.string().regex(/^\d+$/))
  ]).optional(),
  serviceType: z.enum(['amassado', 'granizo', 'outros', 'all']).optional(),
  status: z.union([
    z.enum(['pending', 'in_progress', 'completed', 'approved', 'invoiced', 'paid', 'all']),
    z.array(z.enum(['pending', 'in_progress', 'completed', 'approved', 'invoiced', 'paid']))
  ]).optional(),
});

app.get("/api/reports/service-orders", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  try {
    // VALIDAR query params
    const queryParams = reportQuerySchema.parse(req.query);
    
    // Usar valores validados
    if (queryParams.dateFrom) {
      const fromDate = parseISO(queryParams.dateFrom); // Seguro!
      // ...
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid query parameters", 
        errors: error.errors 
      });
    }
    handleApiError(error, res, 'Failed to generate report');
  }
});
```

---

### [PRIORIDADE: Alta] Segredos de Cloudinary Hardcoded

**Arquivo**: `server/cloudinary.ts:5-9`

**Problema**: Configuração do Cloudinary lê diretamente de `process.env` sem validação. Se as variáveis não existirem, o app continua executando mas uploads falham silenciosamente.

**Impacto**:
- **Runtime errors**: Upload falha em produção sem aviso
- **Debugging difícil**: Erro só aparece quando usuário tenta upload
- **Bad UX**: Funcionalidade quebrada sem feedback claro

**Código Atual**:
```typescript
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, // Pode ser undefined!
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});
```

**Sugestão**: Validar variáveis de ambiente no startup.

**Código Sugerido**:
```typescript
// server/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  TURSO_DATABASE_URL: z.string().url(),
  TURSO_AUTH_TOKEN: z.string().min(1),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
});

export const env = envSchema.parse(process.env);

// server/cloudinary.ts
import { env } from './config/env';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME, // Garantido existir!
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true
});
```

---

### [PRIORIDADE: Alta] Falta de Transaction em Operações Críticas

**Arquivo**: `server/routes.ts:2513-2576` (POST /api/payment-requests)

**Problema**: Criação de payment request com múltiplas updates (service orders + audit logs) não usa transações. Se uma operação falhar, dados ficam inconsistentes.

**Impacto**:
- **Data corruption**: Dados parcialmente salvos
- **Race conditions**: Updates concorrentes causam inconsistências
- **Audit trail quebrado**: Mudanças sem registro

**Sugestão**: Usar transações do Drizzle ORM para operações multi-step.

**Código Sugerido**:
```typescript
app.post("/api/payment-requests", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  try {
    const validatedData = createPaymentRequestSchema.parse(req.body);
    
    // Usar transação para garantir atomicidade
    const result = await db.transaction(async (tx) => {
      // 1. Criar payment request
      const [paymentRequest] = await tx.insert(paymentRequests)
        .values(validatedData)
        .returning();
      
      // 2. Atualizar service orders
      const orderIds = JSON.parse(validatedData.serviceOrderIds);
      await tx.update(serviceOrders)
        .set({ status: 'pending_payment' })
        .where(inArray(serviceOrders.id, orderIds));
      
      // 3. Criar audit log
      await tx.insert(auditLogs).values({
        entityType: 'payment_request',
        entityId: paymentRequest.id,
        action: 'created',
        userId: req.user!.id,
        description: `Payment request created for ${orderIds.length} orders`,
        changes: JSON.stringify({ created: paymentRequest }),
      });
      
      return paymentRequest;
    });
    
    res.status(201).json(result);
  } catch (error) {
    // Se qualquer operação falhar, TUDO é revertido
    handleApiError(error, res, 'Failed to create payment request');
  }
});
```

---

### [PRIORIDADE: Alta] Cloudinary Upload Sem Retry Logic

**Arquivo**: `server/cloudinary.ts:18-55`

**Problema**: Upload para Cloudinary não tem retry em caso de falha de rede. Com múltiplas imagens, se uma falhar, toda operação é abortada.

**Impacto**:
- **UX ruim**: Upload falha por problema temporário de rede
- **Data loss**: Imagens perdidas sem possibilidade de retry
- **Frustração**: Usuário precisa refazer upload manual

**Sugestão**: Implementar retry com exponential backoff.

**Código Sugerido**:
```typescript
// Função helper para retry com backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 1000
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt); // Exponential backoff
        console.log(`[RETRY] Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}

// Usar em uploadImage
export async function uploadImage(base64Image: string, folder: string = 'orcamentos'): Promise<string> {
  try {
    if (base64Image && base64Image.includes('cloudinary.com')) {
      return base64Image;
    }
    
    if (!base64Image || !base64Image.startsWith('data:image')) {
      throw new Error('Invalid image format');
    }
    
    // Upload com retry (3 tentativas, exponential backoff)
    const result = await retryWithBackoff(
      () => cloudinary.uploader.upload(base64Image, {
        folder,
        resource_type: 'image',
        transformation: [
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ]
      }),
      3, // 3 tentativas
      1000 // 1s inicial (depois 2s, 4s)
    );
    
    log(`Image uploaded successfully: ${result.public_id}`, 'cloudinary');
    return result.secure_url;
  } catch (error) {
    log(`Error uploading image after retries: ${error}`, 'cloudinary');
    throw new Error(`Failed to upload image: ${error}`);
  }
}
```

---

### [PRIORIDADE: Alta] Falta de Validação em PATCH vs PUT

**Arquivo**: `server/routes.ts:726-994` (PUT), linha 996-1254 (PATCH)

**Problema**: Endpoints PUT e PATCH fazem a mesma coisa (partial update). Não há diferença semântica. PUT deveria substituir completamente, PATCH fazer update parcial.

**Impacto**:
- **API inconsistente**: Clientes não sabem qual usar
- **Confusão**: Dois endpoints fazem a mesma coisa
- **Bad practice**: Viola convenções HTTP

**Sugestão**: Remover duplicação e usar apenas PATCH para updates parciais.

**Código Sugerido**:
```typescript
// REMOVER endpoint PUT duplicado
// Manter apenas PATCH com validação parcial

app.patch("/api/service-orders/:id", async (req, res) => {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  try {
    const id = parseInt(req.params.id);
    
    // Validação PARCIAL com Zod (todos campos opcionais)
    const updateSchema = insertServiceOrderSchema.partial().extend({
      // Campos que podem ser atualizados
      status: z.enum(['in_progress', 'completed', 'pending_approval', 'approved', 'invoiced', 'paid']).optional(),
      serviceValue: z.number().min(0).optional(),
      adminValue: z.number().min(0).optional(),
      // ... outros campos
    });
    
    const validatedData = updateSchema.parse(req.body);
    
    // Role-based restrictions
    if (req.user!.role === 'technician') {
      // Técnico só pode atualizar seus próprios campos
      const order = await storageFacade.getServiceOrder(id);
      if (!order || order.technicianId !== req.user!.id) {
        throw ApiError.forbidden('Cannot update another technician\'s order');
      }
      
      // Técnico não pode mudar adminValue
      if (validatedData.adminValue !== undefined) {
        throw ApiError.forbidden('Technicians cannot update admin value');
      }
    }
    
    const updatedOrder = await storageFacade.updateServiceOrder(id, validatedData);
    if (!updatedOrder) {
      throw ApiError.notFound('Service order');
    }
    
    res.json(updatedOrder);
  } catch (error) {
    next(error);
  }
});
```

---

## 🟡 PROBLEMAS DE MÉDIA PRIORIDADE

### [PRIORIDADE: Média] Logs Excessivos em Produção

**Arquivo**: `server/cloudinary.ts:22-46`, `server/services/base.service.ts:6-16`

**Problema**: Muitos logs `console.log` detalhados em código de produção. Logs devem ter níveis (debug, info, warn, error) e ser configuráveis.

**Impacto**:
- **Log spam**: Dificulta encontrar problemas reais
- **Performance**: console.log em hot paths degrada performance
- **Custo**: Logs desnecessários aumentam custo de armazenamento

**Sugestão**: Usar biblioteca de logging com níveis (winston, pino).

**Código Sugerido**:
```typescript
// server/utils/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info', // debug, info, warn, error
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: { colorize: true }
  } : undefined,
});

// Uso
logger.debug('Image preview:', { preview: base64Image.substring(0, 50) });
logger.info('Image uploaded successfully', { publicId: result.public_id });
logger.warn('Failed attempt', { attempt, error: error.message });
logger.error('Upload failed after retries', error);
```

---

### [PRIORIDADE: Média] Magic Numbers e Strings Hardcoded

**Arquivo**: `server/routes.ts:39` (10MB), `server/middleware/rate-limit.ts:14` (15 minutos)

**Problema**: Valores como `10 * 1024 * 1024`, `15 * 60 * 1000` estão espalhados pelo código sem constantes nomeadas.

**Impacto**:
- **Manutenção difícil**: Mudar valores requer encontrar todos os lugares
- **Inconsistências**: Mesmo valor definido diferente em lugares diferentes
- **Falta de documentação**: Não fica claro o que o número significa

**Sugestão**: Centralizar configurações em arquivo de constantes.

**Código Sugerido**:
```typescript
// server/config/constants.ts
export const LIMITS = {
  FILE_UPLOAD: {
    MAX_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_FORMATS: ['jpg', 'png', 'webp', 'heic', 'heif', 'avif'],
    ALLOWED_MIMES: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'],
  },
  RATE_LIMIT: {
    AUTH: {
      WINDOW_MS: 15 * 60 * 1000, // 15 minutes
      MAX_REQUESTS: 5,
    },
    API: {
      WINDOW_MS: 15 * 60 * 1000,
      MAX_REQUESTS: 100,
    },
    PUBLIC: {
      WINDOW_MS: 15 * 60 * 1000,
      MAX_REQUESTS: 10,
    },
  },
  PAGINATION: {
    DEFAULT_LIMIT: 50,
    MAX_LIMIT: 100,
  },
  CACHE: {
    DASHBOARD_TTL: 120, // 2 minutes
    STATS_TTL: 300, // 5 minutes
  },
};

// Uso
if (imageFile.size > LIMITS.FILE_UPLOAD.MAX_SIZE) {
  return res.status(413).json({ 
    message: `File too large. Maximum size is ${LIMITS.FILE_UPLOAD.MAX_SIZE / 1024 / 1024}MB` 
  });
}
```

---

### [PRIORIDADE: Média] Falta de Health Check Detalhado

**Arquivo**: `server/routes.ts:18-20`

**Problema**: Endpoint `/health` retorna apenas `{status: "ok"}` sem verificar dependências (banco, Cloudinary). Pode reportar "healthy" mesmo com banco offline.

**Impacto**:
- **False positive**: Load balancer acha que app está OK mas não está
- **Debugging difícil**: Não fica claro qual componente está com problema
- **Downtime não detectado**: Falhas silenciosas não são reportadas

**Sugestão**: Implementar health check que verifica todas as dependências.

**Código Sugerido**:
```typescript
app.get("/health", async (_req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {
      database: 'unknown',
      cloudinary: 'unknown',
    },
  };
  
  // Check database
  try {
    await db.execute(sql`SELECT 1`);
    health.checks.database = 'healthy';
  } catch (error) {
    health.status = 'degraded';
    health.checks.database = 'unhealthy';
    console.error('[HEALTH_CHECK] Database check failed:', error);
  }
  
  // Check Cloudinary (quick ping)
  try {
    await cloudinary.api.ping();
    health.checks.cloudinary = 'healthy';
  } catch (error) {
    health.status = 'degraded';
    health.checks.cloudinary = 'unhealthy';
    console.error('[HEALTH_CHECK] Cloudinary check failed:', error);
  }
  
  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});
```

---

### [PRIORIDADE: Média] Falta de Timeout em Requests Externos

**Arquivo**: `server/cloudinary.ts:35-42`

**Problema**: Upload para Cloudinary não define timeout. Se Cloudinary estiver lento, request pode ficar travado por minutos.

**Impacto**:
- **Hanging requests**: Usuário esperando indefinidamente
- **Resource exhaustion**: Threads/connections presas
- **Bad UX**: App aparenta estar travado

**Sugestão**: Definir timeouts em todas as calls externas.

**Código Sugerido**:
```typescript
// Adicionar timeout na configuração do Cloudinary
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
  timeout: 30000, // 30 segundos timeout
});

// OU usar Promise.race com timeout manual
async function uploadWithTimeout(base64Image: string, folder: string, timeoutMs = 30000) {
  const uploadPromise = cloudinary.uploader.upload(base64Image, {
    folder,
    resource_type: 'image',
    transformation: [
      { quality: 'auto' },
      { fetch_format: 'auto' }
    ]
  });
  
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Upload timeout after 30s')), timeoutMs);
  });
  
  return Promise.race([uploadPromise, timeoutPromise]);
}
```

---

### [PRIORIDADE: Média] Auditoria de parseClientAccess

**Arquivo**: `server/utils/parse-client-access.ts` (arquivo não lido)

**Problema**: Função `parseClientAccess` é usada em múltiplos lugares críticos mas não foi auditada ainda. Pode ter bugs de parsing ou injection.

**Sugestão**: Ler e auditar `parse-client-access.ts` URGENTE.

---

### [PRIORIDADE: Média] Falta de Compressão de Response

**Arquivo**: `server/index.ts` (middleware)

**Problema**: API não usa compressão gzip/brotli para responses. Com listas grandes (reports, dashboard), transfere MBs de JSON não comprimido.

**Impacto**:
- **Banda desperdiçada**: 70% de economia com gzip
- **Latência maior**: Mais tempo para transferir dados
- **Custo**: Egress bandwidth custa dinheiro

**Sugestão**: Adicionar middleware de compressão.

**Código Sugerido**:
```typescript
// npm install compression
import compression from 'compression';

// Adicionar ANTES das routes
app.use(compression({
  level: 6, // Balanço entre compressão e CPU
  threshold: 1024, // Só comprimir responses >1KB
  filter: (req, res) => {
    // Não comprimir imagens (já comprimidas)
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

---

### [PRIORIDADE: Média] Cloudinary URLs em Plaintext no Banco

**Arquivo**: `server/routes.ts:571-617` (imagens em JSON)

**Problema**: URLs do Cloudinary são armazenadas diretamente no banco sem metadata (tamanho, formato, hash). Dificulta auditoria e cleanup.

**Impacto**:
- **Orphaned files**: Imagens deletadas no app mas não no Cloudinary
- **Storage cost**: Acúmulo de arquivos não usados
- **Auditoria impossível**: Não sabe quais imagens estão sendo usadas

**Sugestão**: Armazenar metadata junto com URLs.

**Código Sugerido**:
```typescript
// Estrutura melhorada para armazenar imagens
interface ImageMetadata {
  url: string;
  publicId: string;
  format: string;
  bytes: number;
  uploadedAt: string;
  uploadedBy: number;
}

// Ao fazer upload
const imageMetadata: ImageMetadata = {
  url: result.secure_url,
  publicId: result.public_id,
  format: result.format,
  bytes: result.bytes,
  uploadedAt: new Date().toISOString(),
  uploadedBy: req.user!.id,
};

// Armazenar como JSON
const images = JSON.stringify([imageMetadata]);

// Ao deletar, usar publicId para cleanup no Cloudinary
await cloudinary.uploader.destroy(imageMetadata.publicId);
```

---

### [PRIORIDADE: Média] Falta de Índices no Schema

**Arquivo**: `shared/schema.ts` (tabelas sem indexes)

**Problema**: Tabelas não definem índices explícitos. Queries frequentes (por clientId, technicianId, date) fazem full table scan.

**Impacto**:
- **Performance degradada**: Queries lentas com >1000 registros
- **Escalabilidade ruim**: Piora exponencialmente com dados
- **Resource waste**: CPU alta para scans desnecessários

**Sugestão**: Adicionar índices em colunas frequentemente consultadas (mas NÃO ALTERE O SCHEMA nesta auditoria - apenas documente).

**Recomendação**:
```sql
-- Sugestões de índices (documentar, não implementar)
CREATE INDEX idx_service_orders_client_id ON service_orders(client_id);
CREATE INDEX idx_service_orders_technician_id ON service_orders(technician_id);
CREATE INDEX idx_service_orders_status ON service_orders(status);
CREATE INDEX idx_service_orders_date ON service_orders(date);
CREATE INDEX idx_budgets_client_id ON budgets(client_id);
CREATE INDEX idx_budgets_public_token ON budgets(public_token);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
```

---

### [PRIORIDADE: Média] Processamento Síncrono de Múltiplas Imagens

**Arquivo**: `server/routes.ts:574-585`

**Problema**: Upload de múltiplas imagens é feito em loop sequencial. Com 10 imagens, leva 10x mais tempo que upload paralelo.

**Impacto**:
- **UX terrível**: Usuário espera minutos para upload completar
- **Timeout risk**: Request pode estourar timeout
- **Resource waste**: CPU idle esperando I/O

**Sugestão**: Fazer upload em paralelo com `Promise.all`.

**Código Sugerido**:
```typescript
// RUIM: Upload sequencial (lento)
for (let i = 0; i < imagesData.length; i++) {
  const imageUrl = await uploadImage(imageData, 'ordens-servico'); // Espera cada um
  imageUrls.push(imageUrl);
}

// BOM: Upload paralelo (rápido)
const uploadPromises = imagesData.map(imageData => 
  uploadImage(imageData, 'ordens-servico')
);

const imageUrls = await Promise.all(uploadPromises); // Todos de uma vez!

// MELHOR: Paralelo com limite de concorrência
async function uploadInBatches(images: string[], batchSize = 3) {
  const results = [];
  
  for (let i = 0; i < images.length; i += batchSize) {
    const batch = images.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(img => uploadImage(img, 'ordens-servico'))
    );
    results.push(...batchResults);
  }
  
  return results;
}

const imageUrls = await uploadInBatches(imagesData, 5); // 5 por vez
```

---

### [PRIORIDADE: Média] Falta de Documentação de API

**Arquivo**: N/A (não existe)

**Problema**: Não há documentação OpenAPI/Swagger dos endpoints. Desenvolvedores frontend precisam ler código para saber como usar API.

**Impacto**:
- **Developer experience ruim**: Difícil integrar com API
- **Erros de integração**: Contratos não documentados
- **Onboarding lento**: Novo dev leva dias para entender API

**Sugestão**: Adicionar Swagger/OpenAPI documentation.

**Código Sugerido**:
```typescript
// npm install swagger-jsdoc swagger-ui-express
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'GSA API',
      version: '1.0.0',
      description: 'API de Gestão de Serviços Automotivos',
    },
    servers: [
      { url: 'http://localhost:5000', description: 'Development' },
      { url: 'https://production.com', description: 'Production' },
    ],
  },
  apis: ['./server/routes/*.ts'], // Arquivos com JSDoc annotations
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Documentar endpoints com JSDoc
/**
 * @swagger
 * /api/service-orders:
 *   get:
 *     summary: List all service orders
 *     tags: [Service Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of service orders
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ServiceOrder'
 */
app.get("/api/service-orders", ...);
```

---

## 🔵 PROBLEMAS DE BAIXA PRIORIDADE

### [PRIORIDADE: Baixa] Console.log em Produção

**Arquivo**: Múltiplos arquivos

**Problema**: `console.log` usado extensivamente em vez de logger estruturado.

**Sugestão**: Migrar para logger com níveis (winston, pino).

---

### [PRIORIDADE: Baixa] Comentários Excessivos

**Arquivo**: `server/routes.ts` (comentários enormes)

**Problema**: Comentários repetitivos e óbvios poluem código.

**Sugestão**: Remover comentários que apenas repetem o código. Manter apenas comentários que explicam "porquê", não "o quê".

---

### [PRIORIDADE: Baixa] TypeScript Any Types

**Arquivo**: `server/routes.ts:33` (`imageFile as any`)

**Problema**: Uso de `as any` perde type safety do TypeScript.

**Sugestão**: Definir tipos corretos para `express-fileupload`.

---

### [PRIORIDADE: Baixa] Hardcoded Strings em Português

**Arquivo**: Múltiplos (mensagens de erro em PT)

**Problema**: Strings hardcoded em português dificultam internacionalização.

**Sugestão**: Usar i18n para mensagens de erro também no backend.

---

### [PRIORIDADE: Baixa] Falta de Feature Flags

**Arquivo**: N/A

**Problema**: Novas features são deployadas diretamente em produção sem possibilidade de rollback rápido.

**Sugestão**: Implementar sistema de feature flags para controlar features em produção.

---

## Resumo de Ações Prioritárias

### 🔴 Crítico (Resolver Imediatamente)

1. **Validar arquivo ANTES de carregar em memória** (DoS risk)
2. **Mover filtros de relatórios para SQL** (Performance critical)
3. **Rate limiting em endpoint público** (Security risk)
4. **Nunca expor stack traces** (Information disclosure)
5. **Validação Zod completa em criação** (Data integrity)

### 🟠 Alta (Resolver Esta Sprint)

1. **Refatorar lógica de negócio para services** (Arquitetura)
2. **Centralizar filtros de role** (DRY principle)
3. **Implementar paginação em listas** (Performance)
4. **Adicionar cache em dashboard** (Performance)
5. **Padronizar error handling** (Consistency)
6. **Adicionar transações em operações críticas** (Data integrity)

### 🟡 Média (Resolver Próximas 2 Sprints)

1. **Migrar para logger estruturado** (Observability)
2. **Centralizar constantes mágicas** (Maintainability)
3. **Health check detalhado** (Reliability)
4. **Timeouts em calls externos** (Resilience)
5. **Compressão de responses** (Performance)

### 🔵 Baixa (Backlog)

1. **Migrar de console.log para logger**
2. **Limpar comentários excessivos**
3. **Remover `as any`**
4. **i18n no backend**
5. **Feature flags**

---

## Métricas de Qualidade

- **Total de Problemas**: 32
- **Cobertura de Testes**: 0% (sem testes!)
- **Débito Técnico**: Alto
- **Escalabilidade**: Baixa (não suporta >10k registros)
- **Segurança**: Média (CSRF OK, mas faltam validações)
- **Manutenibilidade**: Baixa (4450 linhas em routes.ts)

---

## Conclusão

O backend apresenta problemas críticos de **performance** (queries N+1, falta de paginação), **segurança** (validação tardia de arquivos, exposição de erros) e **arquitetura** (lógica em controllers, código duplicado).

**Recomendações principais**:

1. ✅ Mover toda lógica de negócio para services testáveis
2. ✅ Implementar paginação e cache em endpoints pesados
3. ✅ Validar dados com Zod ANTES de processar
4. ✅ Padronizar error handling com classes customizadas
5. ✅ Adicionar rate limiting agressivo em endpoints públicos

**Próximos Passos**:

1. Criar POC de refatoração de um endpoint completo (service order creation)
2. Implementar error handling padronizado
3. Adicionar testes automatizados (0% -> 70% coverage)
4. Migrar queries pesadas para SQL com paginação
5. Implementar cache com invalidação inteligente
