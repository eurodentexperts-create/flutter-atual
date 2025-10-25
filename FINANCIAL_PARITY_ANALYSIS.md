# Análise de Paridade: Módulo Financeiro (Web vs Flutter)

**Data**: 25 de outubro de 2025  
**Objetivo**: Garantir paridade completa entre Web e Flutter

---

## 📊 RESUMO EXECUTIVO

### Status Geral
- ❌ **CRÍTICO**: Flutter tem apenas 10% da funcionalidade do Web
- ❌ **Módulos Faltantes**: Payment Management e Invoices não existem
- ❌ **i18n**: Tudo hardcoded em português
- ❌ **Funcionalidades**: Criar registro, filtros, gráficos, exportação - TUDO faltando

### Nível de Paridade
- **Atual**: ~10% (apenas visualização básica)
- **Objetivo**: 100% (paridade completa)

---

## 🔍 ANÁLISE DETALHADA - ESTRUTURA DO MÓDULO

### Web: 3 Submódulos Completos

#### 1. **Financial Records** (`financial-records.tsx`)
**Funcionalidades**:
- ✅ Dashboard com resumo (receitas, despesas, saldo)
- ✅ Gráficos: linha, barras, pizza (Recharts)
- ✅ Lista de registros paginada
- ✅ Filtros avançados:
  - Tipo (income/expense)
  - Período (today/week/month/year/custom)
  - Categoria (21 categorias)
  - Técnico
  - Cliente
  - Range de valores (min/max)
  - Busca por texto
  - Range de datas
- ✅ Criar registro financeiro (modal com formulário)
- ✅ Modo privacidade (ocultar valores com ****)
- ✅ Tabs: Overview, List, Charts
- ✅ Exportação (PDF/Excel - TODO mas estruturado)
- ✅ i18n completo (PT/DE/ES)

**API Endpoints Usados**:
```
GET /api/finances/summary
GET /api/finances/records
GET /api/finances/service-orders
POST /api/finances/records
```

#### 2. **Payment Management** (`payment-management.tsx`)
**Funcionalidades**:
- ✅ Lista de solicitações de pagamento
- ✅ Criar solicitação (técnicos selecionam OSs aprovadas)
- ✅ Visualizar detalhes de solicitação
- ✅ Aprovar/rejeitar solicitações (admin)
- ✅ Faturar solicitação aprovada (admin)
- ✅ Marcar como pago (admin)
- ✅ Filtros:
  - Status (pending/approved/invoiced/paid/rejected)
  - Técnico
  - Período
  - Busca
- ✅ Estatísticas:
  - Total pendente
  - Total aprovado
  - Total pago
  - Taxa de aprovação
- ✅ Workflow completo de pagamento
- ✅ i18n completo

**API Endpoints Usados**:
```
GET /api/payment-requests
POST /api/payment-requests
PUT /api/payment-requests/:id/approve
PUT /api/payment-requests/:id/invoice
PUT /api/payment-requests/:id/pay
PUT /api/payment-requests/:id/reject
```

#### 3. **Invoices** (`invoices.tsx`)
**Funcionalidades**:
- ✅ Lista de faturas com paginação
- ✅ Criar fatura a partir de OSs aprovadas
- ✅ Editar faturas (drafts)
- ✅ Emitir fatura (draft → issued)
- ✅ Marcar como pago
- ✅ Cancelar fatura
- ✅ Criar nota de crédito
- ✅ Gerar PDF de fatura
- ✅ Exportar SAF-T XML (compliance fiscal Portugal)
- ✅ Filtros:
  - Status (draft/issued/paid/cancelled)
  - Gestor
  - Período
  - Busca
- ✅ Cálculo automático de IVA
- ✅ Numeração automática por série/ano
- ✅ Validações ATCUD (4 códigos)
- ✅ i18n completo

**API Endpoints Usados**:
```
GET /api/invoices
GET /api/invoices/:id
GET /api/invoices/manager/:managerId
GET /api/invoices/service-orders/approved
GET /api/invoices/export/saft
POST /api/invoices/create-from-service-orders
GET /api/invoices/:id/service-orders
POST /api/invoices/:id/update
POST /api/invoices
PATCH /api/invoices/:id
POST /api/invoices/:id/issue
POST /api/invoices/:id/pay
POST /api/invoices/:id/cancel
GET /api/invoices/next-number/:serie/:year
GET /api/invoices/:id/pdf
```

---

### Flutter: 1 Tela Básica

