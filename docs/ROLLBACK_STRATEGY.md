# 🔙 GSA Automotive - Estratégia de Rollback

## 📖 Visão Geral

Este documento descreve a estratégia completa de rollback para o GSA Automotive. O objetivo é garantir que podemos reverter deploys problemáticos em **menos de 5 minutos**.

## ⚡ Rollback Rápido (Quick Start)

### Quando fazer rollback?

Execute rollback imediatamente se:

- ❌ **Smoke tests falhando** após deploy
- ❌ **Erros críticos** em produção (5xx errors)
- ❌ **Funcionalidade principal quebrada** (login, dashboard, etc.)
- ❌ **Performance degradada** (>50% slower)
- ❌ **Taxa de erro elevada** (>5%)
- ❌ **Database migration falhou**

### Como fazer rollback?

```bash
# Passo 1: Listar releases disponíveis
./scripts/rollback.sh

# Passo 2: Escolher versão para rollback
./scripts/rollback.sh v1.2.2

# Passo 3: Confirmar quando solicitado
# Digite "yes" para confirmar

# Passo 4: Aguardar conclusão
# O script executará automaticamente:
# - Backup do estado atual
# - Checkout da tag
# - Instalação de dependências
# - Sanity checks
# - Smoke tests
```

**Tempo esperado:** 3-5 minutos

## 🛠️ Processo Detalhado de Rollback

### 1. Identificação do Problema

Antes de fazer rollback, identificar:

1. **Qual é o problema?**
   - Erro específico
   - Funcionalidade afetada
   - Usuários impactados

2. **Quando começou?**
   - Após qual deploy?
   - Há quanto tempo?

3. **Severidade**
   - Crítico (afeta todos os usuários)
   - Alto (afeta funcionalidade principal)
   - Médio (afeta funcionalidade secundária)
   - Baixo (cosmético)

### 2. Decisão de Rollback

| Severidade | Ação | Tempo de Decisão |
|------------|------|------------------|
| Crítico | Rollback imediato | <5 min |
| Alto | Rollback se não resolver em 15 min | 15 min |
| Médio | Avaliar fix vs rollback | 30 min |
| Baixo | Fix forward (não fazer rollback) | N/A |

### 3. Execução do Rollback

#### 3.1. Preparação

```bash
# 1. Notificar equipe
echo "Iniciando rollback para v1.2.2" | tee -a logs/rollback.log

# 2. Verificar releases disponíveis
./scripts/rollback.sh
# Saída mostra últimas 10 releases com datas

# 3. Identificar versão estável anterior
# Escolher última versão conhecida como estável
```

#### 3.2. Backup Automático

O script cria backup automaticamente:

```bash
# Backup criado em:
backups/rollback/backup-before-rollback-to-v1.2.2-YYYYMMDD-HHMMSS.tar.gz

# Contém:
# - Código atual (exceto node_modules, .git, dist)
# - Estado do Git (stash)
```

#### 3.3. Rollback de Código

```bash
# Executado automaticamente pelo script:
git stash push -u -m "Auto-stash before rollback to v1.2.2"
git checkout v1.2.2
bun install
```

#### 3.4. Verificação Pós-Rollback

O script executa automaticamente:

1. **Sanity Checks**
   - ✅ package.json existe
   - ✅ node_modules instalado
   - ✅ .env configurado
   - ✅ Arquivos críticos presentes

2. **Smoke Tests**
   - ✅ Health check
   - ✅ Authentication
   - ✅ Endpoints críticos
   - ✅ Frontend carrega

### 4. Confirmação de Sucesso

Após rollback, verificar:

```bash
# 1. Versão atual
git describe --tags
# Deve mostrar: v1.2.2

# 2. Smoke tests
./scripts/run-smoke-tests.sh
# Todos os testes devem passar

# 3. Health check
curl http://localhost:5000/health
# Deve retornar: 200 OK

# 4. Logs
tail -f logs/app-*.log
# Sem erros críticos
```

