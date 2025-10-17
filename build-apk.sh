#!/usr/bin/env bash

# Script para gerar APK do Euro Dent Experts
# Autor: GSA System
# Data: 2025-10-17

set -e  # Parar em caso de erro

echo "=========================================="
echo "  Euro Dent Experts - Build APK Script"
echo "=========================================="
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Função para log colorido
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se bun está instalado
if ! command -v bun &> /dev/null; then
    log_error "Bun não encontrado. Por favor, instale o Bun primeiro."
    exit 1
fi

# Verificar se npx está disponível (para Capacitor CLI)
if ! command -v npx &> /dev/null; then
    log_warn "npx não encontrado. Tentando usar bun x como alternativa..."
    NPX_CMD="bun x"
else
    NPX_CMD="npx"
fi

# Passo 1: Limpar builds anteriores
log_info "Limpando builds anteriores..."
rm -rf dist/
rm -rf android/app/build/

# Passo 2: Instalar dependências (se necessário)
if [ ! -d "node_modules" ]; then
    log_info "Instalando dependências..."
    bun install
else
    log_info "Dependências já instaladas. Pulando..."
fi

# Passo 3: Construir aplicação web
log_info "Construindo aplicação web (frontend + backend)..."
bun run build

# Verificar se o build foi criado
if [ ! -d "dist/public" ]; then
    log_error "Build falhou! Pasta dist/public não foi criada."
    exit 1
fi

log_info "Build web concluído com sucesso!"

# Passo 4: Sincronizar com Capacitor
log_info "Sincronizando código com Capacitor Android..."
$NPX_CMD cap sync android

# Passo 5: Copiar assets atualizados
log_info "Copiando assets para Android..."
$NPX_CMD cap copy android

# Passo 6: Atualizar plugins nativos
log_info "Atualizando plugins nativos..."
$NPX_CMD cap update android

# Passo 7: Construir APK
log_info "Construindo APK (isso pode demorar alguns minutos)..."
cd android

# Verificar se gradlew existe
if [ ! -f "gradlew" ]; then
    log_error "gradlew não encontrado no diretório android/"
    exit 1
fi

# Dar permissão de execução ao gradlew
chmod +x gradlew

# Limpar build anterior do Gradle
log_info "Limpando cache do Gradle..."
./gradlew clean

# Construir APK de debug
log_info "Gerando APK de debug..."
./gradlew assembleDebug

# Verificar se o APK foi gerado
APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_PATH" ]; then
    cd ..
    log_info "=========================================="
    log_info "✅ APK gerado com sucesso!"
    log_info "=========================================="
    log_info "Localização: android/$APK_PATH"
    
    # Mostrar informações do APK
    APK_SIZE=$(du -h "android/$APK_PATH" | cut -f1)
    log_info "Tamanho do APK: $APK_SIZE"
    
    # Copiar APK para a raiz do projeto (facilita download)
    cp "android/$APK_PATH" "euro-dent-experts.apk"
    log_info "APK copiado para: euro-dent-experts.apk"
    
    echo ""
    log_info "Para instalar no Android:"
    log_info "1. Baixe o arquivo 'euro-dent-experts.apk'"
    log_info "2. Transfira para o dispositivo Android"
    log_info "3. Ative 'Fontes desconhecidas' nas configurações"
    log_info "4. Toque no arquivo APK para instalar"
    
else
    cd ..
    log_error "APK não foi gerado. Verifique os erros acima."
    exit 1
fi

echo ""
log_info "=========================================="
log_info "  Build concluído!"
log_info "=========================================="
