# 🚀 GSA Automotive Flutter - Deploy Guide

## ⚠️ PRÉ-REQUISITO CRÍTICO

Antes de qualquer deploy, análise ou build, é **OBRIGATÓRIO** executar:

```bash
flutter gen-l10n
```

Este comando gera os arquivos de internacionalização em `.dart_tool/flutter_gen/gen_l10n/` que são necessários para compilar o app.

## 🛠️ Processo de Deploy Completo

### Opção 1: Script Automatizado (Recomendado)

```bash
cd flutter_app
./build.sh
```

O script `build.sh` executa automaticamente:
1. ✅ `flutter pub get` - Instala dependências
2. ✅ `flutter gen-l10n` - Gera arquivos de i18n (CRÍTICO)
3. ✅ `flutter analyze` - Analisa código

### Opção 2: Comandos Manuais

```bash
cd flutter_app

# 1. Instalar dependências
flutter pub get

# 2. Gerar internacionalização (NÃO PULAR ESTE PASSO!)
flutter gen-l10n

# 3. Analisar código
flutter analyze

# 4. Build para produção
flutter build apk --release
# OU
flutter build appbundle --release
```

## 🌐 Configuração de Ambiente

### Arquivo `.env`

O app usa o arquivo `.env` para configuração:

```env
API_BASE_URL=https://eurodentexperts.replit.app
APP_ENV=production
```

**Importante:** 
- O arquivo `.env` deve existir na raiz do `flutter_app/`
- Use `.env.example` como template se necessário

## 📁 Estrutura de Internacionalização

```
flutter_app/
├── l10n.yaml                          # Configuração do gen-l10n
├── lib/
│   └── l10n/
│       ├── app_pt.arb                # Português (template)
│       ├── app_de.arb                # Alemão
│       └── app_es.arb                # Espanhol
└── .dart_tool/
    └── flutter_gen/
        └── gen_l10n/                 # Arquivos GERADOS (não commitar)
            ├── app_localizations.dart
            ├── app_localizations_pt.dart
            ├── app_localizations_de.dart
            └── app_localizations_es.dart
```

## 🔍 Verificação Pós-Deploy

Após executar o build, verifique:

1. ✅ Arquivos gerados existem:
   ```bash
   ls -la .dart_tool/flutter_gen/gen_l10n/
   ```
   
2. ✅ Análise sem erros:
   ```bash
   flutter analyze
   ```

3. ✅ Conexão com API configurada:
   - Verificar que `.env` tem `API_BASE_URL=https://eurodentexperts.replit.app`

## 🐛 Troubleshooting

### Erro: "Target of URI doesn't exist: 'package:flutter_gen/gen_l10n/app_localizations.dart'"

**Causa:** O comando `flutter gen-l10n` não foi executado.

**Solução:**
```bash
flutter gen-l10n
```

### Erro: "Undefined name 'AppLocalizations'"

**Causa:** Mesma causa acima - arquivos de i18n não foram gerados.

**Solução:** Executar `flutter gen-l10n` ou usar o script `./build.sh`

### Build falha em CI/CD

**Solução:** Adicionar `flutter gen-l10n` ao pipeline ANTES de `flutter analyze` ou `flutter build`:

```yaml
# Exemplo para GitHub Actions
- name: Generate localizations
  run: flutter gen-l10n
  
- name: Analyze
  run: flutter analyze
```

## 📊 Status de Internacionalização

- ✅ **22 screens** totalmente traduzidos
- ✅ **797 translation keys** em PT, DE, ES
- ✅ **100% cobertura** em todos os módulos
- ✅ **Synthetic package** configurado (`flutter_gen`)

## 🔐 Variáveis de Ambiente

| Variável | Valor Produção | Descrição |
|----------|----------------|-----------|
| API_BASE_URL | https://eurodentexperts.replit.app | URL do backend |
| WEB_BASE_URL | https://eurodentexperts.replit.app | URL do frontend web |
| APP_ENV | production | Ambiente (development/production) |

---

**Última atualização:** Outubro 30, 2025
**Versão:** 1.0.1+2