#### **Financial Screen** (`financial_screen.dart`)
**Funcionalidades**:
- ✅ Card de resumo (receitas, despesas, saldo)
- ✅ Filtro simples (Todos/Receitas/Despesas)
- ✅ Lista de registros
- ✅ Pull-to-refresh
- ❌ **FAB não funciona** (método vazio)
- ❌ Sem criar registro
- ❌ Sem gráficos
- ❌ Sem filtros avançados
- ❌ Sem paginação
- ❌ Sem Payment Management
- ❌ Sem Invoices
- ❌ Sem exportação
- ❌ Sem modo privacidade
- ❌ **Tudo hardcoded em português**

**API Endpoints Usados**:
```
GET /api/financial (⚠️ Endpoint diferente!)
```

---

## ❌ DIFERENÇAS CRÍTICAS

### 1. **CRÍTICO - Módulos Faltantes**

| Módulo | Web | Flutter | Gap |
|--------|-----|---------|-----|
| Financial Records | ✅ Completo | ⚠️ Básico | 70% |
| Payment Management | ✅ Completo | ❌ Inexistente | 100% |
| Invoices | ✅ Completo | ❌ Inexistente | 100% |

**Impacto**: Flutter não pode gerenciar pagamentos nem faturas!

---

### 2. **CRÍTICO - i18n Inexistente**

**Web**:
```tsx
t('finances.title')
t('finances.categories.bonus')
t('finances.privacyMode.enabled')
```

**Flutter**:
```dart
'Receitas'  // Hardcoded
'Despesas'  // Hardcoded
'Saldo: '   // Hardcoded
'Nenhum registro'  // Hardcoded
```

**Impacto**: Usuários alemães/espanhóis não conseguem usar!

---

### 3. **CRÍTICO - Endpoints Diferentes**

**Web usa**:
```
/api/finances/summary
/api/finances/records
/api/finances/service-orders
```

**Flutter usa**:
```
/api/financial  ⚠️ (diferente!)
```

**Verificar**: O endpoint `/api/financial` existe? Se não, Flutter está quebrado!

---

### 4. **Funcionalidades Faltantes no Financial Records**

| Funcionalidade | Web | Flutter |
|----------------|-----|---------|
| Criar registro | ✅ | ❌ |
| Editar registro | ✅ | ❌ |
| Deletar registro | ✅ | ❌ |
| Gráficos (Line/Bar/Pie) | ✅ | ❌ |
| Filtros avançados | ✅ | ❌ |
| Filtro por categoria (21) | ✅ | ❌ |
| Filtro por técnico | ✅ | ❌ |
| Filtro por cliente | ✅ | ❌ |
| Filtro por período | ✅ | ❌ (só tipo) |
| Filtro por range valor | ✅ | ❌ |
| Busca por texto | ✅ | ❌ |
| Paginação | ✅ | ❌ |
| Tabs (Overview/List/Charts) | ✅ | ❌ |
| Modo privacidade | ✅ | ❌ |
| Exportação PDF/Excel | ⚠️ TODO | ❌ |

---

### 5. **Categorias de Registros Financeiros**

**Web tem 21 categorias**:
```tsx
Income: bonus, salary, service_order, other_income
Expense: fuel, travel, food, transport, maintenance, rent, 
         taxes, displacement, uniforms, equipment, insurance, 
         training, advertising, subscription, bank_fees, 
         utilities, other_expense
```

**Flutter**: Não mostra categoria na lista

---

## 📋 ARQUITETURA NECESSÁRIA

### Estrutura de Navegação Flutter

```
FinancialModule (com BottomNavigationBar)
├── FinancialRecordsScreen  (tab 0)
│   ├── Overview Tab (resumo + gráficos)
│   ├── List Tab (lista com filtros)
│   └── Charts Tab (gráficos detalhados)
├── PaymentManagementScreen  (tab 1)
│   ├── Lista de solicitações
│   ├── Criar solicitação
│   ├── Detalhes/Ações (aprovar/rejeitar/pagar)
│   └── Estatísticas
└── InvoicesScreen  (tab 2, admin only)
    ├── Lista de faturas
    ├── Criar fatura
    ├── Editar fatura
    ├── Gerar PDF
    └── Exportar SAF-T
```

---

## 🎯 PLANO DE IMPLEMENTAÇÃO

### FASE 1: Infraestrutura Base
1. ✅ Verificar endpoint `/api/financial` vs `/api/finances/*`
2. ✅ Criar estrutura de navegação com tabs
3. ✅ Adicionar modelos:
   - `PaymentRequest` 
   - `Invoice`
