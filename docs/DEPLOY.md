# 🚀 GSA Automotive - Deployment Guide

## 📋 Pré-requisitos

- Node.js 20+ ou Bun
- PostgreSQL 14+
- Git
- Acesso ao servidor de produção
- Variáveis de ambiente configuradas

## 📊 Métricas de Build (Novo!)

Antes de fazer deploy, é recomendado verificar as métricas de build para identificar possíveis gargalos.

### Usar Métricas de Build

```bash
# Opção 1: Rastrear um comando específico
./scripts/build-metrics.sh track "npm_install" "npm install"

# Opção 2: Build completo com métricas
./scripts/build-metrics.sh full-build

# Opção 3: Ver médias históricas (últimos 7 dias)
./scripts/build-metrics.sh averages

# Limpar métricas antigas (>30 dias)
./scripts/build-metrics.sh clean
```

### Interpretar Métricas

As métricas são salvas em `logs/build-metrics-*.json` e incluem:
- **duration_seconds**: Tempo da etapa em segundos
- **is_slow**: `true` se a etapa demorou >60s (1 minuto)
- **status**: `success`, `failed`, ou `slow`

**Exemplo de saída de médias:**

```
┌─────────────────────────────┬──────────┬──────────┬──────────┐
│ Step                        │ Avg Time │ Slowest  │ Builds   │
├─────────────────────────────┼──────────┼──────────┼──────────┤
│ flutter_pub_get             │     15s  │     22s  │       10 │
│ flutter_gen_l10n            │     45s  │     68s  │       10 │ ⚠️ SLOW
│ flutter_analyze             │     32s  │     45s  │       10 │
│ bun_install                 │      8s  │     12s  │       10 │
│ vite_build                  │     25s  │     35s  │       10 │
└─────────────────────────────┴──────────┴──────────┴──────────┘
```

### Otimizações Recomendadas

Se encontrar etapas lentas (>1min), considere:

#### Para `flutter_pub_get` lento (>30s):
- Usar cache do pub: `flutter pub cache repair`
- Verificar conexão de internet
- Reduzir número de dependências desnecessárias
- Considerar usar mirror local do pub.dev

#### Para `flutter_gen_l10n` lento (>60s):
- Verificar número de arquivos `.arb` (cada idioma adiciona overhead)
- Já está otimizado com cache no `flutter_app/build.sh`
- Considerar reduzir número de strings se possível

#### Para `bun_install` / `npm_install` lento (>20s):
- Limpar cache: `bun pm cache rm` ou `npm cache clean --force`
- Usar lockfile atualizado (`bun.lockb` ou `package-lock.json`)
- Verificar mirror/registry npm configurado
- Considerar usar cache de CI/CD

#### Para `vite_build` lento (>60s):
- Reduzir tamanho do bundle (analisar com `vite-bundle-visualizer`)
- Usar code splitting adequado
- Otimizar imports dinâmicos
- Revisar dependências grandes no bundle
- Habilitar cache de build do Vite

### Integração no Flutter Build

O script `flutter_app/build.sh` já está integrado com métricas:

```bash
cd flutter_app
./build.sh
```

Irá automaticamente rastrear tempos de:
- `flutter_pub_get`
- `flutter_gen_l10n`
- `flutter_analyze`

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

#### Opção Recomendada: Deploy Automatizado com Pré-Checks

Use o script de deploy automatizado que executa todos os pré-checks:

```bash
# Deploy com tag específica
./scripts/deploy.sh --tag v1.2.3

# Deploy do branch main atual
./scripts/deploy.sh

# Dry run (apenas pré-checks, sem deploy)
./scripts/deploy.sh --dry-run

# Deploy pulando testes (NÃO RECOMENDADO)
./scripts/deploy.sh --tag v1.2.3 --skip-tests
```

