#!/bin/bash
# GSA Automotive Flutter - Build Script
# Este script prepara o app para deploy/análise

set -e  # Parar em caso de erro

# Configuration
BUILD_START=$(date +%s)
METRICS_SCRIPT="../scripts/build-metrics.sh"
METRICS_ENABLED=true

# Helper function for timing
track_step() {
    local step_name=$1
    shift
    local command="$@"
    
    if [ "$METRICS_ENABLED" = true ] && [ -f "$METRICS_SCRIPT" ]; then
        $METRICS_SCRIPT track "$step_name" "$command"
    else
        echo "⏱️  Running: $step_name"
        eval "$command"
    fi
}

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
# Com synthetic-package: false, arquivos são gerados em lib/l10n/
if [ -f lib/l10n/app_localizations.dart ]; then
  echo "✅ Cache de localização encontrado, verificando se está atualizado..."
  
  # Verificar se arquivos .arb foram modificados mais recentemente que os gerados
  # Usa find para evitar erro "too many arguments" com glob
  if [ -n "$(find lib/l10n -name '*.arb' -newer lib/l10n/app_localizations.dart 2>/dev/null)" ]; then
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
track_step "flutter_pub_get" "flutter pub get"

# 2. Gerar arquivos de localização (CRÍTICO - deve executar antes de analyze/build)
if [ "$SKIP_GEN_L10N" = false ]; then
  echo "🌐 Gerando arquivos de internacionalização..."
  track_step "flutter_gen_l10n" "flutter gen-l10n"
  
  # Verificar se gen-l10n foi bem-sucedido
  # Com synthetic-package: false, arquivos são gerados em lib/l10n/
  if [ ! -f lib/l10n/app_localizations.dart ]; then
    echo "❌ ERRO: Arquivos de localização não foram gerados!"
    echo "Esperado: lib/l10n/app_localizations.dart"
    exit 1
  fi
  echo "✅ Arquivos de localização gerados com sucesso"
else
  echo "⏭️  Pulando gen-l10n (cache válido)"
fi

# 3. Análise de código
echo "🔍 Analisando código..."
track_step "flutter_analyze" "flutter analyze"

# 4. Build (opcional - descomente para build completo)
# echo "🏗️  Compilando aplicação..."
# track_step "flutter_build_apk" "flutter build apk --release"

# Build summary
BUILD_END=$(date +%s)
BUILD_DURATION=$((BUILD_END - BUILD_START))
BUILD_MINUTES=$((BUILD_DURATION / 60))
BUILD_SECONDS=$((BUILD_DURATION % 60))

echo "✅ Build concluído com sucesso!"
echo "⏱️  Tempo total: ${BUILD_MINUTES}m ${BUILD_SECONDS}s"

# Show metrics summary if available
if [ "$METRICS_ENABLED" = true ] && [ -f "$METRICS_SCRIPT" ]; then
    echo ""
    echo "📊 Para ver métricas históricas, execute:"
    echo "   ../scripts/build-metrics.sh averages"
fi
