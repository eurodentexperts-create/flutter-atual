#!/usr/bin/env bash

# Script para gerar APK de RELEASE (assinado) do Euro Dent Experts
# Para publicação na Google Play Store
# Autor: GSA System
# Data: 2025-10-17

set -e  # Parar em caso de erro

echo "=========================================="
echo "  Euro Dent Experts - Build Release APK"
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

# Verificar se keystore existe
KEYSTORE_PATH="android/app/euro-dent-release-key.jks"

if [ ! -f "$KEYSTORE_PATH" ]; then
    log_warn "Keystore não encontrada. Criando nova keystore..."
    echo ""
    log_info "Para gerar uma keystore, você precisará fornecer:"
    log_info "  - Senha da keystore (mínimo 6 caracteres)"
    log_info "  - Alias da key (ex: euro-dent-key)"
    log_info "  - Senha da key"
    log_info "  - Nome completo"
    log_info "  - Nome da organização (Euro Dent Experts)"
    log_info "  - Cidade, Estado, País"
    echo ""
    log_warn "IMPORTANTE: Guarde essas informações em local seguro!"
    log_warn "Sem a keystore, você não poderá atualizar o app na Play Store!"
    echo ""
    
    read -p "Deseja criar a keystore agora? (s/n): " CREATE_KEYSTORE
    
    if [ "$CREATE_KEYSTORE" != "s" ] && [ "$CREATE_KEYSTORE" != "S" ]; then
        log_error "Keystore necessária para build de release. Abortando."
        exit 1
    fi
    
    # Criar diretório se não existir
    mkdir -p android/app
    
    # Gerar keystore
    log_info "Gerando keystore..."
    keytool -genkey -v -keystore "$KEYSTORE_PATH" \
        -alias euro-dent-key -keyalg RSA -keysize 2048 -validity 10000
    
    if [ ! -f "$KEYSTORE_PATH" ]; then
        log_error "Falha ao criar keystore. Abortando."
        exit 1
    fi
    
    log_info "Keystore criada com sucesso!"
    echo ""
    log_warn "ATENÇÃO: Faça backup do arquivo: $KEYSTORE_PATH"
    log_warn "E guarde as senhas em local seguro (gerenciador de senhas)!"
    echo ""
fi

# Verificar se bun está instalado
if ! command -v bun &> /dev/null; then
    log_error "Bun não encontrado. Por favor, instale o Bun primeiro."
    exit 1
fi

# Verificar se npx está disponível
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

# Passo 2: Instalar dependências
if [ ! -d "node_modules" ]; then
    log_info "Instalando dependências..."
    bun install
else
    log_info "Dependências já instaladas. Pulando..."
fi

# Passo 3: Construir aplicação web
log_info "Construindo aplicação web (modo produção)..."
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

# Passo 5: Copiar assets
log_info "Copiando assets para Android..."
$NPX_CMD cap copy android

# Passo 6: Atualizar plugins
log_info "Atualizando plugins nativos..."
$NPX_CMD cap update android

# Passo 7: Construir APK de Release
log_info "Construindo APK de RELEASE (assinado)..."
cd android

# Verificar se gradlew existe
if [ ! -f "gradlew" ]; then
    log_error "gradlew não encontrado no diretório android/"
    exit 1
fi

# Dar permissão de execução
chmod +x gradlew

# Limpar build anterior
log_info "Limpando cache do Gradle..."
./gradlew clean

# Construir APK de release
log_info "Gerando APK de release assinado (pode demorar)..."
./gradlew assembleRelease

# Verificar se o APK foi gerado
APK_PATH="app/build/outputs/apk/release/app-release.apk"
if [ -f "$APK_PATH" ]; then
    cd ..
    log_info "=========================================="
    log_info "✅ APK de RELEASE gerado com sucesso!"
    log_info "=========================================="
    log_info "Localização: android/$APK_PATH"
    
    # Mostrar informações do APK
    APK_SIZE=$(du -h "android/$APK_PATH" | cut -f1)
    log_info "Tamanho do APK: $APK_SIZE"
    
    # Copiar APK para a raiz com nome descritivo
    RELEASE_APK_NAME="euro-dent-experts-release-$(date +%Y%m%d).apk"
    cp "android/$APK_PATH" "$RELEASE_APK_NAME"
    log_info "APK copiado para: $RELEASE_APK_NAME"
    
    echo ""
    log_info "Este APK está ASSINADO e pronto para:"
    log_info "1. Upload na Google Play Store"
    log_info "2. Distribuição para usuários finais"
    log_info "3. Instalação em qualquer dispositivo Android"
    
    echo ""
    log_warn "Para publicar na Play Store:"
    log_info "1. Acesse: https://play.google.com/console"
    log_info "2. Selecione seu app (ou crie novo)"
    log_info "3. Vá em 'Produção' > 'Criar nova versão'"
    log_info "4. Faça upload do arquivo: $RELEASE_APK_NAME"
    log_info "5. Preencha notas de versão e publique"
    
else
    cd ..
    log_error "APK de release não foi gerado. Verifique os erros acima."
    exit 1
fi

echo ""
log_info "=========================================="
log_info "  Build de RELEASE concluído!"
log_info "=========================================="
