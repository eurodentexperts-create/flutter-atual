# 🚀 CodeMagic Setup - GSA Automotive

## 📋 Pré-requisitos

1. Conta no CodeMagic: https://codemagic.io
2. Repositório Git conectado (GitHub, GitLab, ou Bitbucket)
3. **Para builds assinados (Release)**: Keystore Android configurado

---

## ⚙️ Configuração Inicial

### 1. Conectar Repositório

1. Acesse https://codemagic.io
2. Clique em **"Add application"**
3. Conecte seu repositório Git
4. Selecione o repositório **gsa-automotive**

### 2. Configuração Automática

✅ **O arquivo `codemagic.yaml` já está configurado!**

O CodeMagic irá:
- Detectar automaticamente o arquivo `codemagic.yaml` na raiz
- Usar o diretório `flutter_app/` como working directory
- Executar os workflows configurados

**Não é necessário configuração manual na interface!**

### 3. Configurar Workflows

O arquivo `codemagic.yaml` já está configurado com 3 workflows:

| Workflow | Quando Executa | O Que Faz |
|----------|----------------|-----------|
| **android-production** | Push para `main` | Build APK Release assinado |
| **android-debug** | Pull Requests | Build APK Debug para testes |
| **ios-production** | Push para `main` | Build iOS (requer plano pago) |

---

## 🔑 Configurar Secrets (Variáveis de Ambiente)

### Android Release (Obrigatório para Produção)

No CodeMagic, vá em **App Settings → Environment variables** e adicione:

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `CM_KEYSTORE` | Base64 do arquivo `.jks` | Keystore Android |
| `CM_KEYSTORE_PASSWORD` | Senha do keystore | Password do arquivo .jks |
| `CM_KEY_ALIAS` | Alias da chave | Nome da chave dentro do keystore |
| `CM_KEY_PASSWORD` | Senha da chave | Password da chave específica |

#### Como gerar o Base64 do Keystore:

```bash
# No terminal (Linux/Mac)
base64 -i seu-keystore.jks -o keystore-base64.txt

# No Windows (PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("seu-keystore.jks")) | Out-File keystore-base64.txt
```

### iOS (Opcional - Requer Plano Pago)

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `APP_STORE_CONNECT_PRIVATE_KEY` | Chave API | App Store Connect API Key |
| `APP_STORE_CONNECT_KEY_IDENTIFIER` | Key ID | Identificador da chave |
| `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID | ID do emissor |

---

## 📱 Android: Gerar Keystore (Se Não Tem)

Se você ainda não tem um keystore para assinar o APK:

```bash
keytool -genkey -v -keystore release-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload-key
```

**Guarde essas informações:**
- Senha do keystore
- Alias da chave
- Senha da chave

---

## 🎯 Como Usar

### Build Automático

**Já configurado!** Sempre que você fizer push para `main`:
1. CodeMagic detecta automaticamente
2. Executa o workflow `android-production`
3. Gera APK Release assinado
4. Envia por email quando completar

### Build Manual

1. Acesse CodeMagic Dashboard
2. Selecione o projeto **gsa-automotive**
3. Clique em **"Start new build"**
4. Escolha o workflow: `android-production` ou `android-debug`
5. Clique em **"Start build"**

---

## 📦 Baixar APKs

### Após o Build:

1. Vá para **Builds** no CodeMagic
2. Clique no build concluído
3. Na seção **Artifacts**, baixe:
   - `app-arm64-v8a-release.apk` (64-bit, mais comum)
   - `app-armeabi-v7a-release.apk` (32-bit, compatibilidade)
   - `app-x86_64-release.apk` (emuladores)

### Instalar no Android:

1. Transfira o APK para o celular
2. Habilite "Fontes Desconhecidas" nas configurações
3. Abra o arquivo APK e instale

---

## 🍎 iOS Build (Opcional)

**Requisitos:**
- Conta Apple Developer ($99/ano)
- Plano CodeMagic pago (necessário para builds iOS)
- Certificados iOS configurados

**Passos:**
1. Configure certificados no CodeMagic
2. O workflow `ios-production` já está pronto
3. Build gera arquivo `.ipa` para TestFlight ou App Store

---

## ⚡ Otimizações

### Reduzir Tempo de Build

Edite `codemagic.yaml` e ajuste:

```yaml
instance_type: mac_mini_m1  # Mais rápido (plano pago)
# ou
instance_type: linux_x2     # Grátis, mais lento
```

### Desabilitar Análise de Código

Remova a seção `flutter analyze` se quiser builds mais rápidos:

```yaml
# Comente ou remova:
# - name: Analyze code
#   script: flutter analyze
```

---

## 🔧 Troubleshooting

### ❌ Erro: "Keystore not found"

**Solução:**
- Verifique se adicionou `CM_KEYSTORE` nas variáveis de ambiente
- Certifique-se que o Base64 está correto

### ❌ Erro: "Signing failed"

**Solução:**
- Confira as senhas: `CM_KEYSTORE_PASSWORD`, `CM_KEY_PASSWORD`
- Verifique o alias: `CM_KEY_ALIAS`

### ❌ Build muito lento

**Solução:**
- Upgrade para plano pago (máquinas M1 são 3x mais rápidas)
- Remova análise de código para desenvolvimento

### ❌ iOS não compila

**Solução:**
- iOS requer plano pago do CodeMagic
- Configure certificados Apple Developer

---

## 📊 Comparação de Planos

| Recurso | Grátis | Pago |
|---------|--------|------|
| Builds Android | ✅ 500 min/mês | ✅ Ilimitado |
| Builds iOS | ❌ | ✅ |
| Máquina M1 | ❌ | ✅ |
| Build Prioritário | ❌ | ✅ |
| Suporte | Community | Email/Chat |

**Preço:** A partir de $40/mês

---

## 📧 Notificações por Email

Edite o email em `codemagic.yaml`:

```yaml
publishing:
  email:
    recipients:
      - seu-email@exemplo.com  # ← Altere aqui
```

---

## 🎯 Próximos Passos

1. ✅ Criar conta no CodeMagic
2. ✅ Conectar repositório Git
3. ✅ Adicionar variáveis de ambiente (keystore)
4. ✅ Alterar email de notificação
5. ✅ Fazer push para `main` e aguardar build
6. ✅ Baixar APK nos Artifacts

**Dúvidas?** Acesse: https://docs.codemagic.io
