#!/bin/bash
# GSA Automotive Flutter - Build Script
# Este script prepara o app para deploy/análise

set -e  # Parar em caso de erro

echo "🔧 Iniciando processo de build..."

# 0. Verificar cache e executar validação pré-build
echo "🔍 Executando validações pré-build..."
if [ -f scripts/pre-build-check.sh ]; then
  chmod +x scripts/pre-build-check.sh
  ./scripts/pre-build-check.sh
else
  echo "⚠️  Script de validação não encontrado, continuando..."
fi

# Check se gen-l10n já foi executado (cache check)
if [ -d .dart_tool/flutter_gen/gen_l10n ] && [ -f .dart_tool/flutter_gen/gen_l10n/app_localizations.dart ]; then
  echo "✅ Cache de localização encontrado, verificando se está atualizado..."
  
  # Verificar se arquivos .arb foram modificados mais recentemente que os gerados
  if [ lib/l10n/*.arb -nt .dart_tool/flutter_gen/gen_l10n/app_localizations.dart ]; then
    echo "⚠️  Arquivos .arb foram modificados, regenerando..."
    SKIP_GEN_L10N=false
  else
    echo "✅ Cache de localização válido, pulando gen-l10n..."
    SKIP_GEN_L10N=true
  fi
else
  echo "⚠️  Cache de localização não encontrado"
  SKIP_GEN_L10N=false
fi

# 1. Instalar dependências
echo "📦 Instalando dependências..."
flutter pub get

# 2. Gerar arquivos de localização (CRÍTICO - deve executar antes de analyze/build)
if [ "$SKIP_GEN_L10N" = false ]; then
  echo "🌐 Gerando arquivos de internacionalização..."
  flutter gen-l10n
  
  # Verificar se gen-l10n foi bem-sucedido
  if [ ! -d .dart_tool/flutter_gen/gen_l10n ] || [ ! -f .dart_tool/flutter_gen/gen_l10n/app_localizations.dart ]; then
    echo "❌ ERRO: flutter gen-l10n falhou!"
    exit 1
  fi
  echo "✅ Arquivos de localização gerados com sucesso"
else
  echo "⏭️  Pulando gen-l10n (cache válido)"
fi

# 3. Análise de código
echo "🔍 Analisando código..."
flutter analyze

# 4. Build (opcional - descomente para build completo)
# echo "🏗️  Compilando aplicação..."
# flutter build apk --release

echo "✅ Build concluído com sucesso!"
