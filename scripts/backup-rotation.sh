#!/bin/bash

################################################################################
# BACKUP ROTATION SCRIPT - GSA Automotive
################################################################################
# 
# POLÍTICA DE RETENÇÃO:
# - Últimos 30 backups diários são mantidos
# - 1 backup por mês dos últimos 12 meses
# - Backups mais antigos são deletados automaticamente
#
# USO:
#   ./scripts/backup-rotation.sh
#
# AGENDAMENTO (crontab):
#   0 0 * * * /path/to/scripts/backup-rotation.sh >> /var/log/backup-rotation.log 2>&1
#
################################################################################

set -euo pipefail

# Configurações
BACKUP_DIR="${BACKUP_DIR:-./backups}"
LOG_FILE="${LOG_FILE:-./logs/backup-rotation.log}"
DAILY_RETENTION_DAYS=${DAILY_RETENTION_DAYS:-30}
MONTHLY_RETENTION_MONTHS=${MONTHLY_RETENTION_MONTHS:-12}
DRY_RUN="${DRY_RUN:-false}"

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Criar diretório de logs se não existir
mkdir -p "$(dirname "$LOG_FILE")"

# Função de log
log() {
  local level="$1"
  shift
  local message="$*"
  local timestamp
  timestamp=$(date '+%Y-%m-%d %H:%M:%S')
  echo "[${timestamp}] [${level}] ${message}" | tee -a "$LOG_FILE"
}

log_info() {
  echo -e "${BLUE}[INFO]${NC} $*"
  log "INFO" "$*"
}

log_success() {
  echo -e "${GREEN}[SUCCESS]${NC} $*"
  log "SUCCESS" "$*"
}

log_warning() {
  echo -e "${YELLOW}[WARNING]${NC} $*"
  log "WARNING" "$*"
}

log_error() {
  echo -e "${RED}[ERROR]${NC} $*"
  log "ERROR" "$*"
}

# Verificar se o diretório de backups existe
if [ ! -d "$BACKUP_DIR" ]; then
  log_error "Diretório de backups não encontrado: $BACKUP_DIR"
  exit 1
fi

# Início da execução
log_info "=========================================="
log_info "Iniciando rotação de backups"
log_info "Diretório: $BACKUP_DIR"
log_info "Retenção diária: $DAILY_RETENTION_DAYS dias"
log_info "Retenção mensal: $MONTHLY_RETENTION_MONTHS meses"
if [ "$DRY_RUN" = "true" ]; then
  log_warning "MODO DRY-RUN ATIVADO - Nenhum arquivo será deletado"
fi
log_info "=========================================="

# Contar backups antes da rotação
total_backups=$(find "$BACKUP_DIR" -name "backup-*.json" -type f | wc -l)
log_info "Total de backups encontrados: $total_backups"

if [ "$total_backups" -eq 0 ]; then
  log_warning "Nenhum backup encontrado. Nada a fazer."
  exit 0
fi

# Variáveis de contagem
deleted_count=0
kept_daily_count=0
kept_monthly_count=0
total_size_deleted=0

# Data atual
current_date=$(date +%s)

# ============================================================
# FASE 1: Manter últimos 30 backups diários
# ============================================================
log_info ""
log_info "FASE 1: Processando backups diários (últimos $DAILY_RETENTION_DAYS dias)"
log_info "--------------------------------------------------------"

# Calcular data limite para backups diários (30 dias atrás)
daily_cutoff_date=$(date -d "$DAILY_RETENTION_DAYS days ago" +%s 2>/dev/null || date -v-${DAILY_RETENTION_DAYS}d +%s)

# Processar backups diários
while IFS= read -r backup_file; do
  # Extrair timestamp do nome do arquivo (formato: backup-2025-10-13T18-07-54-961Z.json)
  filename=$(basename "$backup_file")
  
  # Extrair data do backup (YYYY-MM-DD)
  if [[ $filename =~ backup-([0-9]{4})-([0-9]{2})-([0-9]{2}) ]]; then
    backup_year="${BASH_REMATCH[1]}"
    backup_month="${BASH_REMATCH[2]}"
    backup_day="${BASH_REMATCH[3]}"
    backup_date="${backup_year}-${backup_month}-${backup_day}"
    
    # Converter para timestamp Unix
    backup_timestamp=$(date -d "$backup_date" +%s 2>/dev/null || date -j -f "%Y-%m-%d" "$backup_date" +%s)
    
    # Calcular idade do backup em dias
    age_days=$(( (current_date - backup_timestamp) / 86400 ))
    
    if [ "$age_days" -le "$DAILY_RETENTION_DAYS" ]; then
      log_info "  ✓ Mantendo backup diário: $filename (idade: ${age_days}d)"
      kept_daily_count=$((kept_daily_count + 1))
    fi
  fi
