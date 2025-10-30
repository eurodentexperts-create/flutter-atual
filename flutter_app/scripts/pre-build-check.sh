#!/bin/bash
# GSA Automotive Flutter - Pre-Build Validation Script
# Verifica todos os requisitos antes de iniciar o build

set -e

echo "🔍 Iniciando validação pré-build..."
echo ""

# Contador de erros
ERRORS=0
WARNINGS=0

# Função para reportar erro
report_error() {
  echo "❌ ERRO: $1"
  ERRORS=$((ERRORS + 1))
}

# Função para reportar aviso
report_warning() {
  echo "⚠️  AVISO: $1"
  WARNINGS=$((WARNINGS + 1))
}

# Função para reportar sucesso
report_success() {
  echo "✅ $1"
}

echo "1️⃣  Verificando arquivo .env..."
if [ -f .env ]; then
  report_success "Arquivo .env existe"
  
  # Verificar variáveis obrigatórias
  if grep -q "API_BASE_URL=" .env; then
    report_success "API_BASE_URL configurada"
  else
    report_error "API_BASE_URL não encontrada no .env"
  fi
  
  if grep -q "APP_ENV=" .env; then
    report_success "APP_ENV configurada"
  else
    report_warning "APP_ENV não encontrada no .env"
  fi
else
  report_error "Arquivo .env não encontrado!"
  echo "   💡 Execute: cp .env.example .env"
fi

echo ""
echo "2️⃣  Verificando arquivos ARB de localização..."

# Verificar se diretório l10n existe
if [ ! -d lib/l10n ]; then
  report_error "Diretório lib/l10n não encontrado!"
  ERRORS=$((ERRORS + 1))
else
  report_success "Diretório lib/l10n existe"
  
  # Verificar arquivos ARB obrigatórios
  ARB_FILES=("app_pt.arb" "app_de.arb" "app_es.arb")
  ARB_FOUND=0
  
  for arb_file in "${ARB_FILES[@]}"; do
    if [ -f "lib/l10n/$arb_file" ]; then
      report_success "$arb_file encontrado"
      ARB_FOUND=$((ARB_FOUND + 1))
    else
      report_error "$arb_file não encontrado!"
    fi
  done
  
  if [ $ARB_FOUND -eq 0 ]; then
    report_error "Nenhum arquivo ARB encontrado!"
  fi
fi

echo ""
echo "3️⃣  Verificando arquivo l10n.yaml..."
if [ -f l10n.yaml ]; then
  report_success "Arquivo l10n.yaml existe"
  
  # Verificar configurações críticas
  if grep -q "arb-dir: lib/l10n" l10n.yaml; then
    report_success "arb-dir configurado corretamente"
  else
    report_warning "arb-dir pode estar incorreto"
  fi
  
  if grep -q "template-arb-file: app_pt.arb" l10n.yaml; then
    report_success "template-arb-file configurado"
  else
    report_warning "template-arb-file não encontrado"
  fi
else
  report_error "Arquivo l10n.yaml não encontrado!"
fi

echo ""
echo "4️⃣  Verificando Flutter SDK..."
if command -v flutter &> /dev/null; then
  FLUTTER_VERSION=$(flutter --version | head -1)
  report_success "Flutter SDK instalado: $FLUTTER_VERSION"
else
  report_error "Flutter SDK não encontrado!"
  echo "   💡 Instale o Flutter: https://flutter.dev/docs/get-started/install"
fi

echo ""
echo "5️⃣  Verificando pubspec.yaml..."
if [ -f pubspec.yaml ]; then
  report_success "pubspec.yaml existe"
  
  # Verificar dependências críticas
  if grep -q "flutter_localizations:" pubspec.yaml; then
    report_success "flutter_localizations configurado"
  else
    report_warning "flutter_localizations não encontrado em pubspec.yaml"
  fi
else
  report_error "pubspec.yaml não encontrado!"
fi

echo ""
echo "6️⃣  Verificando se dependências estão instaladas..."
if [ -f pubspec.lock ]; then
  report_success "pubspec.lock existe (dependências foram instaladas)"
else
  report_warning "pubspec.lock não encontrado (execute: flutter pub get)"
fi

echo ""
echo "7️⃣  Verificando estrutura de diretórios..."
REQUIRED_DIRS=("lib" "lib/l10n" "lib/screens" "lib/models" "lib/services")

for dir in "${REQUIRED_DIRS[@]}"; do
  if [ -d "$dir" ]; then
    report_success "Diretório $dir existe"
  else
    report_warning "Diretório $dir não encontrado"
  fi
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 SUMÁRIO DA VALIDAÇÃO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
  echo "✅ Todas as validações passaram!"
  echo "🎉 Pronto para build!"
  exit 0
elif [ $ERRORS -eq 0 ]; then
  echo "⚠️  $WARNINGS avisos encontrados"
  echo "✅ Build pode prosseguir, mas revise os avisos"
  exit 0
else
  echo "❌ $ERRORS erros encontrados"
  if [ $WARNINGS -gt 0 ]; then
    echo "⚠️  $WARNINGS avisos adicionais"
  fi
  echo ""
  echo "🛠️  Corrija os erros antes de prosseguir com o build!"
  exit 1
fi
