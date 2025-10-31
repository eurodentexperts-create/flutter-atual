# Política de Backups e Retenção - GSA Automotive

## Visão Geral

O sistema GSA Automotive implementa um sistema automatizado de backups com rotação inteligente para garantir a segurança dos dados enquanto gerencia eficientemente o espaço de armazenamento.

## Agendamento de Backups

### Backup Diário Automatizado

- **Horário**: 23:30 (horário de Brasília)
- **Frequência**: Diariamente
- **Conteúdo**: Snapshot completo do banco de dados
- **Formato**: JSON
- **Localização**: `./backups/`

### Dados Incluídos no Backup

Os backups contêm:
- ✅ Usuários (sem senhas - segurança)
- ✅ Clientes
- ✅ Ordens de Serviço
- ✅ Orçamentos
- ✅ Registros Financeiros
- ✅ Requisições de Pagamento
- ✅ Agendamentos
- ✅ Logs de Auditoria

### Dados Excluídos do Backup

Por questões de segurança e eficiência:
- ❌ Senhas de usuários (excluídas automaticamente)
- ❌ Diretório `node_modules/`
- ❌ Diretório `.git/`
- ❌ Arquivos de build (`dist/`, `build/`)
- ❌ Arquivos temporários

## Política de Retenção

### Backups Diários (Curto Prazo)

**Período de Retenção**: 30 dias

- Mantém os últimos 30 backups diários
- Permite restauração de dados recentes
- Útil para recuperação de erros operacionais

### Backups Mensais (Longo Prazo)

**Período de Retenção**: 12 meses

- Mantém 1 backup por mês dos últimos 12 meses
- Selecionado automaticamente: backup mais recente do mês
- Útil para:
  - Compliance regulatório
  - Análises históricas
  - Restauração de longo prazo

### Rotação Automática

A rotação é executada automaticamente após cada backup:

1. **Classificação**: Backups são classificados como diários ou mensais
2. **Proteção**: Backups dentro da janela de retenção são protegidos
3. **Limpeza**: Backups fora da política são deletados automaticamente
4. **Logging**: Todas as operações são registradas

## Execução Manual

### Criar Backup Manual

```bash
# Via API (requer autenticação de admin)
POST /api/backups
```

### Executar Rotação Manual

```bash
# Script de linha de comando
./scripts/backup-rotation.sh

# Modo dry-run (simular sem deletar)
DRY_RUN=true ./scripts/backup-rotation.sh
```

### Verificar Status dos Backups

```bash
# Listar backups existentes
ls -lh backups/

# Verificar logs de rotação
tail -f logs/backup-rotation.log
```

## Restauração de Backups

### Processo de Restauração

1. **Identificar o backup** a ser restaurado
2. **Parar o servidor** (para evitar conflitos)
3. **Executar script de restauração** (quando implementado)
4. **Reiniciar o servidor**
5. **Verificar integridade** dos dados

### Seleção de Backup para Restauração

```bash
# Listar backups disponíveis ordenados por data
ls -lt backups/backup-*.json

# Visualizar conteúdo de um backup
cat backups/backup-2025-10-13T18-07-54-961Z.json | jq '.'
```

## Monitoramento e Alertas

### Verificação de Saúde dos Backups

Indicadores de saúde:
- ✅ Backups criados diariamente
- ✅ Tamanho do backup consistente (variação < 50%)
- ✅ Rotação executando sem erros
- ✅ Mínimo de 7 backups disponíveis

### Logs

Todos os eventos são registrados em:
- `logs/backup-rotation.log` - Logs de rotação
- Console do servidor - Logs de criação de backups

### Alertas Recomendados

Configure alertas para:
1. **Falha na criação de backup**: 2 dias consecutivos sem backup
2. **Poucos backups disponíveis**: Menos de 7 backups totais
3. **Tamanho suspeito**: Backup com tamanho 50% menor que média
4. **Falha na rotação**: Script de rotação falhando

## Configurações Avançadas

### Variáveis de Ambiente

O script de rotação de backups suporta customização através de variáveis de ambiente. Todas as variáveis possuem valores padrão seguros e só precisam ser definidas se você desejar alterar o comportamento padrão.

