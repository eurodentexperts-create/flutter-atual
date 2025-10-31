# 🚀 GSA Automotive - Deployment Guide

## 📋 Pré-requisitos

- Node.js 20+ ou Bun
- PostgreSQL 14+
- Git
- Acesso ao servidor de produção
- Variáveis de ambiente configuradas

## 🔄 Processo de Deploy

### 1. Preparação

```bash
# 1. Atualizar código local
git pull origin main

# 2. Verificar status
git status

# 3. Verificar se há mudanças pendentes
git diff
```

### 2. Criar Release (Tag)

Use o script automatizado para criar uma nova release:

```bash
# Criar nova release com versionamento semântico
./scripts/release.sh
```

O script irá:
- ✅ Verificar mudanças não commitadas
- ✅ Sugerir próxima versão (patch, minor, major)
- ✅ Atualizar CHANGELOG.md automaticamente
- ✅ Criar tag anotada no Git
- ✅ (Opcional) Push da tag para remote

#### Versionamento Semântico

- **PATCH** (v1.0.X): Bug fixes, sem breaking changes
- **MINOR** (v1.X.0): Novas features, backwards compatible
- **MAJOR** (vX.0.0): Breaking changes

### 3. Deploy para Produção

```bash
# Opção 1: Deploy manual
git checkout v1.2.3
bun install
bun run build
bun run start

# Opção 2: Deploy automatizado (se disponível)
./scripts/deploy.sh v1.2.3
```

### 4. Smoke Tests Pós-Deploy

Execute os smoke tests para verificar se o deploy foi bem-sucedido:

```bash
# Opção 1: Testes TypeScript (recomendado)
BASE_URL=https://seu-servidor.com ./scripts/run-smoke-tests.sh

# Opção 2: Testes Bash (alternativo)
BASE_URL=https://seu-servidor.com ./scripts/smoke-tests.sh
```

Os smoke tests verificam:
- ✅ Health check endpoint
- ✅ Autenticação (reject sem credenciais)
- ✅ CSRF token generation
- ✅ Endpoints protegidos (requerem auth)
- ✅ Assets estáticos

**Tempo esperado:** <30 segundos

### 5. Verificação Manual

Após smoke tests, verificar:

1. **Frontend**
   - [ ] Login funcional
   - [ ] Dashboard carrega
   - [ ] Navegação entre módulos
   - [ ] Dados aparecem corretamente

2. **Backend**
   - [ ] API responde
   - [ ] Autenticação funcional
   - [ ] Logs sem erros críticos

3. **Banco de Dados**
   - [ ] Conexão estabelecida
   - [ ] Queries funcionando
   - [ ] Migrations aplicadas

## 🔙 Rollback (em caso de problemas)

Se algo der errado no deploy:

### Rollback Rápido

```bash
# Listar últimas releases
./scripts/rollback.sh

# Rollback para versão anterior
./scripts/rollback.sh v1.2.2
```

O script de rollback irá:
1. ✅ Criar backup do estado atual
2. ✅ Fazer checkout da tag especificada
3. ✅ Instalar dependências
4. ✅ Executar sanity checks
5. ✅ Executar smoke tests

**Tempo esperado:** <5 minutos

### Verificar após Rollback

```bash
# 1. Executar smoke tests
./scripts/run-smoke-tests.sh

# 2. Verificar logs
tail -f logs/rollback-*.log

# 3. Verificar versão atual
git describe --tags
```

## 📝 Checklist de Deploy

### Antes do Deploy

- [ ] Código revisado (code review)
- [ ] Testes locais passando
- [ ] Variáveis de ambiente configuradas
- [ ] Backup do banco de dados criado
- [ ] Release tag criada com `./scripts/release.sh`
- [ ] Changelog atualizado

### Durante o Deploy

- [ ] Pull do código atualizado
- [ ] Checkout da tag de release
- [ ] Dependências instaladas (`bun install`)
- [ ] Build executado (`bun run build`)
- [ ] Aplicação iniciada (`bun run start`)

### Após o Deploy

- [ ] Smoke tests executados e passando
- [ ] Health check retornando 200 OK
- [ ] Verificação manual do frontend
- [ ] Verificação manual do backend
- [ ] Logs sem erros críticos
- [ ] Monitoramento ativo

## 🔐 Variáveis de Ambiente

Variáveis necessárias em produção:

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:port/db
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=password
PGDATABASE=gsa_automotive

# Server
NODE_ENV=production
PORT=5000

# Session & Auth
SESSION_SECRET=your-secret-key-here
JWT_SECRET=your-jwt-secret-here
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_SECRET=your-refresh-token-secret

# CORS
ALLOWED_ORIGINS=https://yourdomain.com

# Sentry (opcional)
SENTRY_DSN=your-sentry-dsn
```

## 🐛 Troubleshooting

### Deploy falha: Dependências

```bash
# Limpar cache e reinstalar
rm -rf node_modules
rm bun.lockb
bun install
```

### Deploy falha: Build

```bash
# Verificar logs de build
bun run build --verbose

# Verificar variáveis de ambiente
env | grep NODE_ENV
```

### Smoke tests falham

```bash
# Verificar se servidor está rodando
curl http://localhost:5000/health

# Verificar logs do servidor
tail -f logs/app-*.log

# Executar testes individualmente
bun run vitest run tests/smoke/smoke.test.ts --reporter=verbose
```

### Rollback necessário

Consultar [ROLLBACK_STRATEGY.md](./ROLLBACK_STRATEGY.md) para procedimento completo.

## 📊 Monitoramento Pós-Deploy

### Logs

```bash
# Logs da aplicação
tail -f logs/app-*.log

# Logs de deploy
tail -f logs/release-*.log

# Logs de smoke tests
tail -f logs/smoke-tests-*.log
```

### Health Check

```bash
# Health check endpoint
curl http://localhost:5000/health

# Com detalhes
curl -v http://localhost:5000/health
```

### Métricas

Monitorar após deploy:
- Taxa de erro (deve ser <1%)
- Tempo de resposta (deve ser <500ms)
- CPU usage (deve ser <70%)
- Memory usage (deve ser <80%)

## 🔗 Referências

- [ROLLBACK_STRATEGY.md](./ROLLBACK_STRATEGY.md) - Estratégia completa de rollback
- [CHANGELOG.md](../CHANGELOG.md) - Histórico de mudanças
- [README.md](../README.md) - Documentação principal

## 🆘 Suporte

Em caso de problemas:
1. Consultar logs em `logs/`
2. Executar rollback se necessário: `./scripts/rollback.sh`
3. Verificar documentação em `docs/`
4. Contatar equipe de DevOps

---

**Última atualização:** 2025-10-30
