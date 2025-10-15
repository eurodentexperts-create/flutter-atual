# 🤖 Build Automático Android com GitHub Actions

Este projeto está configurado para gerar **APK Android automaticamente** usando GitHub Actions - 100% GRÁTIS!

## 📱 Como Funciona

Sempre que você fizer **push para o branch `main`**, o GitHub Actions:

1. ✅ Instala todas as dependências
2. ✅ Faz build do web app (React + Vite)
3. ✅ Configura Android SDK
4. ✅ Adiciona plataforma Capacitor Android
5. ✅ Gera o **APK de debug**
6. ✅ Publica como **Release** no GitHub

## 🚀 Como Baixar o APK

### Método 1: Artifacts (Build Individual)

1. Vá para: `https://github.com/SEU_USER/SEU_REPO/actions`
2. Clique no último workflow **"Build Android APK"**
3. Role até **Artifacts** na parte inferior
4. Baixe **gsa-automotive-debug.apk**

### Método 2: Releases (Versões Publicadas)

1. Vá para: `https://github.com/SEU_USER/SEU_REPO/releases`
2. Baixe o APK da última **Release**
3. Instale no seu celular Android

## ⚙️ Executar Build Manualmente

Se quiser gerar um APK fora do push automático:

1. Vá para: `https://github.com/SEU_USER/SEU_REPO/actions`
2. Clique em **"Build Android APK"**
3. Clique em **"Run workflow"**
4. Aguarde ~5-10 minutos
5. Baixe o APK nos Artifacts

## 📦 Instalar APK no Android

1. **Baixe o APK** do GitHub
2. **Transfira para o celular** (via USB, email, Drive, etc.)
3. **Habilite "Fontes Desconhecidas"** nas configurações
4. **Abra o arquivo APK** e instale

## 🔐 Permissões Necessárias

O APK vai pedir permissão para:
- 📷 Câmera
- 📍 Localização
- 💾 Armazenamento

## 🛠️ Configuração Adicional (Opcional)

### Para Build de Produção (Release):

Edite `.github/workflows/android-build.yml` e troque:
```yaml
./gradlew assembleDebug
```

Por:
```yaml
./gradlew assembleRelease
```

### Para Assinar o APK:

Adicione estes **Secrets** no GitHub:
- `KEYSTORE_FILE` (base64 do arquivo .jks)
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

## ❓ Troubleshooting

**Build falhou?**
- Verifique os logs em: Actions → Build Android APK → Logs
- Certifique-se que `npm run build` funciona localmente

**APK não instala?**
- Habilite "Instalar apps desconhecidos" no Android
- Verifique se baixou o arquivo completo

**Quer iOS também?**
- Requer Mac para build iOS
- GitHub Actions não suporta macOS gratuito para repositórios privados
