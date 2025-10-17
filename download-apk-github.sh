#!/bin/bash

# 📥 Script para baixar APK do GitHub Actions
# Uso: ./download-apk-github.sh

set -e

echo "📥 Baixando último APK gerado..."
echo ""

# Verificar se gh CLI está instalado
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) não está instalado!"
    echo "Execute: sudo apt install gh"
    exit 1
fi

# Pegar último workflow executado
RUN_ID=$(gh run list --workflow=build-android.yml --limit=1 --json databaseId --jq '.[0].databaseId')

if [ -z "$RUN_ID" ]; then
    echo "❌ Nenhum build encontrado!"
    exit 1
fi

echo "🔍 Build ID: $RUN_ID"

# Verificar status
STATUS=$(gh run view "$RUN_ID" --json status --jq '.status')
CONCLUSION=$(gh run view "$RUN_ID" --json conclusion --jq '.conclusion')

echo "📊 Status: $STATUS"

if [ "$STATUS" != "completed" ]; then
    echo "⏳ Build ainda em andamento..."
    echo ""
    echo "Acompanhe com: gh run watch $RUN_ID"
    exit 0
fi

if [ "$CONCLUSION" != "success" ]; then
    echo "❌ Build falhou!"
    echo ""
    echo "Veja os logs com: gh run view $RUN_ID --log"
    exit 1
fi

echo "✅ Build concluído com sucesso!"
echo ""
echo "📦 Baixando APK..."

# Baixar artifact
gh run download "$RUN_ID" --name android-apk --dir .

# Encontrar arquivo APK
APK_FILE=$(find . -maxdepth 1 -name "euro-dent-experts-*.apk" -type f | head -1)

if [ -z "$APK_FILE" ]; then
    echo "❌ APK não encontrado!"
    exit 1
fi

APK_SIZE=$(du -h "$APK_FILE" | cut -f1)

echo ""
echo "✅ APK baixado com sucesso!"
echo ""
echo "📱 Arquivo: $APK_FILE"
echo "📏 Tamanho: $APK_SIZE"
echo ""
echo "📲 Para instalar no Android:"
echo "   1. Transfira o APK para o celular"
echo "   2. Ative 'Instalar apps de fontes desconhecidas'"
echo "   3. Toque no APK para instalar"
