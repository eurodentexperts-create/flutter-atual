# Comandos de Teste

## 🧪 Testes de Regressão (RECOMENDADO)

### Teste de Preservação de Dados
Previne bugs críticos onde campos undefined apagavam dados existentes durante atualizações parciais.

```bash
# Rodar todos os testes de regressão (RECOMENDADO)
./run-tests.sh

# Ou usando bun diretamente
bun run vitest run server/__tests__

# Rodar teste específico do BaseService
bun run vitest run server/__tests__/services/base.service.test.ts

# Rodar teste específico de preservação de dados
bun run vitest run server/__tests__/services/data-preservation.test.ts

# Modo watch (desenvolvimento)
bun run vitest watch server/__tests__
```

**Documentação completa**: Ver `TESTING_GUIDE.md` para detalhes sobre os testes e filosofia de testes.

## Testes Unitários
```bash
# Rodar todos os testes
bun run vitest

# Rodar testes com UI
bun run vitest --ui

# Rodar testes uma vez (CI)
bun run vitest run

# Rodar testes com cobertura
bun run vitest run --coverage
```

## Smoke Tests
```bash
# Testar API básica
curl http://localhost:5000/api/user

# Login
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"senha"}'
```

## CI Pipeline
```bash
# Verificar tipos TypeScript
bun run check

# Rodar testes de regressão
./run-tests.sh

# Pipeline completo
bun run check && ./run-tests.sh
```

## 📊 Cobertura de Testes

### Testes de Regressão Atuais
- ✅ **BaseService.sanitizeUpdate()**: 8 testes de unidade
- ✅ **Data Preservation**: 15+ testes de cenários reais
- ✅ **Services Covered**: Budget, ServiceOrder, User, PaymentRequest, Invoice, CompanySettings, Client, Schedule

### Cenários Testados
- Remoção de campos undefined
- Preservação de valores null, empty strings, zeros, false
- Atualizações parciais (status only, field-specific updates)
- Sequências de updates consecutivos
- Cenários web client e Flutter app

**Total**: 23+ testes de regressão