```bash
# Customizar diretório de backups
# PADRÃO: ./backups
BACKUP_DIR=/path/to/backups

# Customizar arquivo de log
# PADRÃO: ./logs/backup-rotation.log
LOG_FILE=/path/to/backup-rotation.log

# Customizar retenção diária (em dias)
# PADRÃO: 30 dias
# Define quantos backups diários recentes serão mantidos
DAILY_RETENTION_DAYS=30

# Customizar retenção mensal (em meses)
# PADRÃO: 12 meses
# Define quantos backups mensais (1 por mês) serão mantidos
MONTHLY_RETENTION_MONTHS=12

# Modo de simulação (não deleta arquivos)
# PADRÃO: false
# Útil para testar a política de rotação sem deletar backups
DRY_RUN=true
```

**Exemplo de uso:**

```bash
# Executar com retenção customizada
DAILY_RETENTION_DAYS=60 MONTHLY_RETENTION_MONTHS=24 ./scripts/backup-rotation.sh

# Simular rotação sem deletar arquivos
DRY_RUN=true ./scripts/backup-rotation.sh
```

### Agendamento Personalizado

Editar `server/backup-scheduler.ts`:

```typescript
// Alterar horário do backup (formato cron)
cron.schedule('30 23 * * *', async () => {
  // 23:30 todos os dias
});

// Exemplos:
// '0 2 * * *'     - 02:00 todos os dias
// '0 0 * * 0'     - 00:00 todo domingo
// '0 */6 * * *'   - A cada 6 horas
```

## Boas Práticas

### Segurança

1. ✅ **Backup fora do servidor**: Configure backup off-site (S3, GCS, etc.)
2. ✅ **Criptografia**: Considere criptografar backups sensíveis
3. ✅ **Controle de acesso**: Proteja o diretório de backups
4. ✅ **Teste de restauração**: Teste restauração mensalmente

### Performance

1. ✅ **Horário de baixo uso**: Backups à noite (23:30)
2. ✅ **Compressão**: Considere comprimir backups antigos
3. ✅ **Monitoramento de espaço**: Alertas para disco cheio

### Compliance

1. ✅ **LGPD/GDPR**: Backups incluem dados pessoais
2. ✅ **Retenção legal**: Verifique requisitos do setor
3. ✅ **Auditoria**: Logs de rotação para compliance

## Troubleshooting

### Problema: Backups não sendo criados

**Sintomas**: Nenhum arquivo novo em `backups/`

**Soluções**:
1. Verificar logs do servidor
2. Confirmar que `initializeBackupScheduler()` está sendo chamado
3. Verificar timezone do servidor
4. Testar criação manual via API

### Problema: Rotação não funcionando

**Sintomas**: Muitos backups antigos acumulados

**Soluções**:
1. Verificar permissões do script: `chmod +x scripts/backup-rotation.sh`
2. Verificar logs: `cat logs/backup-rotation.log`
3. Executar manualmente: `./scripts/backup-rotation.sh`
4. Verificar formato de data nos nomes dos arquivos

### Problema: Espaço em disco esgotado

**Sintomas**: Server failing, backups não sendo criados

**Soluções**:
1. Executar rotação manual imediatamente
2. Deletar backups muito antigos manualmente
3. Ajustar política de retenção
4. Implementar compressão de backups

## Roadmap Futuro

Melhorias planejadas:

- [ ] Backup incremental (delta backups)
- [ ] Compressão automática de backups
- [ ] Upload para cloud storage (S3/GCS)
- [ ] Criptografia de backups
- [ ] Script de restauração automatizado
- [ ] Dashboard de monitoramento de backups
- [ ] Notificações de falhas (email/Slack)
- [ ] Backup de arquivos de mídia (imagens Cloudinary)

## Suporte

Para questões sobre backups:
1. Consulte este documento
2. Verifique logs em `logs/backup-rotation.log`
3. Entre em contato com o time de DevOps

---

**Última Atualização**: Outubro 2025  
**Versão da Política**: 1.0  
**Responsável**: DevOps Team
