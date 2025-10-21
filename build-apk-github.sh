#!/bin/bash

# 📱 Script para gerar APK via GitHub Actions
# Uso: ./build-apk-github.sh [debug|release]

set -e

BUILD_TYPE="${1:-debug}"

echo "🚀 Iniciando build do APK via GitHub Actions..."
echo "📦 Tipo: $BUILD_TYPE"
echo ""

# Verificar se gh CLI está instalado
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) não está instalado!"
    echo ""
    echo "📥 Instale com:"
    echo "  • Ubuntu/Debian: sudo apt install gh"
    echo "  • macOS: brew install gh"
    echo "  • Windows: winget install GitHub.cli"
    echo ""
    echo "Ou baixe em: https://cli.github.com/"
    exit 1
fi

# Verificar se está autenticado
if ! gh auth status &> /dev/null; then
    echo "🔐 GitHub CLI não está autenticado!"
    echo ""
    echo "Execute: gh auth login"
    exit 1
fi

# Fazer commit e push das mudanças (se houver)
if [[ -n $(git status -s) ]]; then
    echo "📝 Detectadas mudanças locais. Fazendo commit..."
    git add .
    git commit -m "chore: atualizar app para build" || true
    git push origin main || git push origin master
    echo "✅ Código enviado para GitHub"
else
    echo "✅ Código já está sincronizado"
fi

echo ""
echo "🔨 Disparando build no GitHub Actions..."

# Disparar workflow
gh workflow run build-android.yml \
  -f build_type="$BUILD_TYPE" \
  --ref main || gh workflow run build-android.yml \
  -f build_type="$BUILD_TYPE" \
  --ref master

echo ""
echo "✅ Workflow disparado com sucesso!"
echo ""
echo "📊 Acompanhe o progresso:"
echo "   gh run watch"
echo ""
echo "📥 Ou baixe quando estiver pronto:"
echo "   ./download-apk-github.sh"
echo ""
echo "🌐 Ou veja no navegador:"
gh browse -R . -b actions