**O script de deploy automaticamente:**
1. ✅ Verifica se está no branch correto (main)
2. ✅ Verifica se working directory está limpo
3. ✅ Verifica conexão com remote
4. ✅ Verifica variáveis de ambiente necessárias
5. ✅ Verifica se existe backup recente (<24h)
6. ✅ Executa todos os testes
7. ✅ Executa build completo
8. ✅ Cria backup pré-deploy
9. ✅ Faz checkout da tag (se especificada)
10. ✅ Instala dependências
11. ✅ Executa build de produção
12. ✅ Executa smoke tests pós-deploy
13. ✅ Rollback automático se smoke tests falharem

**Exemplo de saída:**

```
================================
GSA AUTOMOTIVE - DEPLOY TOOL
================================

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 RUNNING PRE-DEPLOYMENT CHECKS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[1] Verificando repositório Git...
✓ Git repository found

[2] Verificando branch correto...
✓ On correct branch: main

[3] Verificando git status limpo...
✓ Working directory is clean

[4] Verificando conexão com remote...
✓ Remote connection OK

[5] Verificando se está atualizado com remote...
✓ Up to date with remote

[6] Verificando variáveis de ambiente necessárias...
✓ All required environment variables present

[7] Verificando dependências instaladas...
✓ Dependencies check OK

[8] Verificando backup recente (<24h)...
✓ Recent backup found: backups/backup-2025-10-30.json (5h ago)

[9] Executando testes...
✓ All tests passed

[10] Verificando se build é bem-sucedido...
✓ Build successful

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PRE-CHECKS SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total checks: 10
Passed: 10
Failed: 0

✓ All pre-deployment checks passed!
```

#### Opção Alternativa: Deploy Manual

Se preferir deploy manual:

```bash
# 1. Checkout da versão
git checkout v1.2.3

# 2. Instalar dependências
bun install

# 3. Build
bun run build

# 4. Iniciar aplicação
bun run start
```

**⚠️ Atenção:** Deploy manual não executa pré-checks automaticamente!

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

### Antes do Deploy (Pré-Checks Automáticos)

Quando usar `./scripts/deploy.sh`, estes checks são feitos automaticamente:

- [x] ✅ Repositório Git válido
- [x] ✅ Branch correto (main/master)
- [x] ✅ Working directory limpo (sem uncommitted changes)
- [x] ✅ Conexão com remote funcionando
- [x] ✅ Atualizado com remote
- [x] ✅ Variáveis de ambiente necessárias presentes
- [x] ✅ Dependências instaladas
- [x] ✅ Backup recente existe (<24h)
- [x] ✅ Todos os testes passando
- [x] ✅ Build bem-sucedido

### Antes do Deploy (Checagem Manual Adicional)

- [ ] Código revisado (code review)
- [ ] Release tag criada com `./scripts/release.sh`
- [ ] Changelog atualizado
- [ ] Métricas de build verificadas (`./scripts/build-metrics.sh averages`)
- [ ] Performance do build aceitável (sem etapas >2min)
- [ ] Comunicação com equipe sobre deploy

### Durante o Deploy

**Se usar `./scripts/deploy.sh` (recomendado):**
- [x] ✅ Tudo automatizado pelo script

**Se deploy manual:**
- [ ] Pull do código atualizado
- [ ] Checkout da tag de release
- [ ] Dependências instaladas (`bun install`)
- [ ] Build executado (`bun run build`)
- [ ] Aplicação iniciada (`bun run start`)

### Após o Deploy

**Se usar `./scripts/deploy.sh`:**
- [x] ✅ Smoke tests executados automaticamente
- [ ] Verificação manual do frontend
- [ ] Verificação manual do backend
- [ ] Logs sem erros críticos
- [ ] Monitoramento ativo por 30 minutos

**Se deploy manual:**
- [ ] Executar smoke tests: `./scripts/run-smoke-tests.sh`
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

# Logs de deploy (gerados pelo deploy.sh)
tail -f logs/deploy-*.log

# Logs de release
tail -f logs/release-*.log

# Logs de smoke tests
tail -f logs/smoke-tests-*.log

# Logs de build metrics
tail -f logs/build-metrics-*.json
```

### Health Check

```bash
# Health check endpoint
curl http://localhost:5000/health

