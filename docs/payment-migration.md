# Migração de Campos de Pagamento

## Resumo
Esta migração adiciona 4 novos campos à tabela `payment_requests` para suportar comprovantes de pagamento:
- `payment_date` (INTEGER) - Data do pagamento
- `payment_method` (TEXT) - Método de pagamento (transfer, pix, cash, check, other)
- `payment_proof` (TEXT) - URL do comprovante (Cloudinary)
- `payment_notes` (TEXT) - Observações do pagamento

## Aplicar Migração

### Desenvolvimento Local (SQLite)
```bash
bun run scripts/add-payment-fields.ts
```

### Produção (Turso)
1. Certifique-se de que as variáveis de ambiente estão configuradas:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`

2. Execute o script:
```bash
bun run scripts/add-payment-fields.ts
```

### Alternativa: SQL Manual (Turso Console)
Se preferir aplicar manualmente via console do Turso:

```sql
ALTER TABLE payment_requests ADD COLUMN payment_date INTEGER;
ALTER TABLE payment_requests ADD COLUMN payment_method TEXT;
ALTER TABLE payment_requests ADD COLUMN payment_proof TEXT;
ALTER TABLE payment_requests ADD COLUMN payment_notes TEXT;
```

## Verificação
Após aplicar a migração, verifique se as colunas foram criadas:

```sql
PRAGMA table_info(payment_requests);
```

Você deverá ver as 4 novas colunas na saída.

## Rollback
⚠️ **Atenção**: SQLite não suporta DROP COLUMN diretamente. Se precisar reverter:

1. Crie uma nova tabela sem as colunas
2. Copie os dados
3. Renomeie as tabelas

**Não recomendado** - mantenha as colunas vazias se não forem usadas.

## Notas
- Esta migração é idempotente (pode ser executada múltiplas vezes sem erro)
- As colunas são opcionais (NULL permitido)
- Não há perda de dados - apenas adição de colunas
