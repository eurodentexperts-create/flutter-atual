# 🤖 GitHub Actions CI/CD - Euro Dent Experts

Este diretório contém os workflows automatizados para build e deploy do aplicativo Android.

## 📁 Estrutura

```
.github/
├── workflows/
│   ├── build-android.yml      # Build principal (automático + manual)
│   ├── nightly-build.yml      # Build noturno (todo dia 02:00 UTC)
│   └── quick-build.yml        # Build rápido (apenas manual)
├── GITHUB_ACTIONS_SETUP.md    # 📖 Guia completo de configuração
├── RELEASE_KEYSTORE_SETUP.md  # 🔐 Configuração da keystore
└── README.md                   # Este arquivo
```

## 🚀 Quick Start

### Para começar a usar:

1. **Leia o guia completo:** [GITHUB_ACTIONS_SETUP.md](./GITHUB_ACTIONS_SETUP.md)
2. **Configure os secrets** (para release builds)
3. **Faça push** ou **execute manualmente**
4. **Baixe o APK** dos artifacts

### Build Manual Rápido:

1. Vá para `Actions` > `Quick Build (Manual)`
2. Clique em `Run workflow`
3. Aguarde ~10 minutos
4. Baixe o APK dos artifacts

## 📋 Workflows Disponíveis

| Workflow | Quando executa | Tempo ~| Output |
|----------|----------------|--------|--------|
| **Build Android APK** | Push, PR, Tag, Manual | 15min | APK debug/release |
| **Nightly Build** | Todo dia 02:00 UTC | 12min | APK debug |
| **Quick Build** | Manual apenas | 10min | APK debug |

## 🔐 Secrets Necessários (Release)

Para gerar APK assinado (release):

| Secret | Descrição |
|--------|-----------|
| `ANDROID_KEYSTORE_BASE64` | Keystore em base64 |
| `KEYSTORE_PASSWORD` | Senha da keystore |
| `KEY_ALIAS` | Alias da key |
| `KEY_PASSWORD` | Senha da key |

**Veja:** [GITHUB_ACTIONS_SETUP.md](./GITHUB_ACTIONS_SETUP.md#-configuração-de-secrets-para-build-release)

## 📊 Status dos Workflows

Adicione este badge ao README principal:

```markdown
[![Build Android](https://github.com/SEU_USUARIO/SEU_REPO/actions/workflows/build-android.yml/badge.svg)](https://github.com/SEU_USUARIO/SEU_REPO/actions/workflows/build-android.yml)
```

## 🛠️ Manutenção

### Atualizar versão do Bun:

Edite todos os workflows e altere:
```yaml
env:
  BUN_VERSION: '1.0.23'  # Altere aqui
```

### Atualizar versão do Java:

```yaml
env:
  JAVA_VERSION: '17'  # Altere aqui
```

### Adicionar nova branch para auto-build:

Em `build-android.yml`:
```yaml
on:
  push:
    branches:
      - main
      - develop  # Adicione aqui
```

## 📞 Ajuda

- 📖 [Guia Completo](.github/GITHUB_ACTIONS_SETUP.md)
- 🔐 [Setup Keystore](.github/RELEASE_KEYSTORE_SETUP.md)
- 🐛 [Troubleshooting](.github/GITHUB_ACTIONS_SETUP.md#-troubleshooting)

## ✅ Checklist Pré-Deploy

- [ ] Workflows commitados
- [ ] Secrets configurados (se usar release)
- [ ] Testado build manual
- [ ] APK testado em dispositivo
- [ ] Keystore em backup seguro
- [ ] Versão atualizada em `package.json`

---

**Automação:** GitHub Actions  
**Sistema:** GSA - Euro Dent Experts  
**Última atualização:** 17 de Outubro de 2025
