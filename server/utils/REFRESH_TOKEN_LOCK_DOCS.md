# SPRINT 2.3: Refresh Token Race Condition Fix

## Problema Identificado

Quando múltiplas requisições simultâneas tentavam usar o mesmo refresh token, ocorriam race conditions:

1. **Token usado 2x antes de ser invalidado**: Duas requisições chegavam simultaneamente, ambas encontravam o token válido no banco, ambas tentavam criar novos tokens
2. **Tokens concorrentes**: Conflitos na criação/deleção de tokens no banco de dados
3. **Inconsistência de estado**: Um token podia ser deletado enquanto outra requisição ainda o estava processando

## Solução Implementada

### 1. Sistema de Locks em Memória (`server/utils/token-lock.ts`)

Criado um sistema de locking em memória que garante:

- **Lock por token**: Cada refresh token tem seu próprio lock
- **Execução serial**: Apenas uma operação por token por vez
- **Timeout automático**: 5 segundos de timeout para prevenir deadlocks
- **Cleanup automático**: Locks são removidos após conclusão ou timeout
- **Logging estruturado**: Winston logging para debugging

#### Funcionalidades principais:

```typescript
// Executar função com lock
await withTokenLock(refreshToken, async () => {
  // Operações críticas aqui
  // Apenas uma execução por token por vez
});

// Obter estatísticas dos locks (debugging)
const stats = getLockStats();

// Limpar todos os locks (emergência/testes)
clearAllLocks();
```

### 2. Aplicação no Endpoint de Refresh (`server/auth.ts`)

O endpoint `/api/auth/refresh` agora:

1. **Valida token**: Verifica se token foi fornecido
2. **Adquire lock**: Usa `withTokenLock()` para proteger seção crítica
3. **Processa dentro do lock**:
   - Busca token no banco
   - Valida expiração
   - Busca dados do usuário
   - Gera novo access token
   - Gera novo refresh token (rotação)
   - Salva novo token no banco
   - Deleta token antigo
4. **Retorna resposta**: Após liberar o lock
5. **Trata erros específicos**: INVALID_TOKEN, TOKEN_EXPIRED, USER_NOT_FOUND

#### Comportamento em Concorrência:

**Cenário**: 5 requisições simultâneas com o mesmo token

1. **Requisição 1**: Adquire lock → processa → sucesso (200 OK)
2. **Requisições 2-5**: Aguardam lock da requisição 1
3. **Após requisição 1 completar**: Token foi deletado
4. **Requisições 2-5**: Tentam processar mas token não existe mais → falham (401)

**Resultado esperado**:
- ✅ 1 sucesso (200 OK)
- ✅ 4 falhas (401 Invalid token)
- ✅ Sem race conditions
- ✅ Sem tokens duplicados

### 3. Timeout e Segurança

#### Timeout de 5 segundos:

```typescript
const LOCK_TIMEOUT_MS = 5000; // 5 segundos
```

**Por que timeout?**
- Previne deadlocks se algo der errado
- Garante que locks não ficam "travados" para sempre
- Logs de erro para investigação

#### Cleanup automático:

```typescript
finally {
  // Limpa timeout
  clearTimeout(metadata.timeoutId);
  // Remove metadata
  lockMetadata.delete(tokenId);
  // Remove lock
  tokenLocks.delete(tokenId);
}
```

### 4. Logging com Winston

Todos os eventos são logados:

```typescript
// Debug: Operações normais
logger.debug('[TokenLock] Acquiring lock', { tokenHash });
logger.debug('[TokenLock] Lock completed successfully', { durationMs });

// Warn: Situações anormais
logger.warn('[TokenLock] Lock already exists, waiting', { tokenHash });

// Error: Problemas críticos
logger.error('[TokenLock] Lock timeout - possible deadlock', { tokenHash });
```

**Segurança**: Tokens são hasheados nos logs (apenas primeiros 8 caracteres)

## Testes

### Teste Automatizado (`server/__tests__/auth-concurrency.test.ts`)

Testes unitários usando Vitest para verificar:

- Múltiplas requisições simultâneas
- Timeout do lock
- Diferentes tokens concorrentes
- Cleanup de locks

### Teste Manual (`server/__tests__/manual-concurrency-test.sh`)

Script bash que:

1. Faz login para obter refresh token
2. Envia 5 requisições simultâneas
3. Analisa resultados
4. Verifica: 1 sucesso, 4 falhas

**Executar**:
```bash
cd server/__tests__
./manual-concurrency-test.sh
```

**Resultado esperado**:
```
✅ TEST PASSED!
Successful refreshes: 1
Failed refreshes: 4
```

