# GSA Automotive Management System

## Overview
The GSA (Gestão de Serviços Automotivos) is a full-stack web application designed for Euro Dent Experts. Its primary purpose is to streamline client management, service orders, budgeting, financial tracking, and deployment within an automotive service business. The project aims to provide a comprehensive and robust solution to enhance operational efficiency and financial oversight.

## User Preferences
Preferred communication style: Simple, everyday language.

## Planned Improvements (November 2025)

### Flutter Financial Module UI/UX Redesign
**Objetivo**: Modernizar o design visual e estrutural do módulo financeiro Flutter, reduzindo espaço de cabeçalho e priorizando informações importantes.

**Problemas Identificados**:
- Cabeçalhos (AppBar/SliverAppBar) ocupam espaço excessivo
- Múltiplos paddings e espaçamentos verticais desperdiçam espaço
- Gráficos com altura fixa (200-300px) empurram conteúdo para baixo
- Filtros e controles ocupam espaço vertical precioso
- Informações importantes ficam abaixo da dobra
- Layout não prioriza métricas principais

**Estratégia de Redesign**:

1. **Componentes Compartilhados Compactos**:
   - KPI Ribbon: Faixa fixa no topo com métricas principais (receita, despesas, lucro líquido)
   - Filtros Retráteis: Tray colapsável que economiza espaço quando não usado
   - Container de Gráficos: AspectRatio responsivo (2:1) com scroll horizontal para dados densos
   - Touch targets de 44px mínimo (acessibilidade)

2. **FinancialModuleScreen** (Tela Principal):
   - Adicionar barra de resumo no topo (role-aware)
   - Navegação bottom compactada
   - Contexto visual para cada seção

3. **FinancialRecordsScreen** (Registros Financeiros):
   - Substituir SliverAppBar por cabeçalho compacto fixo (título + ações rápidas)
   - KPI ribbon fixo com total receita/despesas/lucro líquido (suporta modo privacidade)
   - Filtros em tray colapsável (não expandido por padrão)
   - Gráficos sparkline compactos em cards
   - Charts com AspectRatio responsivo em vez de altura fixa
   - Scroll horizontal para gráficos densos

4. **PaymentManagementScreen** (Gestão de Pagamentos):
   - Controle segmentado no topo (substituir TabController vertical)
   - KPI tiles condensados (pendente/faturado/pago)
   - Barra de ações fixa (busca, toggle filtro, botão criar)
   - Filtros avançados em modal bottom sheet
   - Painéis de detalhes em cards expansíveis
   - Lista paginada com chips inline para status/técnico

5. **InvoicesScreen** (Faturas):
   - SliverAppBar compacto (título + exportar/atualizar)
   - Busca em pill destacável com chips de status inline
   - Linha de resumo com contadores
   - Controles de paginação em rodapé fixo

**Hierarquia de Informações**:
1. KPI ribbon (métricas principais) - SEMPRE no topo
2. Filtros/segmentação acionáveis
3. Listas/cards primários
4. Insights secundários em seções colapsáveis

**Padrões de UX/Acessibilidade**:
- Touch targets de 44px mínimo
- Contraste de cores mantido com tema existente
- Modo privacidade (mascarar valores) no KPI ribbon
- Ordem de foco para usuários de teclado
- Anúncios de mudança de estado via SnackBar/Toast
- Suporte a screen readers

**Sequência de Implementação**:
1. Criar componentes compartilhados (KPI ribbon, filtros retráteis, container gráficos)
2. Atualizar FinancialModuleScreen com barra resumo
3. Refatorar FinancialRecordsScreen e PaymentManagementScreen
4. Otimizar InvoicesScreen
5. Validar em dispositivos móveis reais
6. Testes de acessibilidade e ajustes finais

**Status**: Planejamento concluído - Aguardando implementação

## System Architecture

### UI/UX Decisions
- **Frontend**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui, mobile-first design.
- **Mobile Application**: Flutter for Android/iOS, ensuring feature and UX parity.
- **Internationalization**: Supports Portuguese, German, and Spanish.
- **PDF Generation**: Utilizes `jspdf` for budgets and `pdfkit` for invoices.

### Technical Implementations
- **Backend**: Node.js with Express.js.
- **Database ORM**: Drizzle ORM for type-safe interactions.
- **Authentication**: JWT-based with role-based access control (Administrator, Technician, Manager).
- **File Storage**: Cloudinary integration for image uploads.
- **API**: RESTful endpoints with comprehensive error handling.
- **Data Layer**: Service-based architecture employing a `BaseService` pattern.
- **Compliance**: SAF-T XML export and ATCUD support for Portuguese tax compliance.
- **Logging**: Winston structured logging.
- **Testing**: Vitest for regression testing, focusing on data preservation.
- **Audit System**: Multi-agent code audit system for quality, performance, accessibility, security, and compliance reports.
- **Security**:
    - Rate limiting, brute-force protection, Zod input validation, refresh token rotation, payload limits, log sanitization, environment-based CORS, and proxy trust.
    - Production security headers: CSP (enforce mode), HSTS, X-Frame-Options: DENY.
    - CSRF Protection: `csurf` middleware, HttpOnly cookies, SameSite strict, auto-token attachment on frontend, custom cookie management in Flutter.
- **Bundle Optimization**: React.lazy + Suspense for code splitting and lazy loading.

### Feature Specifications
- **Database Schema**: Includes Users, Clients, Service Orders, Budgets, Financial Records, Payment Requests, Audit Logs, and Refresh Tokens.
- **File Uploads**: Cloudinary integration for multiple image uploads per budget with validation and compression.
- **Invoice Workflow**: Draft functionality, numbering, and observations field.
- **Mobile Application Modules**: Full parity with web for Service Orders, Budgets, Clients, Scheduling, Financial (payments, invoices), Settings, and a comprehensive Reports module (Analytics Dashboard, Detailed Reports, Audit Trail) with advanced filtering and export capabilities.

### System Design Choices
- **Deployment**: Replit Deployments with auto-scaling.
- **Database Strategy**: Supabase (PostgreSQL) for production with 2GB work_mem and Session Pooler.
- **Platform**: Web application and Flutter mobile app.
- **Production URL**: https://eurodentexpert.replit.app

## External Dependencies

- **Database**: Supabase (PostgreSQL)
- **Image CDN**: Cloudinary
- **UI Components**: shadcn/ui
- **Build Tools**: Vite, TypeScript, Tailwind CSS
- **Deployment Platform**: Replit Deployments
- **Security Libraries**: express-rate-limit, helmet