## 🗄️ Rollback de Banco de Dados

**IMPORTANTE:** Este projeto **NÃO faz rollback automático de banco de dados** por segurança.

### Se Migration Falhou

1. **Rollback do código** (como descrito acima)

2. **Migration já aplicada?**
   - Se SIM: **NÃO fazer rollback manual da migration**
   - Se NÃO: Apenas rollback do código é suficiente

3. **Database está inconsistente?**
   - Consultar DBA
   - Restaurar backup se necessário
   - **NUNCA** executar SQL manual sem aprovação

### Backup de Banco de Dados

Backups automáticos são criados:

```bash
# Diariamente às 23:30
backups/backup-YYYY-MM-DDTHH-MM-SS.json

# Último backup
backups/backup-latest.json
```

Para restaurar backup manualmente (apenas em emergência):

```bash
# NÃO EXECUTAR SEM APROVAÇÃO
# Consultar DBA primeiro

# Ver backup disponível
ls -lh backups/

# Restaurar (exemplo - NÃO EXECUTAR)
# psql $DATABASE_URL < backups/backup-latest.sql
```

## 🧪 Testes Pós-Rollback

### Smoke Tests Automáticos

Executados automaticamente pelo script de rollback:

```bash
# Testes executados:
✅ GET /health → 200 OK
✅ POST /api/auth/login → 401 (sem credenciais)
✅ GET /api/csrf-token → 200
✅ GET /api/dashboard/stats → 401 (não autenticado)
✅ GET /api/user → 401
✅ GET /api/service-orders → 401
✅ GET /api/clients → 401
✅ GET / → 200 (frontend)
```

### Testes Manuais Recomendados

Após rollback bem-sucedido:

1. **Login**
   - [ ] Consegue fazer login
   - [ ] Recebe access token
   - [ ] Redirecionado para dashboard

2. **Dashboard**
   - [ ] Estatísticas carregam
   - [ ] Gráficos aparecem
   - [ ] Dados corretos

3. **Funcionalidades Principais**
   - [ ] Criar service order
   - [ ] Ver clientes
   - [ ] Gerar orçamento
   - [ ] Ver relatórios

4. **Navegação**
   - [ ] Menu funciona
   - [ ] Rotas funcionam
   - [ ] Sem erros no console

## 📊 Monitoramento Pós-Rollback

### Métricas a Monitorar

Nos primeiros 30 minutos após rollback:

| Métrica | Alvo | Ação se Fora do Alvo |
|---------|------|----------------------|
| Taxa de erro | <1% | Investigar logs |
| Tempo de resposta | <500ms | Verificar performance |
| CPU usage | <70% | Verificar processos |
| Memory usage | <80% | Restart se necessário |
| Smoke tests | 100% pass | Re-rollback se falhar |

### Logs a Verificar

```bash
# 1. Log do rollback
tail -f logs/rollback-*.log

# 2. Log da aplicação
tail -f logs/app-*.log

# 3. Log de smoke tests
tail -f logs/smoke-tests-*.log

# 4. Erros recentes
grep ERROR logs/app-*.log | tail -n 20
```

## 🚨 Cenários de Rollback

### Cenário 1: Deploy com Bug Crítico

```bash
# Sintoma: Login não funciona após deploy v1.3.0

# Ação:
./scripts/rollback.sh v1.2.5  # Última versão estável

# Verificação:
./scripts/run-smoke-tests.sh
# Login manual
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'
```

### Cenário 2: Performance Degradada

```bash
# Sintoma: Endpoints 3x mais lentos após v1.4.0

# Ação:
./scripts/rollback.sh v1.3.9

# Verificação:
# Testar tempo de resposta
time curl http://localhost:5000/api/dashboard/stats
# Deve ser <500ms
```

### Cenário 3: Migration Falhou

