#!/bin/bash

# Script para gerar APK do GSA Automotive
# Este script tenta configurar o Android SDK e gerar o APK automaticamente

set -e

echo "🚀 GSA Automotive - Gerador de APK"
echo "===================================="
echo ""

# Verificar se Java está instalado
if ! command -v java &> /dev/null; then
    echo "❌ Java não encontrado. Instale Java 11+ primeiro."
    exit 1
fi

echo "✅ Java encontrado: $(java -version 2>&1 | head -n 1)"
echo ""

# Definir variáveis
ANDROID_SDK_ROOT="$HOME/android-sdk"
ANDROID_HOME="$ANDROID_SDK_ROOT"
CMDLINE_TOOLS_VERSION="11076708"
CMDLINE_TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS_VERSION}_latest.zip"

# Verificar se SDK já existe
if [ -d "$ANDROID_SDK_ROOT" ]; then
    echo "✅ Android SDK já instalado em: $ANDROID_SDK_ROOT"
else
    echo "📥 Baixando Android Command Line Tools..."
    echo "   URL: $CMDLINE_TOOLS_URL"
    
    # Criar diretório
    mkdir -p "$ANDROID_SDK_ROOT/cmdline-tools"
    
    # Baixar command line tools
    if command -v wget &> /dev/null; then
        wget -q --show-progress -O /tmp/cmdline-tools.zip "$CMDLINE_TOOLS_URL"
    elif command -v curl &> /dev/null; then
        curl -L -o /tmp/cmdline-tools.zip "$CMDLINE_TOOLS_URL"
    else
        echo "❌ wget ou curl não encontrado. Instale um deles."
        exit 1
    fi
    
    # Extrair
    echo "📦 Extraindo Android Command Line Tools..."
    unzip -q /tmp/cmdline-tools.zip -d "$ANDROID_SDK_ROOT/cmdline-tools"
    mv "$ANDROID_SDK_ROOT/cmdline-tools/cmdline-tools" "$ANDROID_SDK_ROOT/cmdline-tools/latest"
    rm /tmp/cmdline-tools.zip
    
    echo "✅ Android Command Line Tools instalado!"
fi

# Configurar variáveis de ambiente
export ANDROID_SDK_ROOT
export ANDROID_HOME
export PATH="$PATH:$ANDROID_SDK_ROOT/cmdline-tools/latest/bin"
export PATH="$PATH:$ANDROID_SDK_ROOT/platform-tools"
export PATH="$PATH:$ANDROID_SDK_ROOT/build-tools/34.0.0"

echo ""
echo "📦 Instalando componentes necessários do Android SDK..."

# Aceitar licenças
yes | sdkmanager --licenses > /dev/null 2>&1 || true

# Instalar build tools e platform
sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0" || {
    echo "❌ Falha ao instalar componentes do SDK"
    exit 1
}

echo "✅ Componentes do Android SDK instalados!"
echo ""

# Verificar se o build web foi feito
if [ ! -d "dist/public" ]; then
    echo "📱 Build da aplicação web..."
    npm run build
    echo "✅ Build web concluído!"
    echo ""
fi

# Sincronizar com Capacitor
echo "🔄 Sincronizando com Capacitor Android..."
npx cap sync android
echo "✅ Sincronização concluída!"
echo ""

# Build do APK
echo "🔨 Gerando APK..."
cd android

# Dar permissão ao gradlew
chmod +x gradlew

# Build debug APK
./gradlew assembleDebug

if [ -f "app/build/outputs/apk/debug/app-debug.apk" ]; then
    echo ""
    echo "🎉 APK gerado com sucesso!"
    echo "📍 Localização: android/app/build/outputs/apk/debug/app-debug.apk"
    echo ""
    
    # Copiar para raiz do projeto
    cp app/build/outputs/apk/debug/app-debug.apk ../gsa-automotive-debug.apk
    
    echo "✅ APK copiado para: gsa-automotive-debug.apk"
    echo ""
    echo "📲 Para instalar no dispositivo:"
    echo "   1. Baixe o arquivo gsa-automotive-debug.apk"
    echo "   2. Transfira para o celular Android"
    echo "   3. Abra o arquivo e permita instalação de fontes desconhecidas"
    echo "   4. Instale o app!"
    echo ""
else
    echo "❌ Falha ao gerar APK"
    exit 1
fi
