# 🚀 GitHub Actions - Quick Start

Configuração completa de CI/CD para build automático do APK Android.

## ✅ O que foi configurado

### 📁 Arquivos criados:

```
.github/
├── workflows/
│   ├── build-android.yml       ⭐ Build principal (automático)
│   ├── nightly-build.yml       🌙 Build noturno
│   └── quick-build.yml         ⚡ Build rápido (manual)
├── GITHUB_ACTIONS_SETUP.md     📖 Guia completo
├── RELEASE_KEYSTORE_SETUP.md   🔐 Configuração keystore
└── README.md                   📋 Documentação

validate-github-actions.sh      ✓ Script de validação
```

## 🎯 Como usar (3 passos)

### 1️⃣ Commitar e fazer push

```bash
# Validar primeiro
./validate-github-actions.sh

# Commitar
git add .github/ validate-github-actions.sh .gitignore
git commit -m "ci: add GitHub Actions workflows for Android APK builds"
git push origin main
```

### 2️⃣ Executar build manual no GitHub

1. Vá para o repositório no GitHub
2. Clique em **"Actions"** (topo da página)
3. Selecione **"Build Android APK"** (lado esquerdo)
4. Clique em **"Run workflow"** (lado direito)
5. Escolha:
   - **Branch:** `main`
   - **Build type:** `debug`
6. Clique em **"Run workflow"**

⏱️ Aguarde ~10-15 minutos

### 3️⃣ Baixar o APK

1. Ainda em Actions, clique no workflow em execução
2. Role até o final da página
3. Em **"Artifacts"**, clique em **"android-apk"**
4. Um arquivo ZIP será baixado
5. Descompacte para obter o APK
6. Transfira para seu Android e instale!

## 🔄 Builds automáticos

A partir de agora, **sempre que você fizer push para `main`**, um novo APK será gerado automaticamente!

Você pode baixá-lo em:
1. GitHub > Actions > Workflow executado > Artifacts

## 🔐 Configurar Builds Release (Opcional)

Para gerar APKs **assinados** para produção:

1. **Gerar keystore:**
```bash
keytool -genkey -v -keystore euro-dent-release.keystore \
  -alias euro-dent-key -keyalg RSA -keysize 2048 -validity 10000
```

2. **Converter para base64:**
```bash
base64 -w 0 euro-dent-release.keystore > keystore.base64.txt
```

3. **Adicionar secrets no GitHub:**
   - Vá em: Settings > Secrets and variables > Actions
   - Adicione:
     - `ANDROID_KEYSTORE_BASE64` → conteúdo de `keystore.base64.txt`
     - `KEYSTORE_PASSWORD` → sua senha
     - `KEY_ALIAS` → `euro-dent-key`
     - `KEY_PASSWORD` → sua senha

4. **Executar build release:**
   - Actions > Build Android APK > Run workflow
   - Build type: **release**

Veja o guia completo: [`.github/GITHUB_ACTIONS_SETUP.md`](.github/GITHUB_ACTIONS_SETUP.md)

## 📦 Tipos de Build

| Build | Quando usar | Como executar |
|-------|-------------|---------------|
| **Debug** | Testes e desenvolvimento | Push para `main` ou manual |
| **Release** | Produção / Google Play | Manual com secrets configurados |
| **Nightly** | Build automático noturno | Automático às 02:00 UTC |

## 🏷️ Criar Release Oficial

Para criar uma versão oficial com APK assinado:

```bash
# 1. Atualizar versão
npm version patch  # ou minor/major

# 2. Criar tag
git tag v1.0.1
git push origin v1.0.1
```

O workflow irá:
- ✅ Gerar APK release assinado
- ✅ Criar GitHub Release
- ✅ Anexar APK ao release

## 📊 Status do Projeto

Badge para adicionar ao README principal:

```markdown
[![Build Android](https://github.com/SEU_USUARIO/SEU_REPO/actions/workflows/build-android.yml/badge.svg)](https://github.com/SEU_USUARIO/SEU_REPO/actions/workflows/build-android.yml)
```

## 📋 Checklist

- [x] Workflows configurados
- [x] Validação executada com sucesso
- [ ] Fazer push para GitHub
- [ ] Executar primeiro build manual
- [ ] Baixar e testar APK
- [ ] Configurar secrets (se quiser release)
- [ ] Criar primeira tag/release

## 📚 Documentação Completa

- 📖 [Guia Completo de Setup](.github/GITHUB_ACTIONS_SETUP.md)
- 🔐 [Configuração de Keystore](.github/RELEASE_KEYSTORE_SETUP.md)
- 📋 [README do .github](.github/README.md)

## 🆘 Troubleshooting Rápido

**Workflow não aparece no GitHub:**
- Confirme que fez push da pasta `.github/workflows/`
- Workflows só aparecem após o push

**APK não é gerado:**
- Veja os logs no workflow
- Procure por erros na etapa "Build APK"

**Keystore error em release:**
- Verifique se os 4 secrets estão criados
- Confirme que usou `base64 -w 0` (sem quebras de linha)

---

## ⚡ TL;DR (Versão Rápida)

```bash
# 1. Validar
./validate-github-actions.sh

# 2. Push
git add .github/ validate-github-actions.sh .gitignore
git commit -m "ci: add GitHub Actions"
git push

# 3. No GitHub: Actions > Build Android APK > Run workflow (debug)
# 4. Aguardar ~15min
# 5. Baixar APK dos Artifacts
```

**Pronto! 🎉**

---

**Sistema:** GSA - Euro Dent Experts  
**Última atualização:** 17 de Outubro de 2025  
**CI/CD:** GitHub Actions
