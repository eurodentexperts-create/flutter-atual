#!/bin/bash

# Script para coletar logs do app mobile Android para debug do modo offline
# Uso: ./debug-mobile-logs.sh [output_file]

OUTPUT_FILE="${1:-mobile_debug_$(date +%Y%m%d_%H%M%S).log}"

echo "=========================================="
echo "GSA Mobile Debug - Coleta de Logs"
echo "=========================================="
echo ""
echo "Este script irá coletar logs do app mobile Android."
echo "Certifique-se de que:"
echo "  1. O celular está conectado via USB"
echo "  2. A depuração USB está ativada"
echo "  3. O app GSA está aberto no celular"
echo ""
echo "Logs serão salvos em: $OUTPUT_FILE"
echo ""
echo "Pressione Ctrl+C para parar a coleta."
echo ""
echo "=========================================="
echo "Iniciando coleta de logs..."
echo "=========================================="
echo ""

# Verificar se adb está instalado
if ! command -v adb &> /dev/null; then
    echo "❌ ERRO: adb não encontrado."
    echo ""
    echo "Para instalar o adb:"
    echo "  - Ubuntu/Debian: sudo apt install adb"
    echo "  - macOS: brew install android-platform-tools"
    echo "  - Windows: Baixe Android SDK Platform Tools"
    exit 1
fi

# Verificar se há dispositivos conectados
DEVICES=$(adb devices | grep -v "List" | grep "device" | wc -l)
if [ "$DEVICES" -eq 0 ]; then
    echo "❌ ERRO: Nenhum dispositivo Android conectado."
    echo ""
    echo "Conecte o celular via USB e ative a depuração USB."
    echo "Para ativar depuração USB:"
    echo "  1. Vá em Configurações > Sobre o telefone"
    echo "  2. Toque 7 vezes em 'Número da versão'"
    echo "  3. Volte e vá em 'Opções do desenvolvedor'"
    echo "  4. Ative 'Depuração USB'"
    exit 1
fi

echo "✅ Dispositivo conectado detectado"
echo ""
echo "Coletando logs relevantes para debug do modo offline..."
echo "Filtros: LocalDatabase, useOfflineMode, Sync, SQLite, Capacitor"
echo ""
echo "=========================================="
echo ""

# Limpar logs antigos
adb logcat -c

# Coletar logs filtrados
adb logcat \
    -v time \
    chromium:I \
    Console:I \
    *:W \
    | grep -E "(LocalDatabase|useOfflineMode|Sync|SQLite|Capacitor|CapacitorSQLite|GSA|offline)" \
    | tee "$OUTPUT_FILE"