# Com detalhes
curl -v http://localhost:5000/health
```

### Métricas de Aplicação

Monitorar após deploy (primeiros 30 minutos):
- Taxa de erro (deve ser <1%)
- Tempo de resposta (deve ser <500ms)
- CPU usage (deve ser <70%)
- Memory usage (deve ser <80%)
- Request rate (comparar com baseline)
- Database connection pool (sem esgotamento)

### Métricas de Build

Comparar com builds anteriores:

```bash
# Ver médias históricas
./scripts/build-metrics.sh averages

# Ver última sessão de build
ls -lt logs/build-session-*.json | head -n 1 | xargs cat | jq '.'
```

**Indicadores de alerta:**
- Build time aumentou >50% comparado à média
- Alguma etapa levou >2 minutos
- Build falhou em alguma etapa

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

## 🚀 Scripts de Deploy Disponíveis

### `./scripts/deploy.sh`
Deploy automatizado com pré-checks completos e rollback automático.

**Uso:**
```bash
./scripts/deploy.sh [--tag v1.2.3] [--dry-run] [--skip-tests] [--skip-backup]
```

**Recursos:**
- ✅ Pré-checks automáticos (10 verificações)
- ✅ Backup automático pré-deploy
- ✅ Smoke tests pós-deploy
- ✅ Rollback automático em caso de falha
- ✅ Logging completo

### `./scripts/build-metrics.sh`
Rastreamento de performance de build.

**Uso:**
```bash
./scripts/build-metrics.sh [track|full-build|averages|clean]
```

**Recursos:**
- ✅ Rastreamento de tempo por etapa
- ✅ Identificação de gargalos (>60s)
- ✅ Médias históricas (7 dias)
- ✅ Relatórios em JSON

### `./scripts/rollback.sh`
Rollback rápido para versão anterior.

**Uso:**
```bash
./scripts/rollback.sh [tag]
```

**Recursos:**
- ✅ Lista últimas 10 releases
- ✅ Backup antes do rollback
- ✅ Sanity checks pós-rollback
- ✅ SLA: <5 minutos

### `./scripts/release.sh`
Criação de releases com versionamento semântico.

**Uso:**
```bash
./scripts/release.sh
```

**Recursos:**
- ✅ Versionamento semântico automático
- ✅ Atualização de CHANGELOG.md
- ✅ Criação de tags anotadas
- ✅ Push opcional para remote

## 💡 Melhores Práticas

### Antes de Fazer Deploy

1. **Sempre executar dry-run primeiro:**
   ```bash
   ./scripts/deploy.sh --dry-run
   ```

2. **Verificar métricas de build:**
   ```bash
   ./scripts/build-metrics.sh averages
   ```

3. **Garantir backup recente:**
   ```bash
   ls -lth backups/ | head -n 5
   ```

4. **Comunicar deploy à equipe**

### Durante o Deploy

1. **Usar deploy automatizado:**
   ```bash
   ./scripts/deploy.sh --tag v1.2.3
   ```

2. **Monitorar logs em tempo real:**
   ```bash
   tail -f logs/deploy-*.log
   ```

3. **Ter rollback pronto:**
   - Script de rollback disponível
   - Tag anterior conhecida

### Após o Deploy

1. **Verificar smoke tests passaram**
2. **Monitorar logs por 30 minutos**
3. **Fazer verificação manual da funcionalidade crítica**
4. **Atualizar documentação se necessário**

### Em Caso de Problemas

1. **Rollback imediato:**
   ```bash
   ./scripts/rollback.sh v1.2.2
   ```

2. **Investigar logs:**
   ```bash
   tail -n 100 logs/deploy-*.log
   tail -n 100 logs/app-*.log
   ```

3. **Executar smoke tests manualmente:**
   ```bash
   ./scripts/run-smoke-tests.sh
   ```

## 🎯 SLAs de Deploy

- **Pré-checks completos:** <2 minutos
- **Deploy completo:** <10 minutos
- **Smoke tests:** <30 segundos
- **Rollback:** <5 minutos
- **Downtime:** 0 (deploy sem downtime)

---

**Última atualização:** 2025-10-31 (SPRINT 4 - Build Metrics + Deploy Script)