4. ✅ Adicionar ~100 traduções para módulo financeiro (PT/DE/ES)

### FASE 2: Financial Records (Upgrade)
5. ✅ Implementar criação de registro
6. ✅ Adicionar formulário completo com categorias
7. ✅ Implementar filtros avançados
8. ✅ Adicionar gráficos (fl_chart package)
9. ✅ Implementar tabs (Overview/List/Charts)
10. ✅ Adicionar modo privacidade
11. ✅ Implementar paginação
12. ✅ i18n completo

### FASE 3: Payment Management (Novo)
13. ✅ Criar PaymentManagementScreen
14. ✅ Lista de solicitações com filtros
15. ✅ Criar solicitação (selecionar OSs)
16. ✅ Detalhes de solicitação
17. ✅ Ações: aprovar/rejeitar/faturar/pagar
18. ✅ Estatísticas
19. ✅ i18n completo

### FASE 4: Invoices (Novo, Admin Only)
20. ✅ Criar InvoicesScreen
21. ✅ Lista de faturas com filtros
22. ✅ Criar fatura de OSs aprovadas
23. ✅ Editar fatura (draft)
24. ✅ Emitir/pagar/cancelar
25. ✅ Criar nota de crédito
26. ✅ Gerar PDF
27. ✅ Exportar SAF-T
28. ✅ i18n completo

### FASE 5: QA e Validação
29. ✅ Verificar paridade completa
30. ✅ Testar em PT/DE/ES
31. ✅ Validar com Architect
32. ✅ Smoke tests

---

## ⚠️ CUIDADOS COM BD DE PRODUÇÃO

**IMPORTANTE**:
- ✅ Usar APENAS SELECT queries para testes
- ✅ NÃO fazer DROP, DELETE, TRUNCATE
- ✅ Criar registros de teste só em ambiente de dev
- ✅ Testar CRUD em dados dummy primeiro
- ✅ Validar todas as queries antes de executar

---

## 📊 ESTIMATIVAS

| Fase | Tempo Estimado | Complexidade |
|------|----------------|--------------|
| FASE 1 | 1h | Média |
| FASE 2 | 3-4h | Alta |
| FASE 3 | 3-4h | Alta |
| FASE 4 | 4-5h | Muito Alta |
| FASE 5 | 1-2h | Média |
| **TOTAL** | **12-16h** | **Muito Alta** |

---

## 📁 ARQUIVOS A CRIAR/MODIFICAR

### Criar (Flutter)
```
flutter_app/lib/
├── models/
│   ├── payment_request.dart (NOVO)
│   └── invoice.dart (já existe, verificar)
├── screens/
│   ├── financial_records_screen.dart (NOVO, substituir financial_screen.dart)
│   ├── payment_management_screen.dart (NOVO)
│   └── invoices_screen.dart (usar existente se tem)
├── widgets/
│   ├── financial_summary_card.dart (NOVO)
│   ├── financial_chart.dart (NOVO)
│   └── payment_request_card.dart (NOVO)
└── utils/
    └── app_localizations.dart (adicionar ~100 traduções)
```

### Modificar (Flutter)
```
flutter_app/lib/
├── main.dart (atualizar rotas)
├── screens/home_screen.dart (adicionar navegação para submódulos)
└── services/api_service.dart (verificar endpoints)
```

### Referência (Web)
```
client/src/modules/financeiro/
├── pages/
│   ├── financial-records.tsx (1166 linhas)
│   ├── payment-management.tsx (1265 linhas)
│   └── (invoices.tsx está em /pages/)
└── components/
    └── ModuleNav.tsx (navegação)
```

---

## 🔗 DEPENDÊNCIAS NECESSÁRIAS

**Packages Flutter a adicionar**:
```yaml
dependencies:
  fl_chart: ^0.66.0  # Para gráficos
  syncfusion_flutter_charts: ^24.0.0  # Alternativa para gráficos mais ricos
```

---

## ✅ CONCLUSÃO

O módulo Financeiro no Flutter está **MUITO incompleto** comparado ao Web:

- **Paridade atual**: ~10%
- **Módulos faltantes**: 2 de 3 (Payment Management, Invoices)
- **Funcionalidades faltantes**: ~80% (gráficos, filtros, CRUD, exportação)
- **i18n**: 0% (tudo hardcoded)

**Ação necessária**: Implementação completa de 3 telas do zero + refatoração completa da tela existente.

**Risco**: ALTO - muita funcionalidade faltando, BD de produção precisa ser preservado.

**Prioridade**: CRÍTICA - usuário exige paridade "absolutamente igual".
