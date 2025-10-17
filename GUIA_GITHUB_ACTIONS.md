# 📱 Guia: Gerar APK com GitHub Actions

## ✅ O que já está configurado

O workflow `.github/workflows/build-android.yml` já está pronto! Ele:
- ✅ Gera APK automaticamente em cada push
- ✅ Permite build manual (debug ou release)
- ✅ Cria releases automáticas para tags
- ✅ Usa Bun para builds rápidos
- ✅ Faz cache de dependências

---

## 🚀 Como gerar o APK

### Opção 1: Build Manual (Mais Rápido)

1. Vá para **Actions** no GitHub
2. Clique em **"Build Android APK"**
3. Clique em **"Run workflow"**
4. Escolha:
   - **Branch:** main
   - **Build type:** debug (para testes) ou release (para produção)
5. Clique em **"Run workflow"**
6. Aguarde 5-10 minutos
7. Baixe o APK em **Artifacts**

### Opção 2: Build Automático

Qualquer push para `main`, `master` ou `develop` gera um APK debug automaticamente.

### Opção 3: Release com Tag

Para criar uma release oficial:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Isso gera um APK release assinado e cria uma release no GitHub.

---

## 🔐 Configurar Secrets (para APK Release)

Para gerar APKs de **produção assinados**, configure 4 secrets no GitHub:

### 1. Criar Keystore

No terminal local:

```bash
keytool -genkey -v -keystore release.keystore \
  -alias euro-dent-key \
  -keyalg RSA -keysize 2048 -validity 10000
```

Anote a senha que você criar!

### 2. Converter para Base64

```bash
base64 release.keystore > release.keystore.txt
```

### 3. Adicionar Secrets no GitHub

Vá em: **Settings → Secrets and variables → Actions → New repository secret**

Crie 4 secrets:

| Nome | Valor |
|------|-------|
| `ANDROID_KEYSTORE_BASE64` | Conteúdo do arquivo `release.keystore.txt` |
| `KEYSTORE_PASSWORD` | Senha da keystore |
| `KEY_ALIAS` | `euro-dent-key` (ou o alias que você usou) |
| `KEY_PASSWORD` | Mesma senha da keystore |

---

## 📦 Onde encontrar o APK

### Build Manual/Automático:
1. Vá em **Actions**
2. Clique no workflow executado
3. Role até **Artifacts**
4. Baixe **"android-apk"**

### Release com Tag:
1. Vá em **Releases**
2. Encontre a versão (ex: v1.0.0)
3. Baixe o APK diretamente

---

## 🎯 Resumo Rápido

**Para TESTAR (debug):**
```
Actions → Build Android APK → Run workflow → debug
```

**Para PRODUÇÃO (release):**
```bash
# 1. Configure os secrets (uma vez só)
# 2. Crie uma tag:
git tag v1.0.0
git push origin v1.0.0
```

**Baixar APK:**
```
Actions → Última execução → Artifacts → android-apk
```

---

## 🔍 Verificar Status do Build

- ✅ Verde = APK gerado com sucesso
- ❌ Vermelho = Erro no build
- 🟡 Amarelo = Build em andamento

Tempo médio: **5-10 minutos**

---

## 💡 Dicas

1. **Debug builds** são para testes - instalam em qualquer dispositivo
2. **Release builds** precisam de keystore - para Google Play Store
3. Guarde a keystore em local seguro - sem ela não pode atualizar o app!
4. O workflow faz cache - builds seguintes são mais rápidos

---

## ❓ Problemas Comuns

**"Artifact not found"**
→ Verifique se o workflow completou (ícone verde ✅)

**"Build failed"**
→ Veja os logs do workflow para identificar o erro

**"Invalid keystore"**
→ Verifique se os 4 secrets estão corretos

---

**Pronto!** Agora você pode gerar APKs automaticamente! 🚀
