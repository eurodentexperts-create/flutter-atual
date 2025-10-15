# Comandos de Teste

## Testes Unitários
```bash
# Rodar todos os testes
npx vitest

# Rodar testes com UI
npx vitest --ui

# Rodar testes uma vez (CI)
npx vitest run

# Rodar testes com cobertura
npx vitest run --coverage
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
npm run check

# Rodar testes
npx vitest run

# Pipeline completo
npm run check && npx vitest run
```