```bash
# Sintoma: Migration error durante deploy

# Ação 1: Rollback código
./scripts/rollback.sh v1.2.8

# Ação 2: Verificar estado da migration
# Ver logs de migration
grep "migration" logs/app-*.log

# Ação 3: NÃO tocar no banco
# Consultar DBA se necessário
```

### Cenário 4: Frontend Quebrado

```bash
# Sintoma: Tela branca após deploy

# Ação:
./scripts/rollback.sh v1.5.2

# Verificação:
# Abrir browser e testar
# Verificar console do browser (F12)
curl -I http://localhost:5000/
# Deve retornar 200
```

## 🔄 Rollback de Rollback (Re-Deploy)

Se rollback foi feito por engano:

```bash
# 1. Verificar qual era a versão atual
cat backups/rollback/latest-rollback-backup.txt

# 2. Ver tag da versão
git log --oneline -5

# 3. Re-deploy para versão correta
git checkout v1.3.0
bun install
bun run build
./scripts/run-smoke-tests.sh
```

## 📋 Checklist de Rollback

### Antes do Rollback

- [ ] Problema identificado e documentado
- [ ] Severidade avaliada (crítico/alto/médio/baixo)
- [ ] Equipe notificada
- [ ] Versão de rollback escolhida
- [ ] Backup verificado (existe e é recente)

### Durante o Rollback

- [ ] Script de rollback executado: `./scripts/rollback.sh vX.Y.Z`
- [ ] Backup automático criado
- [ ] Checkout da tag realizado
- [ ] Dependências instaladas
- [ ] Sanity checks passaram
- [ ] Smoke tests passaram

### Após o Rollback

- [ ] Versão confirmada: `git describe --tags`
- [ ] Health check retorna 200
- [ ] Smoke tests manuais executados
- [ ] Testes de funcionalidade principais OK
- [ ] Logs sem erros críticos
- [ ] Métricas normalizadas
- [ ] Equipe notificada do sucesso
- [ ] Incidente documentado
- [ ] Post-mortem agendado (se aplicável)

## 🛟 Recuperação de Desastres

Se rollback falhou:

### Opção 1: Rollback Manual

```bash
# 1. Backup do estado atual
tar -czf emergency-backup-$(date +%Y%m%d-%H%M%S).tar.gz \
  --exclude='node_modules' --exclude='.git' .

# 2. Checkout da versão estável
git fetch --tags
git checkout v1.2.5

# 3. Reinstalar tudo
rm -rf node_modules
bun install

# 4. Restart
bun run dev
```

### Opção 2: Restaurar do Backup

```bash
# 1. Encontrar backup
ls -lh backups/rollback/

# 2. Extrair backup
cd ..
tar -xzf gsa-automotive/backups/rollback/backup-*.tar.gz -C gsa-automotive-restore/

# 3. Usar código restaurado
cd gsa-automotive-restore
bun install
bun run dev
```

### Opção 3: Clone Fresh

```bash
# Último recurso - clone limpo
git clone https://github.com/your-org/gsa-automotive.git gsa-clean
cd gsa-clean
git checkout v1.2.5
cp ../gsa-automotive/.env .env
bun install
bun run dev
```

## 📞 Contatos de Emergência

Em caso de problemas graves:

1. **DevOps Lead**: [contato]
2. **DBA**: [contato] (para issues de banco de dados)
3. **Tech Lead**: [contato]
4. **On-call Engineer**: [contato]

## 📚 Referências

- [DEPLOY.md](./DEPLOY.md) - Processo de deploy
- [CHANGELOG.md](../CHANGELOG.md) - Histórico de mudanças
- [scripts/rollback.sh](../scripts/rollback.sh) - Script de rollback
- [scripts/run-smoke-tests.sh](../scripts/run-smoke-tests.sh) - Smoke tests

---

**SLA de Rollback:** <5 minutos  
**Última atualização:** 2025-10-30  
**Versão do documento:** 1.0
