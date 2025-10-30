#!/bin/bash
# GSA Automotive Flutter - Build Script
# Este script prepara o app para deploy/análise

set -e  # Parar em caso de erro

echo "🔧 Iniciando processo de build..."

# 1. Instalar dependências
echo "📦 Instalando dependências..."
flutter pub get

# 2. Gerar arquivos de localização (CRÍTICO - deve executar antes de analyze/build)
echo "🌐 Gerando arquivos de internacionalização..."
flutter gen-l10n

# 3. Análise de código
echo "🔍 Analisando código..."
flutter analyze

# 4. Build (opcional - descomente para build completo)
# echo "🏗️  Compilando aplicação..."
# flutter build apk --release

echo "✅ Build concluído com sucesso!"
