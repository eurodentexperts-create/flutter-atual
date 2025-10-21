#!/bin/bash

# 📱 Script para gerar APK automaticamente via GitHub Actions
# Uso: ./gerar-apk.sh

set -e

echo "🚀 Gerando APK via GitHub Actions..."
echo ""

# Verificar se há mudanças para commitar
if [[ -n $(git status -s) ]]; then
    echo "📝 Commitando mudanças..."
    git add .
    git commit -m "build: gerar APK Android" || true
else
    echo "📝 Criando commit vazio para disparar build..."
    git commit --allow-empty -m "build: gerar APK Android"
fi

echo "📤 Enviando para GitHub..."
git push origin main || git push origin master

echo ""
echo "✅ Push realizado com sucesso!"
echo ""
echo "⚡ GitHub Actions está gerando o APK automaticamente..."
echo "⏱️  Aguarde 5-10 minutos"
echo ""
echo "📊 Acompanhe em: https://github.com/rgatiramossas/GSA-app/actions"
echo ""
echo "📥 Quando pronto, baixe o APK em:"
echo "   Actions → Último workflow → Artifacts → android-apk"
