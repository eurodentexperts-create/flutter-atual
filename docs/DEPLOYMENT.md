# GSA Automotive - Guia de Deployment

> **SLA de Rollback:** Rollback completo em **menos de 30 minutos** em caso de emergência

## 📋 Índice

1. [Processo de Deploy](#processo-de-deploy)
2. [Criação de Releases](#criação-de-releases)
3. [Rollback em Emergência](#rollback-em-emergência)
4. [Smoke Tests Automáticos](#smoke-tests-automáticos)
5. [Troubleshooting](#troubleshooting)
6. [Checklist Pré-Deploy](#checklist-pré-deploy)

---

## Processo de Deploy

### Pré-requisitos

- Git configurado e acesso ao repositório
- Bun ou NPM instalado
- Acesso ao servidor de produção
- Variáveis de ambiente configuradas (`.env`)
- Credenciais de teste válidas

### Deploy Step-by-Step

#### 1. Preparação

```bash
# 1.1. Verifique se está na branch correta
git checkout main
git pull origin main

# 1.2. Verifique se há mudanças não commitadas
git status

# 1.3. Execute os testes localmente
bun run check          # TypeScript check
bun run dev           # Teste local
```

#### 2. Criação de Release

```bash
# 2.1. Execute o script de release
./scripts/release.sh

# O script irá:
# - Mostrar as últimas 10 releases
# - Sugerir próxima versão (PATCH, MINOR, MAJOR)
# - Solicitar mensagem de release
# - Atualizar CHANGELOG.md
# - Criar tag Git anotada
# - Push automático para remote (opcional)
```

**Tipos de Versão:**

- **PATCH** (1.0.0 → 1.0.1): Correções de bugs, sem breaking changes
- **MINOR** (1.0.0 → 1.1.0): Novas features, backwards compatible
- **MAJOR** (1.0.0 → 2.0.0): Breaking changes, incompatibilidade com versão anterior

#### 3. Build e Deploy

```bash
# 3.1. Build da aplicação
bun run build

# 3.2. Deploy para produção
# (comando específico do seu provedor)
# Exemplo Replit:
# - Push para branch main
# - A aplicação será automaticamente deployada

# Exemplo servidor próprio:
scp -r dist/ user@server:/var/www/gsa
ssh user@server 'cd /var/www/gsa && bun run start'
```

#### 4. Verificação Pós-Deploy

```bash
# 4.1. Execute os smoke tests
BASE_URL=https://seu-dominio.com ./scripts/smoke-tests.sh

# 4.2. Verifique os logs
# - Cheque logs de erro no servidor
# - Monitore Sentry (se configurado)

# 4.3. Teste manual
# - Acesse a aplicação
# - Teste fluxo crítico: login → dashboard → CRUD básico
```

---

## Criação de Releases

### Uso do Script de Release

O script `scripts/release.sh` automatiza todo o processo de versionamento:

```bash
# Execução interativa (recomendado)
./scripts/release.sh

# O script irá:
# 1. Verificar mudanças não commitadas
# 2. Exibir versão atual
# 3. Sugerir próximas versões
# 4. Solicitar tipo de versão
# 5. Solicitar mensagem de release
# 6. Atualizar CHANGELOG.md automaticamente
# 7. Criar tag Git anotada
# 8. Fazer commit do changelog
# 9. Oferecer push para remote
```

### Exemplo de Fluxo

```bash
$ ./scripts/release.sh

================================
GSA AUTOMOTIVE - RELEASE TOOL
================================

[INFO] Current version: v1.2.3

Suggested versions:
1) PATCH - v1.2.4  (bug fixes)
2) MINOR - v1.3.0  (new features, backwards compatible)
3) MAJOR - v2.0.0  (breaking changes)
4) CUSTOM - specify your own version

Select version type (1-4): 2

Enter release message (description of changes):
> Adiciona módulo de pagamentos e melhora performance do dashboard

Creating release v1.3.0
Message: Adiciona módulo de pagamentos e melhora performance do dashboard

Confirm release creation? (yes/no): yes

✓ Changelog updated
✓ Tag v1.3.0 created

Push tag to remote? (yes/no): yes

✓ Tag pushed to remote
✓ Release v1.3.0 created successfully!
```

### Estrutura das Tags

Cada tag contém:

- **Versão semântica**: v1.2.3
- **Timestamp**: Data e hora de criação
- **Mensagem**: Descrição das mudanças
- **Changelog**: Commits desde última release

```bash
# Ver detalhes de uma tag
git show v1.2.3

# Listar todas as tags
git tag -l

# Ver changelog de uma tag
git tag -l -n99 v1.2.3
```

---

## Rollback em Emergência

### ⚠️ Quando Fazer Rollback

Execute rollback imediatamente se:

- Deploy causa erro crítico em produção
- Smoke tests falham consistentemente
- Perda de dados detectada
- Performance degradada severamente
- Vulnerabilidade de segurança introduzida

### Processo de Rollback (< 30 min)

#### Método 1: Rollback Automático (Recomendado)

```bash
# 1. Execute o script de rollback
./scripts/rollback.sh

# O script irá:
# - Listar as últimas 10 releases
# - Solicitar tag de destino
# - Criar backup automático do estado atual
# - Fazer checkout da tag selecionada
# - Reinstalar dependências
# - Executar sanity checks
# - Rodar smoke tests (se disponível)

# 2. Exemplo de execução
$ ./scripts/rollback.sh

================================
GSA AUTOMOTIVE - ROLLBACK TOOL
================================

📋 Last 10 releases/tags:

 1) v1.3.0         [abc123] Adiciona módulo de pagamentos
    Date: 2025-10-30 15:30:00 ← CURRENT

 2) v1.2.5         [def456] Correção de bugs críticos
    Date: 2025-10-29 10:15:00

 3) v1.2.4         [ghi789] Melhoria de performance
    Date: 2025-10-28 08:45:00

Enter tag name to rollback (or 'q' to quit): v1.2.5

Rollback Summary:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Target Tag:    v1.2.5
Current Branch: main
Backup Dir:    backups/rollback
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  WARNING: This will rollback your code to v1.2.5
A backup will be created before rollback.

Are you sure you want to continue? (yes/no): yes

✓ Backup created
✓ Rollback to v1.2.5 completed
✓ Sanity checks completed
✓ Smoke tests passed

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Rollback completed successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

#### Método 2: Rollback Manual

Se o script não estiver disponível:

```bash
# 1. Backup do estado atual
tar -czf backup-$(date +%Y%m%d-%H%M%S).tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    .

# 2. Checkout da tag desejada
git checkout v1.2.5

# 3. Reinstalar dependências
bun install

# 4. Rebuild (se necessário)
bun run build

# 5. Restart da aplicação
bun run start

# 6. Verificar com smoke tests
./scripts/smoke-tests.sh
```

### Restauração de Backup

Se o rollback falhar, você pode restaurar do backup:

```bash
# Localizar o último backup
cat backups/rollback/latest-rollback-backup.txt

# Restaurar do backup
tar -xzf backups/rollback/backup-before-rollback-to-v1.2.5-20251030-153000.tar.gz

# Reinstalar dependências
bun install

# Verificar
./scripts/smoke-tests.sh
```

---

## Smoke Tests Automáticos

### O Que São Smoke Tests

Smoke tests são testes rápidos que verificam se as funcionalidades críticas da aplicação estão funcionando após um deploy ou rollback.

### Endpoints Testados

1. **Health Check** (`GET /health`)
   - Verifica se o servidor está respondendo
   - Timeout: 30s

2. **Autenticação** (`POST /api/login`)
   - Testa login com credenciais de teste
   - Obtém access token para testes subsequentes
   - Timeout: 30s

3. **Service Orders** (`GET /api/service-orders`)
   - Verifica endpoint de ordens de serviço
   - Requer autenticação
   - Timeout: 30s

4. **Clients** (`GET /api/clients`)
   - Verifica endpoint de clientes
   - Requer autenticação
   - Timeout: 30s

### Executando Smoke Tests

#### Servidor Local

```bash
# Smoke tests no localhost (padrão)
./scripts/smoke-tests.sh

# Output esperado:
================================
GSA AUTOMOTIVE - SMOKE TESTS
================================
[INFO] Base URL: http://localhost:5000
[INFO] Timeout: 30s per test

✓ Server is ready

[Test 1/4] Health Check
✓ Health check passed (HTTP 200)

[Test 2/4] Authentication
✓ Authentication passed (HTTP 200)
[INFO] Access token obtained (128 chars)

[Test 3/4] Service Orders Endpoint
✓ Service orders endpoint passed (HTTP 200)

[Test 4/4] Clients Endpoint
✓ Clients endpoint passed (HTTP 200)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SMOKE TESTS SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Tests:   4
Passed:        4
Failed:        0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Success Rate:  100%

✓ All smoke tests passed!
```

#### Servidor Remoto/Produção

```bash
# Smoke tests em produção
BASE_URL=https://seu-dominio.com ./scripts/smoke-tests.sh

# Com credenciais customizadas
BASE_URL=https://seu-dominio.com \
TEST_USERNAME=test_user \
TEST_PASSWORD=test_pass \
./scripts/smoke-tests.sh
```

### Exit Codes

- **0**: Todos os testes passaram ✅
- **1**: Pelo menos um teste falhou ❌

### Integração em CI/CD

```bash
# Em seu pipeline de CI/CD
- name: Run Smoke Tests
  run: |
    ./scripts/smoke-tests.sh
    if [ $? -ne 0 ]; then
      echo "Smoke tests failed! Rolling back..."
      ./scripts/rollback.sh v1.2.5
      exit 1
    fi
```

---

## Troubleshooting

### Problema: Script de rollback falha

**Sintoma:**
```
[ERROR] Failed to checkout tag v1.2.5
```

**Solução:**
```bash
# Verificar se a tag existe
git tag -l | grep v1.2.5

# Se não existir, listar tags disponíveis
git tag -l --sort=-creatordate | head -n 10

# Fazer rollback manual
git checkout <tag-disponivel>
bun install
```

### Problema: Smoke tests falham

**Sintoma:**
```
✗ Authentication failed (HTTP 401)
```

**Solução:**
```bash
# Verificar credenciais de teste
echo $TEST_USERNAME
echo $TEST_PASSWORD

# Usar credenciais corretas
TEST_USERNAME=admin \
TEST_PASSWORD=admin \
./scripts/smoke-tests.sh

# Verificar se usuário de teste existe no banco
# (via interface admin ou SQL)
```

### Problema: Servidor não responde

**Sintoma:**
```
[ERROR] Server did not become ready after 30s
```

**Solução:**
```bash
# Verificar se servidor está rodando
curl http://localhost:5000/health

# Iniciar servidor se necessário
bun run dev

# Verificar logs
tail -f logs/app.log

# Verificar porta em uso
lsof -i :5000
```

### Problema: Tag duplicada

**Sintoma:**
```
[ERROR] Tag v1.3.0 already exists
```

**Solução:**
```bash
# Opção 1: Deletar tag local e remota (cuidado!)
git tag -d v1.3.0
git push origin :refs/tags/v1.3.0

# Opção 2: Usar próxima versão
./scripts/release.sh
# Selecionar v1.3.1 ou v1.4.0
```

---

## Checklist Pré-Deploy

Use este checklist antes de cada deploy:

### Código

- [ ] Todos os testes passam localmente
- [ ] TypeScript compila sem erros (`bun run check`)
- [ ] Não há console.logs desnecessários
- [ ] Código revisado por outro desenvolvedor (PR review)
- [ ] Branch main está atualizada (`git pull origin main`)

### Ambiente

- [ ] Variáveis de ambiente configuradas (`.env`)
- [ ] Secrets configurados no servidor de produção
- [ ] Backup do banco de dados realizado (se aplicável)
- [ ] Cloudinary configurado (se usando upload de imagens)

### Testes

- [ ] Smoke tests passam localmente
- [ ] Endpoints críticos testados manualmente
- [ ] Performance acceptable (tempo de resposta < 2s)

### Documentação

- [ ] CHANGELOG.md atualizado
- [ ] Versão incrementada corretamente (MAJOR/MINOR/PATCH)
- [ ] Mensagem de release descritiva

### Rollback

- [ ] Tag da versão anterior anotada
- [ ] Script de rollback testado e funcional
- [ ] Backup disponível para restauração rápida

### Comunicação

- [ ] Equipe notificada sobre deploy
- [ ] Janela de manutenção comunicada (se necessário)
- [ ] Plano de rollback comunicado

---

## SLA e Métricas

### Service Level Agreement

- **Tempo de Deploy:** < 15 minutos
- **Tempo de Rollback:** < 30 minutos
- **Uptime Alvo:** 99.5%
- **Tempo de Resposta dos Smoke Tests:** < 5 segundos por endpoint

### Métricas de Sucesso

Após cada deploy, medir:

- Tempo total de deploy
- Número de smoke tests que passaram/falharam
- Tempo de resposta dos endpoints
- Erros em logs de produção nas primeiras 2 horas
- Necessidade de rollback (sim/não)

### Logging

Todos os scripts geram logs em:

- `logs/rollback-YYYYMMDD-HHMMSS.log`
- `logs/release-YYYYMMDD-HHMMSS.log`
- `logs/smoke-tests-YYYYMMDD-HHMMSS.log`

Mantenha logs por pelo menos 30 dias para auditoria.

---

## Contatos e Suporte

Em caso de problemas críticos durante deploy:

1. Execute rollback imediatamente: `./scripts/rollback.sh`
2. Verifique logs: `tail -f logs/*.log`
3. Execute smoke tests: `./scripts/smoke-tests.sh`
4. Notifique a equipe
5. Documente o incidente em `logs/incidents/`

---

**Última atualização:** 2025-10-30  
**Versão do documento:** 1.0.0
