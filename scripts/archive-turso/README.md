# Scripts Arquivados do Turso

Esta pasta contém scripts de migração e manutenção do Turso que foram substituídos pela migração para Supabase PostgreSQL.

## Data da Migração
02 de Novembro de 2025

## Motivo da Migração
O Turso (LibSQL) tinha limitação de memória (~512MB por query) que causava falhas nas queries complexas do dashboard (SQLITE_NOMEM errors). A migração para Supabase PostgreSQL (2GB work_mem) resolveu esse problema.

## Scripts Arquivados

- `create-tables.ts` - Criação de tabelas no Turso
- `migrate-from-old-db.ts` - Migração do banco antigo para Turso
- `restore-backup.ts` - Restauração de backup no Turso
- `simple-restore.ts` - Restauração simplificada no Turso
- `verify-restore.ts` - Verificação de restauração no Turso

## Scripts Atuais (Supabase)

Os scripts ativos para Supabase estão em:
- `scripts/create-supabase-schema.sql` - Schema PostgreSQL completo
- `scripts/import-to-supabase.ts` - Importação de dados com validação

## Dados de Migração

Backup completo do Turso disponível em:
- `migration-backup/turso-export-2025-11-02T19-53-09.448Z.json` (42MB)

**Status:** ✅ Migração 100% completa e validada
