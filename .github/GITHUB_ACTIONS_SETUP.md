# 🚀 Configuração GitHub Actions - Build Android Automático

Este guia explica como configurar os workflows do GitHub Actions para build automático do APK Android.

## 📋 Workflows Criados

### 1. **`build-android.yml`** - Build Principal
**Dispara quando:**
- ✅ Push na branch `main`, `master` ou `develop`
- ✅ Pull Request para `main` ou `master`
- ✅ Nova tag `v*` (ex: `v1.0.0`)
- ✅ Manualmente via "Actions" > "Run workflow"

**O que faz:**
- 🔨 Build completo do APK (debug ou release)
- 📤 Upload do APK como artifact
- 🚀 Cria release no GitHub (para tags)
- 💬 Comenta em PRs com link do APK

### 2. **`nightly-build.yml`** - Build Noturno
**Dispara quando:**
- ⏰ Todo dia às 02:00 UTC (23:00 Brasília)
- 🔄 Manualmente

**O que faz:**
- 🔨 Build de debug automático
- 📧 Cria issue se falhar
- 💾 Mantém APK por 7 dias

### 3. **`quick-build.yml`** - Build Rápido
**Dispara quando:**
- 🖱️ Apenas manualmente

**O que faz:**
- ⚡ Build otimizado e rápido
- 📤 Upload do APK
- ⏱️ Timeout de 30 minutos

---

## 🔐 Configuração de Secrets (Para Build Release)

Para gerar APKs **assinados** (release), você precisa configurar secrets no GitHub.

### Passo 1: Gerar Keystore

No seu computador local, execute:

```bash
keytool -genkey -v -keystore euro-dent-release.keystore \
  -alias euro-dent-key -keyalg RSA -keysize 2048 -validity 10000
```

Você será solicitado a fornecer:
- **Senha da keystore** (ex: `MinhaSenhaSegura123`)
- **Senha da key** (pode ser a mesma)
- **Nome:** `Euro Dent Experts`
- **Organização:** `Euro Dent Experts`
- **Cidade, Estado, País**

⚠️ **IMPORTANTE:** Guarde essas senhas em local seguro!

### Passo 2: Converter Keystore para Base64

```bash
base64 -w 0 euro-dent-release.keystore > keystore.base64.txt
```

Isso cria um arquivo `keystore.base64.txt` com o conteúdo codificado.

### Passo 3: Configurar Secrets no GitHub

1. Vá para o repositório no GitHub
2. Clique em `Settings` > `Secrets and variables` > `Actions`
3. Clique em `New repository secret`
4. Adicione os seguintes secrets:

| Nome do Secret | Valor | Descrição |
|----------------|-------|-----------|
| `ANDROID_KEYSTORE_BASE64` | Conteúdo do `keystore.base64.txt` | Keystore codificada em base64 |
| `KEYSTORE_PASSWORD` | Senha da keystore | A senha que você definiu |
| `KEY_ALIAS` | `euro-dent-key` | O alias usado na criação |
| `KEY_PASSWORD` | Senha da key | Geralmente a mesma da keystore |

### Exemplo de Criação:

```
Nome: ANDROID_KEYSTORE_BASE64
Secret: /u3+7QAAAAIAAAABAAAAAQALZXVyby1kZW50LWtleQAA... (muito longo)

Nome: KEYSTORE_PASSWORD
Secret: MinhaSenhaSegura123

Nome: KEY_ALIAS
Secret: euro-dent-key

Nome: KEY_PASSWORD
Secret: MinhaSenhaSegura123
```

---

## 🎯 Como Usar os Workflows

### Build Automático em Push

Simplesmente faça push para a branch `main`:

```bash
git add .
git commit -m "feat: nova funcionalidade"
git push origin main
```

O workflow será disparado automaticamente e o APK estará disponível nos artifacts.

### Build Manual (Debug)

1. Vá para o GitHub: `Actions` > `Build Android APK`
2. Clique em `Run workflow`
3. Selecione a branch
4. Escolha `debug` como build type
5. Clique em `Run workflow`

Aguarde ~10-15 minutos e o APK estará pronto nos artifacts.

### Build Manual (Release)

1. Vá para o GitHub: `Actions` > `Build Android APK`
2. Clique em `Run workflow`
3. Selecione a branch
4. Escolha `release` como build type
5. Clique em `Run workflow`

**Nota:** Requer os secrets configurados!

### Criar Release com Tag

Para criar uma release oficial com APK assinado:

```bash
# Incrementar versão no package.json primeiro
npm version patch  # ou minor, ou major

# Criar tag
git tag v1.0.1
git push origin v1.0.1
```

O workflow irá:
1. ✅ Build do APK release assinado
2. ✅ Criar GitHub Release
3. ✅ Anexar APK ao release
4. ✅ Gerar notas de release

---

## 📥 Como Baixar o APK Gerado

