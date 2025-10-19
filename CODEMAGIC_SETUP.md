# 📱 Guia de Configuração - CodeMagic CI/CD

Este guia detalha como configurar o CodeMagic para compilar automaticamente o APK do GSA Automotive.

---

## 📋 Pré-requisitos

- ✅ Conta no CodeMagic (https://codemagic.io/signup)
- ✅ Repositório Git do projeto (GitHub, GitLab, ou Bitbucket)
- ✅ Acesso ao repositório como Admin

---

## 🚀 Configuração Inicial

### 1️⃣ Adicionar o Projeto no CodeMagic

1. Acesse https://codemagic.io
2. Faça login com sua conta GitHub/GitLab/Bitbucket
3. Clique em **"Add application"**
4. Selecione o repositório **GSA Automotive**
5. O CodeMagic detectará automaticamente o arquivo `codemagic.yaml`

### 2️⃣ Configurar Variáveis de Ambiente

**Criar Grupo de Variáveis:**

1. Vá para **App Settings** → **Environment variables**
2. Clique em **"Add variable group"**
3. Nome do grupo: `gsa_env`
4. Adicione as seguintes variáveis:

| Nome da Variável | Valor | Seguro? |
|------------------|-------|---------|
| `VITE_API_URL` | `https://eurodentexperts.com` | Não |
| `NODE_ENV` | `production` | Não |

> ⚠️ **Importante:** Marque como "Secure" apenas variáveis sensíveis (senhas, tokens, etc.)

### 3️⃣ Commit do Arquivo de Configuração

Execute no terminal:

```bash
git add codemagic.yaml CODEMAGIC_SETUP.md
git commit -m "Add CodeMagic CI/CD configuration"
git push origin main
```

### 4️⃣ Iniciar o Build

**Opção A - Build Manual:**
1. Vá para **Builds** no CodeMagic
2. Clique em **"Start new build"**
3. Selecione o workflow: `android-debug`
4. Clique em **"Start new build"**

**Opção B - Build Automático:**
O build será iniciado automaticamente em cada `git push` para a branch `main`.

---

## 📦 Baixar o APK Compilado

Após o build ser concluído (5-10 minutos):

1. Acesse a aba **"Builds"** no CodeMagic
2. Clique no build concluído (verde ✅)
3. Vá para a aba **"Artifacts"**
4. Baixe o arquivo: `gsa-debug-build-XXX.apk`

Ou receba por email (configure em `publishing` → `email`).

---

## 🔐 Configuração Avançada - Release Build (Opcional)

Para gerar APK/AAB assinado para publicação no Google Play:

### 1️⃣ Gerar Keystore

Execute no terminal (apenas uma vez):

```bash
keytool -genkey -v -keystore gsa-release.keystore -storetype JKS \
  -keyalg RSA -keysize 2048 -validity 10000 -alias gsa
```

**Preencha as informações:**
- Nome: Euro Dent Experts
- Organização: Euro Dent Experts
- Cidade: [Sua cidade]
- Estado: [Seu estado]
- País: PT

**Guarde as senhas em local seguro!**

### 2️⃣ Upload do Keystore no CodeMagic

1. Vá para **Team Settings** → **Code signing identities**
2. Clique na aba **"Android keystores"**
3. Clique em **"Upload keystore"**
4. Preencha:
   - **Keystore file:** Selecione `gsa-release.keystore`
   - **Keystore password:** Senha do keystore
   - **Key alias:** `gsa`
   - **Key password:** Senha da chave
   - **Reference name:** `gsa_keystore`

### 3️⃣ Habilitar Release Build

No arquivo `codemagic.yaml`, **descomente** a seção `android-release`:

```yaml
# Remova o comentário (#) das linhas do workflow android-release
android-release:
  name: Android Release Build
  # ... resto da configuração
```

### 4️⃣ Criar Tag para Build de Release

```bash
git tag v1.0.0
git push origin v1.0.0
```

O CodeMagic iniciará automaticamente o build de release.

---

## 🎯 Workflows Disponíveis

| Workflow | Gatilho | Descrição | Artefato |
|----------|---------|-----------|----------|
| **android-debug** | Push na `main` | Build de desenvolvimento (não assinado) | APK Debug |
| **android-release** | Tag `v*.*.*` | Build de produção (assinado) | AAB/APK Release |
| **build-check** | Pull Request | Apenas verifica compilação | Nenhum |

---

## 🐛 Troubleshooting

### ❌ Erro: "node_modules not found"

**Solução:** Limpe o cache:
1. **App Settings** → **Build cache**
2. Clique em **"Clear cache"**

### ❌ Erro: "Gradle build failed" ou "invalid source release: 21"

**Solução:** O projeto usa Java 17 LTS com conversão automática.

Capacitor 7.x gera arquivos com Java 21, mas o workflow converte automaticamente para Java 17 (mais estável em CI/CD).

Se o erro persistir, verifique se o script de conversão está rodando:
```yaml
- name: Fix Java version compatibility (21 → 17)
  script: |
    sed -i '' 's/JavaVersion.VERSION_21/JavaVersion.VERSION_17/g' android/app/capacitor.build.gradle
```

**Solução 2:** Aumente o timeout:
```yaml
max_build_duration: 90  # Aumente de 60 para 90
```

### ❌ Erro: "Capacitor sync failed"

**Solução:** Certifique-se de que `npm run build` roda antes de `npx cap sync`:
```yaml
scripts:
  - name: Build frontend
    script: npm run build
  - name: Sync Capacitor
    script: npx cap sync android
```

### 📧 Build muito lento (>40 minutos)

**Solução:** Use instâncias M2 (muito mais rápidas):
```yaml
instance_type: mac_mini_m2  # Em vez de mac_mini_m1
```

> **Nota:** M2 está disponível apenas em planos pagos (~$20/mês)

---

## 📊 Custos e Limites

| Plano | Minutos Grátis/Mês | Preço após limite |
|-------|-------------------|-------------------|
| **Free** | 500 min (M1) | - |
| **Team** | 1000 min (M2) | $20/mês + $0.038/min |
| **Professional** | 3000 min (M2) | $100/mês + $0.038/min |

**Estimativa de tempo por build:**
- Debug build (M1): ~15-20 minutos
- Debug build (M2): ~5-8 minutos
- Release build (M2): ~8-12 minutos

**Builds por mês (Free tier):**
- M1: ~25 builds
- M2: ~100 builds (plano pago)

---

## 📚 Recursos Adicionais

- **Documentação Oficial:** https://docs.codemagic.io/yaml-quick-start/building-an-ionic-app/
- **Exemplos:** https://github.com/codemagic-ci-cd/codemagic-sample-projects
- **Suporte:** support@codemagic.io
- **Status do Serviço:** https://status.codemagic.io/

---

## 🎉 Próximos Passos

1. ✅ Configure as variáveis de ambiente
2. ✅ Faça o primeiro build manual
3. ✅ Teste o APK no dispositivo
4. ✅ Configure notificações por email
5. ✅ (Opcional) Configure build de release
6. ✅ (Opcional) Publique no Google Play Store

---

## 📞 Suporte

Se encontrar problemas:

1. Verifique os **logs do build** no CodeMagic
2. Consulte a seção **Troubleshooting** acima
3. Entre em contato com o suporte do CodeMagic
4. Abra uma issue no repositório do projeto

---

**Configuração criada em:** 19/10/2025  
**Versão do Capacitor:** 7.4.3  
**Versão do Node.js:** 20  
**Versão do Java:** 17 LTS (CI/CD) | 21 (Local)