done < <(find "$BACKUP_DIR" -name "backup-*.json" -type f -mtime -${DAILY_RETENTION_DAYS} | sort -r)

# ============================================================
# FASE 2: Manter 1 backup por mês dos últimos 12 meses
# ============================================================
log_info ""
log_info "FASE 2: Processando backups mensais (últimos $MONTHLY_RETENTION_MONTHS meses)"
log_info "--------------------------------------------------------"

# Array para rastrear backups mensais já selecionados
declare -A monthly_backups

# Processar backups para seleção mensal
for i in $(seq 1 $MONTHLY_RETENTION_MONTHS); do
  # Calcular mês de referência
  target_month=$(date -d "$i months ago" +%Y-%m 2>/dev/null || date -v-${i}m +%Y-%m)
  
  # Encontrar o backup mais recente do mês
  monthly_backup=$(find "$BACKUP_DIR" -name "backup-${target_month}-*.json" -type f | sort -r | head -n 1)
  
  if [ -n "$monthly_backup" ]; then
    monthly_backups["$monthly_backup"]=1
    log_info "  ✓ Mantendo backup mensal: $(basename "$monthly_backup") (mês: $target_month)"
    kept_monthly_count=$((kept_monthly_count + 1))
  fi
done

# ============================================================
# FASE 3: Deletar backups antigos
# ============================================================
log_info ""
log_info "FASE 3: Removendo backups antigos"
log_info "--------------------------------------------------------"

# Processar todos os backups e deletar os que não estão protegidos
while IFS= read -r backup_file; do
  filename=$(basename "$backup_file")
  
  # Verificar se o backup está dentro da janela diária
  is_daily=false
  if [[ $filename =~ backup-([0-9]{4})-([0-9]{2})-([0-9]{2}) ]]; then
    backup_year="${BASH_REMATCH[1]}"
    backup_month="${BASH_REMATCH[2]}"
    backup_day="${BASH_REMATCH[3]}"
    backup_date="${backup_year}-${backup_month}-${backup_day}"
    backup_timestamp=$(date -d "$backup_date" +%s 2>/dev/null || date -j -f "%Y-%m-%d" "$backup_date" +%s)
    age_days=$(( (current_date - backup_timestamp) / 86400 ))
    
    if [ "$age_days" -le "$DAILY_RETENTION_DAYS" ]; then
      is_daily=true
    fi
  fi
  
  # Verificar se é backup mensal
  is_monthly=false
  if [ -n "${monthly_backups[$backup_file]:-}" ]; then
    is_monthly=true
  fi
  
  # Deletar se não estiver protegido
  if [ "$is_daily" = false ] && [ "$is_monthly" = false ]; then
    file_size=$(stat -f%z "$backup_file" 2>/dev/null || stat -c%s "$backup_file")
    file_size_mb=$(echo "scale=2; $file_size / 1024 / 1024" | bc)
    
    if [ "$DRY_RUN" = "true" ]; then
      log_warning "  [DRY-RUN] Deletaria: $filename (${file_size_mb}MB)"
    else
      rm -f "$backup_file"
      log_info "  ✗ Deletado: $filename (${file_size_mb}MB)"
    fi
    
    deleted_count=$((deleted_count + 1))
    total_size_deleted=$((total_size_deleted + file_size))
  fi
done < <(find "$BACKUP_DIR" -name "backup-*.json" -type f | sort)

# ============================================================
# RESUMO FINAL
# ============================================================
total_size_deleted_mb=$(echo "scale=2; $total_size_deleted / 1024 / 1024" | bc)
remaining_backups=$((kept_daily_count + kept_monthly_count))

log_info ""
log_info "=========================================="
log_info "RESUMO DA ROTAÇÃO DE BACKUPS"
log_info "=========================================="
log_success "Backups diários mantidos: $kept_daily_count"
log_success "Backups mensais mantidos: $kept_monthly_count"
if [ "$DRY_RUN" = "true" ]; then
  log_warning "Backups que seriam deletados: $deleted_count"
  log_warning "Espaço que seria liberado: ${total_size_deleted_mb}MB"
else
  log_info "Backups deletados: $deleted_count"
  log_info "Espaço liberado: ${total_size_deleted_mb}MB"
fi
log_success "Total de backups restantes: $remaining_backups"
log_info "=========================================="

# Verificar se mantemos backups suficientes
if [ "$remaining_backups" -lt 7 ]; then
  log_warning "AVISO: Menos de 7 backups mantidos. Considere ajustar a política de retenção."
fi

log_success "Rotação de backups concluída com sucesso!"

exit 0