### De Artifacts (Builds normais):

1. Vá para `Actions` no GitHub
2. Clique no workflow executado
3. Role até `Artifacts`
4. Clique em `android-apk` para baixar
5. Descompacte o ZIP
6. O APK estará dentro

### De Releases (Tags):

1. Vá para `Releases` no GitHub
2. Clique na release desejada (ex: `v1.0.1`)
3. Em `Assets`, clique no arquivo `.apk`
4. Download direto, sem ZIP!

---

## 🔧 Configurações Adicionais

### Modificar Branch do Build Automático

Edite `.github/workflows/build-android.yml`:

```yaml
on:
  push:
    branches:
      - main
      - develop      # Adicione aqui
      - staging      # Ou aqui
```

### Alterar Horário do Build Noturno

Edite `.github/workflows/nightly-build.yml`:

```yaml
schedule:
  # Formato: minuto hora dia mês dia-semana
  - cron: '0 2 * * *'  # 02:00 UTC = 23:00 Brasília
  # Exemplo: 08:00 UTC = 05:00 Brasília
  # - cron: '0 8 * * *'
```

### Desabilitar Build Noturno

Comente ou remova o arquivo `.github/workflows/nightly-build.yml`

---

## 🐛 Troubleshooting

### Erro: "Keystore not found"

**Problema:** Secret `ANDROID_KEYSTORE_BASE64` não configurado ou inválido.

**Solução:**
1. Verifique se o secret foi criado corretamente
2. Certifique-se que usou `base64 -w 0` (sem quebras de linha)
3. Recrie o secret se necessário

### Erro: "Keystore password incorrect"

**Problema:** Senha do secret `KEYSTORE_PASSWORD` está incorreta.

**Solução:**
1. Verifique a senha salva
2. Atualize o secret com a senha correta

### Erro: "Gradle build failed"

**Problema:** Erro no build do Gradle (Android).

**Solução:**
1. Veja os logs detalhados no workflow
2. Teste localmente: `cd android && ./gradlew assembleDebug`
3. Pode ser falta de memória - o GitHub tem limite

### APK não é gerado

**Problema:** Workflow completa mas APK não aparece.

**Solução:**
1. Verifique os logs na etapa "Build APK"
2. Procure por erros de compilação
3. Certifique-se que `dist/public` foi criado

### Build muito lento (>30 min)

**Problema:** GitHub Actions tem runners limitados.

**Solução:**
1. Use `quick-build.yml` para testes rápidos
2. Ative cache do Gradle (já configurado)
3. Considere usar self-hosted runners

---

## 📊 Monitoramento

### Ver Status dos Workflows

1. Vá para `Actions` no GitHub
2. Verá lista de todos os workflows executados
3. ✅ Verde = sucesso
4. ❌ Vermelho = falhou
5. 🟡 Amarelo = em execução

### Receber Notificações

1. Vá para `Settings` > `Notifications`
2. Ative `Actions` em "Email notifications"
3. Você receberá email quando builds falharem

### Badge no README

Adicione ao seu `README.md`:

```markdown
[![Build Android APK](https://github.com/USUARIO/REPO/actions/workflows/build-android.yml/badge.svg)](https://github.com/USUARIO/REPO/actions/workflows/build-android.yml)
```

Substitua `USUARIO/REPO` pelo seu repositório.

---

## 🔒 Segurança

### ✅ Boas Práticas:

- ✅ Nunca commite a keystore no repositório
- ✅ Use secrets do GitHub para senhas
- ✅ Keystore só existe durante o build
- ✅ Secrets são criptografados pelo GitHub
- ✅ Apenas administradores veem secrets

### ⚠️ Nunca faça:

- ❌ Commitar arquivos `.keystore` ou `.jks`
- ❌ Colocar senhas em código
- ❌ Compartilhar secrets publicamente
- ❌ Usar a mesma keystore para desenvolvimento e produção

---

## 📞 Recursos Adicionais

- 📖 [Documentação GitHub Actions](https://docs.github.com/en/actions)
- 📖 [Capacitor Android](https://capacitorjs.com/docs/android)
- 📖 [Gradle Build Tool](https://gradle.org/guides/)
- 🔐 [Assinatura de Apps Android](https://developer.android.com/studio/publish/app-signing)

---

## ✅ Checklist Final

Antes de usar em produção, confirme:

- [ ] Repositório criado no GitHub
- [ ] Workflows commitados (pasta `.github/workflows/`)
- [ ] Secrets configurados (para release)
- [ ] Testado build manual
- [ ] APK baixado e instalado com sucesso
- [ ] Keystore em backup seguro
- [ ] Senhas salvas em gerenciador de senhas

---

**Última atualização:** 17 de Outubro de 2025  
**Sistema:** GSA - Euro Dent Experts  
**CI/CD:** GitHub Actions
