#!/usr/bin/env bash

# Script de validação para GitHub Actions
# Verifica se tudo está configurado corretamente antes do push

echo "🔍 Validando configuração do GitHub Actions..."
echo ""

ERRORS=0
WARNINGS=0

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

check_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

check_warn() {
    echo -e "${YELLOW}⚠${NC} $1"
    ((WARNINGS++))
}

check_fail() {
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
}

# 1. Verificar se workflows existem
echo "📋 Verificando workflows..."
if [ -f ".github/workflows/build-android.yml" ]; then
    check_pass "build-android.yml encontrado"
else
    check_fail "build-android.yml NÃO encontrado"
fi

if [ -f ".github/workflows/nightly-build.yml" ]; then
    check_pass "nightly-build.yml encontrado"
else
    check_warn "nightly-build.yml não encontrado (opcional)"
fi

if [ -f ".github/workflows/quick-build.yml" ]; then
    check_pass "quick-build.yml encontrado"
else
    check_warn "quick-build.yml não encontrado (opcional)"
fi

echo ""

# 2. Verificar estrutura Android
echo "📱 Verificando projeto Android..."
if [ -d "android" ]; then
    check_pass "Pasta android/ existe"
else
    check_fail "Pasta android/ NÃO existe - rode 'npx cap add android'"
fi

if [ -f "android/gradlew" ]; then
    check_pass "gradlew encontrado"
else
    check_fail "android/gradlew NÃO encontrado"
fi

if [ -f "android/build.gradle" ]; then
    check_pass "build.gradle encontrado"
else
    check_fail "android/build.gradle NÃO encontrado"
fi

echo ""

# 3. Verificar Capacitor
echo "⚡ Verificando Capacitor..."
if [ -f "capacitor.config.ts" ]; then
    check_pass "capacitor.config.ts encontrado"
else
    check_fail "capacitor.config.ts NÃO encontrado"
fi

# Verificar se webDir está correto
if grep -q "webDir: 'dist/public'" capacitor.config.ts 2>/dev/null; then
    check_pass "webDir configurado corretamente (dist/public)"
else
    check_warn "webDir pode estar incorreto - verifique capacitor.config.ts"
fi

echo ""

# 4. Verificar package.json
echo "📦 Verificando package.json..."
if [ -f "package.json" ]; then
    check_pass "package.json encontrado"
    
    # Verificar scripts
    if grep -q '"build"' package.json; then
        check_pass "Script 'build' encontrado"
    else
        check_fail "Script 'build' NÃO encontrado em package.json"
    fi
    
    # Verificar versão
    VERSION=$(grep '"version"' package.json | head -1 | sed 's/.*: "\(.*\)".*/\1/')
    if [ -n "$VERSION" ]; then
        check_pass "Versão atual: $VERSION"
    else
        check_warn "Versão não encontrada em package.json"
    fi
else
    check_fail "package.json NÃO encontrado"
fi

echo ""

# 5. Verificar .gitignore
echo "🔒 Verificando .gitignore..."
if [ -f ".gitignore" ]; then
    check_pass ".gitignore encontrado"
    
    # Verificar se keystore está ignorada
    if grep -q "\.jks\|\.keystore\|key\.properties" .gitignore; then
        check_pass "Keystores estão no .gitignore"
    else
        check_warn "Adicione *.jks, *.keystore e key.properties ao .gitignore"
    fi
else
    check_warn ".gitignore não encontrado"
fi

echo ""

# 6. Verificar se keystore de release existe (aviso)
echo "🔐 Verificando keystore..."
if [ -f "android/app/euro-dent-release-key.jks" ] || [ -f "android/app/release.keystore" ]; then
    check_warn "Keystore de release encontrada - CERTIFIQUE-SE que está no .gitignore!"
else
    check_warn "Keystore de release não encontrada - você precisará configurar secrets no GitHub"
fi

echo ""

# 7. Verificar se pode buildar
echo "🔨 Verificando build..."
if command -v bun &> /dev/null; then
    check_pass "Bun instalado: $(bun --version)"
else
    check_fail "Bun NÃO instalado - necessário para build"
fi

if [ -d "node_modules" ]; then
    check_pass "node_modules existe"
else
    check_warn "node_modules não existe - rode 'bun install'"
fi

echo ""

# 8. Resumo
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 RESUMO DA VALIDAÇÃO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ Tudo certo!${NC} Pode fazer push para o GitHub."
    echo ""
    echo "Próximos passos:"
    echo "1. git add .github/"
    echo "2. git commit -m 'ci: add GitHub Actions workflows'"
    echo "3. git push origin main"
    echo ""
    echo "Depois do push:"
    echo "• Vá para Actions no GitHub"
    echo "• Execute 'Build Android APK' manualmente"
    echo "• Configure secrets se quiser release builds"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ $WARNINGS avisos encontrados${NC}"
    echo "Pode continuar, mas revise os avisos acima."
    echo ""
    exit 0
else
    echo -e "${RED}✗ $ERRORS erros encontrados${NC}"
    if [ $WARNINGS -gt 0 ]; then
        echo -e "${YELLOW}⚠ $WARNINGS avisos encontrados${NC}"
    fi
    echo ""
    echo "Corrija os erros antes de fazer push."
    exit 1
fi
