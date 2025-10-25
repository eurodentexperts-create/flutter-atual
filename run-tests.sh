#!/bin/bash

# Script para rodar os testes de regressão do sistema GSA
# Uso: ./run-tests.sh

echo "🧪 Executando testes de regressão..."
echo ""

# Rodar todos os testes
bun run vitest run server/__tests__ --reporter=verbose

echo ""
echo "✅ Testes concluídos!"
