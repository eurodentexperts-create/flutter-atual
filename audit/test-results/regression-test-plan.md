# Web App - Regression Test Plan
**Fase 3 - Auditoria Técnica GSA**  
**Data**: 28 Outubro 2025  
**Status**: 🟡 Executando

---

## 📋 Escopo dos Testes

### Navegação (UI/UX)
- [ ] Login page renderiza corretamente
- [ ] Dashboard carrega sem erros
- [ ] Navegação entre módulos (Produção, Financeiro, Relatórios)
- [ ] Bottom navigation funciona em mobile
- [ ] Links externos (públicos) funcionam
- [ ] 404 page funciona para rotas inexistentes
- [ ] Lazy loading de módulos não causa flash/quebra

### Autenticação & Autorização
- [ ] Login com credenciais válidas
- [ ] Login com credenciais inválidas (mensagem de erro)
- [ ] Refresh token rotation funciona
- [ ] Logout limpa sessão corretamente
- [ ] Protected routes redirecionam para /login quando não autenticado
- [ ] Role-based access control (Admin, Technician, Manager)
- [ ] Account lockout após 5 falhas de login

### Formulários (CRUD Operations)
#### Clientes
- [ ] Criar novo cliente (todos os campos)
- [ ] Editar cliente existente
- [ ] Visualizar detalhes do cliente
- [ ] Validação de formulário (campos obrigatórios)
- [ ] Mensagens de erro apropriadas

#### Ordens de Serviço
- [ ] Criar nova ordem de serviço
- [ ] Editar ordem existente
- [ ] Mudar status da ordem
- [ ] Associar cliente e técnico
- [ ] Validação de dados (placa, chassis, valores)

#### Orçamentos
- [ ] Criar orçamento
- [ ] Adicionar imagens (upload)
- [ ] Aprovar/rejeitar orçamento
- [ ] Gerar PDF do orçamento
- [ ] Compartilhar orçamento público (token)
- [ ] Visualizar orçamento público (sem autenticação)

#### Faturas
- [ ] Criar fatura draft
- [ ] Editar fatura draft
- [ ] Finalizar fatura (gerar número ATCUD)
- [ ] Marcar como paga
- [ ] Exportar PDF da fatura

### Uploads de Arquivos
- [ ] Upload de imagem (JPG, PNG)
- [ ] Validação de tamanho (10MB limit)
- [ ] Validação de tipo (magic bytes)
- [ ] Múltiplas imagens por orçamento
- [ ] Preview de imagens
- [ ] Integração com Cloudinary

### Relatórios & Exports
#### PDF Generation
- [ ] Gerar PDF de orçamento
- [ ] Gerar PDF de fatura
- [ ] Layout correto (headers, footers, logo)
- [ ] Dados completos e formatados

#### Excel Export
- [ ] Exportar lista de clientes
- [ ] Exportar ordens de serviço
- [ ] Exportar relatórios financeiros
- [ ] Formato correto (.xlsx)

#### Análises
- [ ] Dashboard com gráficos (Recharts)
- [ ] Filtros de data funcionam
- [ ] Dados agregados corretos
- [ ] Export de gráficos para imagem

### Financeiro
- [ ] Visualizar resumo financeiro
- [ ] Filtrar por período
- [ ] Solicitar pagamento
- [ ] Aprovar/rejeitar solicitação
- [ ] Registrar entrada/saída
- [ ] Validar cálculos (totais, lucro)

### Agendamento
- [ ] Visualizar calendário
- [ ] Criar novo agendamento
- [ ] Atribuir técnico
- [ ] Mudar status do agendamento
- [ ] Validar conflitos de horário

### Configurações
- [ ] Alterar perfil do usuário
- [ ] Trocar idioma (PT/DE/ES)
- [ ] Alternar tema (light/dark)
- [ ] Configurações da empresa
- [ ] Certificado ATCUD (upload)

### i18n (Internacionalização)
- [ ] Português (pt-BR) carrega corretamente
- [ ] Alemão (de-DE) carrega corretamente
- [ ] Espanhol (es-ES) carrega corretamente
- [ ] Troca de idioma em tempo real
- [ ] Todas as strings traduzidas (sem missing keys)

### Audit Trail
- [ ] Registros de auditoria criados para ações críticas
- [ ] Filtros funcionam (usuário, entidade, ação)
- [ ] Visualizar detalhes do log
- [ ] Export de audit logs

---

## 🔒 Testes de Segurança

### Headers de Segurança
- [ ] CSP está ativo (production only)
- [ ] HSTS está ativo (production only)
- [ ] X-Frame-Options: DENY
- [ ] X-Content-Type-Options: nosniff
- [ ] No console errors relacionados a CORS

### Rate Limiting
- [ ] API limita a 100 req/15min
- [ ] Login limita a 5 tentativas/15min
- [ ] Mensagem apropriada quando limite excedido

### Input Validation
- [ ] SQL injection não funciona
- [ ] XSS não funciona (inputs sanitizados)
- [ ] File upload valida tipo (magic bytes)
- [ ] Campos numéricos rejeitam strings
- [ ] Email validation funciona

### Session Management
- [ ] JWT access token expira em 15min
- [ ] Refresh token rotation funciona
- [ ] Tokens inválidos retornam 401
- [ ] Logout invalida refresh token

---

## ⚡ Testes de Performance

### Bundle Size
- [x] Main chunk ≤ 833 KB (aceitável)
- [x] Recharts chunk separado (425 KB)
- [x] jsPDF chunk separado (387 KB)
- [x] html2canvas chunk separado (201 KB)

### Load Time
- [ ] First Contentful Paint (FCP) < 2s
- [ ] Time to Interactive (TTI) < 4s
- [ ] Lazy loading de módulos < 500ms

### Responsiveness
- [ ] UI responsiva (mobile, tablet, desktop)
- [ ] Touch targets ≥ 44px
- [ ] Scroll suave
- [ ] Sem jank durante navegação

---

## 🧪 Testes Automatizados

### Unit Tests (Vitest)
```bash
bun run test
```
- [ ] Utilities functions (formatação, validação)
- [ ] Helper functions (API, auth)
- [ ] Coverage ≥ 70%

### E2E Tests (Playwright - se disponível)
```bash
bun run test:e2e
```
- [ ] Login flow completo
- [ ] CRUD operations
- [ ] File uploads
- [ ] PDF generation

---

## 📝 Resultados Esperados

### ✅ Success Criteria
1. **Zero breaking changes** - Todos os fluxos existentes funcionam
2. **Zero data loss** - Nenhum dado foi removido ou corrompido
3. **Performance mantida** - Lazy loading não degradou UX
4. **Security melhorada** - Headers em report-only mode (prontos para enforce)

### ⚠️ Known Limitations
1. CSRF protection implementada mas **desabilitada** (será ativada após validação)
2. Main chunks ainda >500KB (limitação do vite.config.ts protegido)
3. CSP/HSTS em report-only mode (não enforce)

---

## 🚀 Próximos Passos

1. Executar teste manual de cada fluxo crítico
2. Coletar logs de erros (se houver)
3. Validar Lighthouse scores (≥ 90)
4. Ativar CSP/HSTS/CSRF em modo enforce
5. Re-executar testes completos

---

**Última Atualização**: 28 Outubro 2025 - 18:52 UTC  
**Status**: 🟡 Em Execução