## Verificação de Funcionamento

### Logs a observar:

```
[TokenLock] Acquiring lock { tokenHash: 'a1b2c3d4...' }
[TokenLock] Lock completed successfully { tokenHash: 'a1b2c3d4...', durationMs: 45 }
[AUTH] Token refreshed and rotated for user { username: 'admin' }
```

### Testes de concorrência com curl:

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | jq -r '.refreshToken')

# 2. 5 requisições simultâneas
for i in {1..5}; do
  curl -X POST http://localhost:5000/api/auth/refresh \
    -H "Content-Type: application/json" \
    -d "{\"refreshToken\":\"$TOKEN\"}" &
done

# 3. Aguardar e verificar logs
# Deve ver: 1 sucesso (200), 4 falhas (401)
```

## Arquitetura

```
┌─────────────────────────────────────────────────────────┐
│                    Client Requests                      │
│   (5 concurrent requests with same refresh token)      │
└────────────┬───────────┬───────────┬───────────┬────────┘
             │           │           │           │
             ▼           ▼           ▼           ▼
    ┌────────────────────────────────────────────────┐
    │         Token Lock System (Memory)             │
    │  ┌──────────────────────────────────────────┐ │
    │  │  Request 1: ACQUIRED LOCK ✓              │ │
    │  │  Request 2: WAITING...                   │ │
    │  │  Request 3: WAITING...                   │ │
    │  │  Request 4: WAITING...                   │ │
    │  │  Request 5: WAITING...                   │ │
    │  └──────────────────────────────────────────┘ │
    └────────────┬───────────────────────────────────┘
                 │
                 ▼
    ┌────────────────────────────┐
    │  Critical Section          │
    │  - Find token in DB        │
    │  - Validate expiry         │
    │  - Generate new tokens     │
    │  - Update database         │
    │  - Delete old token        │
    └────────────┬───────────────┘
                 │
                 ▼
    ┌────────────────────────────┐
    │  Lock Released             │
    │  Request 1: SUCCESS (200)  │
    └────────────────────────────┘
                 │
                 ▼
    ┌────────────────────────────┐
    │  Waiting requests try      │
    │  Request 2-5: Token gone!  │
    │  Result: 401 Invalid Token │
    └────────────────────────────┘
```

## Impacto no Sistema

### Positivo:
- ✅ **Elimina race conditions** no refresh de tokens
- ✅ **Garante consistência** dos dados
- ✅ **Previne duplicação** de tokens
- ✅ **Melhora segurança** com token rotation confiável
- ✅ **Logs estruturados** para debugging

### Performance:
- ⚡ **Mínimo overhead**: Locks em memória são extremamente rápidos
- ⚡ **Apenas durante concorrência**: Se não há concorrência, execução normal
- ⚡ **Timeout garantido**: Máximo 5s de espera

### Sem mudanças:
- ✅ API pública permanece a mesma
- ✅ Comportamento normal inalterado
- ✅ Backward compatible

## Monitoramento

### Métricas disponíveis:

```typescript
import { getLockStats } from './utils/token-lock';

// Obter estatísticas atuais
const stats = getLockStats();
console.log(stats);
// {
//   activeLocks: 2,
//   locks: [
//     { tokenHash: 'a1b2c3d4...', durationMs: 234 },
//     { tokenHash: 'e5f6g7h8...', durationMs: 145 }
//   ]
// }
```

### Logs a monitorar:

- `[TokenLock] Lock timeout`: Indica possível problema (investigar)
- `[TokenLock] Lock already exists`: Normal em concorrência
- Alto número de locks simultâneos: Possível ataque ou problema no frontend

## Manutenção

### Se houver problemas:

1. **Verificar logs**: Buscar por `[TokenLock]` e `[AUTH]`
2. **Checar locks ativos**: Usar `getLockStats()`
3. **Emergência**: Usar `clearAllLocks()` (apenas em emergência!)

### Debugging:

```typescript
// Em development, logs estão em debug level
// Verá todas as operações do lock

// Em production, apenas info/warn/error
// Menos verboso mas cobre problemas
```

## Conclusão

A implementação resolve completamente o problema de race conditions no refresh token através de:

1. ✅ **Lock em memória** (sem tocar no banco)
2. ✅ **Timeout de 5s** (previne deadlocks)
3. ✅ **Logging com Winston** (debugging e monitoramento)
4. ✅ **Testes de concorrência** (validação)
5. ✅ **Zero breaking changes** (compatibilidade)

O sistema agora garante que apenas uma operação de refresh ocorra por token, eliminando race conditions e garantindo a consistência dos dados.
