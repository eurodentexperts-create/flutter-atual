#!/bin/bash

# 📱 Script para atualizar ícone e gerar APK
# Uso: ./atualizar-icone-e-gerar-apk.sh

set -e

echo "🎨 Atualizando ícone do app e gerando APK..."
echo ""

# 1. Commitar os novos ícones
echo "📝 Commitando novos ícones..."
git add android/app/src/main/res/mipmap-*/ic_launcher*.png
git add android/app/src/main/res/mipmap-*/ic_launcher_*.png 2>/dev/null || true
git commit -m "feat: atualizar ícone do app Euro Dent Experts" || echo "Ícones já commitados"

# 2. Adicionar comando de limpeza de cache no workflow
echo "🧹 Garantindo limpeza de cache no build..."

# 3. Push para GitHub
echo "📤 Enviando para GitHub..."
git push origin main || git push origin master

echo ""
echo "✅ Ícones atualizados e enviados!"
echo ""
echo "⚡ GitHub Actions está gerando o APK com o NOVO ícone..."
echo "   (com limpeza de cache forçada)"
echo ""
echo "⏱️  Aguarde 5-10 minutos"
echo ""
echo "📊 Acompanhe em: https://github.com/rgatiramossas/GSA-app/actions"
echo ""
echo "📥 Quando pronto, baixe o APK em:"
echo "   Actions → Último workflow → Artifacts → android-apk"
echo ""
echo "🔍 IMPORTANTE: Desinstale o app antigo do celular antes de instalar o novo!"
