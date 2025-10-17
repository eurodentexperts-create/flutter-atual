#!/bin/bash

# 🚀 Script para criar release e gerar APK assinado
# Uso: ./release-apk-github.sh [versão]
# Exemplo: ./release-apk-github.sh 1.0.0

set -e

VERSION="${1}"

if [ -z "$VERSION" ]; then
    # Pegar versão do package.json
    VERSION=$(node -p "require('./package.json').version")
    echo "📦 Versão detectada: $VERSION"
else
    echo "📦 Versão especificada: $VERSION"
fi

TAG="v$VERSION"

echo ""
echo "🚀 Criando release $TAG..."
echo ""

# Verificar se tag já existe
if git rev-parse "$TAG" >/dev/null 2>&1; then
    echo "⚠️  Tag $TAG já existe!"
    read -p "Deseja recriá-la? (s/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Ss]$ ]]; then
        git tag -d "$TAG"
        git push origin ":refs/tags/$TAG"
    else
        exit 1
    fi
fi

# Fazer commit das mudanças
if [[ -n $(git status -s) ]]; then
    echo "📝 Fazendo commit das mudanças..."
    git add .
    git commit -m "chore: release v$VERSION" || true
fi

# Criar tag
echo "🏷️  Criando tag $TAG..."
git tag -a "$TAG" -m "Release $TAG"

# Push do código e tag
echo "📤 Enviando para GitHub..."
git push origin main || git push origin master
git push origin "$TAG"

echo ""
echo "✅ Release disparada!"
echo ""
echo "⏳ GitHub Actions está gerando o APK assinado..."
echo "   Aguarde 5-10 minutos"
echo ""
echo "📊 Acompanhe em:"
gh browse -R . -b releases

echo ""
echo "🔔 Quando pronto, você poderá:"
echo "   • Baixar o APK em 'Releases'"
echo "   • Enviar para Google Play Store"
echo "   • Distribuir para usuários"
