# 📱 Como Gerar o APK do GSA Automotive

## ✅ Build Preparado!

O projeto web foi compilado e sincronizado com sucesso com o Capacitor Android. Os arquivos estão prontos na pasta `android/`.

## 🎯 Opções para Gerar o APK

### Opção 1: Android Studio (Recomendado) ⭐

Esta é a forma mais completa e permite assinar o APK para publicação.

#### Passo a passo:

1. **Clone o repositório na sua máquina local**:
   ```bash
   git clone [URL_DO_REPOSITORIO]
   cd gsa-automotive
   npm install
   ```

2. **Build da aplicação web e sincronize com Capacitor**:
   ```bash
   npm run build
   npx cap sync android
   ```

3. **Abra o projeto Android no Android Studio**:
   ```bash
   npx cap open android
   ```

4. **No Android Studio**:
   - Aguarde o Gradle Sync finalizar
   - Clique em **Build > Build Bundle(s) / APK(s) > Build APK(s)**
   - Aguarde a compilação (primeira vez pode demorar)
   - Quando finalizar, clique em **locate** para encontrar o APK

5. **Localização do APK**:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

#### Para APK de Produção (assinado):

1. **Build > Generate Signed Bundle / APK**
2. Selecione **APK**
3. Configure ou crie uma **keystore**
4. Selecione **release** como build variant
5. APK ficará em: `android/app/build/outputs/apk/release/app-release.apk`

---

### Opção 2: Gradle via Linha de Comando 🛠️

Se você tem Android SDK instalado mas não quer usar Android Studio:

1. **Clone o repositório**:
   ```bash
   git clone [URL_DO_REPOSITORIO]
   cd gsa-automotive
   npm install
   ```

2. **Build da aplicação web e sincronize com Capacitor**:
   ```bash
   npm run build
   npx cap sync android
   ```

3. **Configure variáveis de ambiente**:
   ```bash
   export ANDROID_HOME=/path/to/android/sdk
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin
   ```

4. **Build do APK Debug**:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```

5. **APK gerado em**:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

---

### Opção 3: Serviços de Build em Nuvem ☁️

Se você não tem Android Studio instalado, use um serviço de build em nuvem:

#### **EAS Build (Expo)** - Grátis para projetos open source

1. Instale EAS CLI:
   ```bash
   npm install -g eas-cli
   ```

2. Configure:
   ```bash
   eas login
   eas build:configure
   ```

3. Build:
   ```bash
   eas build --platform android
   ```

#### **Ionic Appflow**

1. Crie conta em https://ionic.io/appflow
2. Conecte o repositório
3. Configure build Android
4. Execute build na dashboard

#### **GitHub Actions / CircleCI / GitLab CI**

Configure um pipeline CI/CD com Android SDK para builds automáticos.

---

## 📋 Checklist Antes de Gerar o APK

- [ ] Variáveis de ambiente configuradas (`.env` ou Secrets)
- [ ] URL da API de produção configurada (`VITE_API_URL`)
- [ ] Cloudinary configurado
- [ ] Database URL configurada (Turso)
- [ ] Ícone e splash screen personalizados (opcional)
- [ ] Permissões verificadas no `AndroidManifest.xml`

---

## 🔧 Configurações Importantes

### 1. URL da API

Edite `.env` ou configure no Replit Secrets:

```bash
# Para produção
VITE_API_URL=https://eurodentexperts.com

# Para desenvolvimento local
VITE_API_URL=http://192.168.1.XXX:5000
```

### 2. Ícone do App

Para personalizar o ícone:

1. Coloque um ícone PNG (1024x1024) em `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`
2. Ou use ferramentas como https://icon.kitchen
3. Execute `npx cap sync android`

### 3. Nome do App

Edite `android/app/src/main/res/values/strings.xml`:

```xml
<string name="app_name">GSA Automotive</string>
```

---

## 🚀 Instalando o APK no Dispositivo

### Via USB (ADB):

```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Via Transferência de Arquivo:

1. Copie o APK para o celular
2. Abra o arquivo APK no celular
3. Permita instalação de fontes desconhecidas (se necessário)
4. Instale

---

## 📱 Requisitos do Dispositivo Android

- **Android 6.0 (API 23)** ou superior
- Câmera (para captura de fotos)
- GPS (para localização)
- ~50 MB de espaço livre

---

## 🔐 Assinatura do APK (Para Google Play)

Para publicar na Google Play Store, você precisa de um APK assinado:

1. **Crie uma keystore**:
   ```bash
   keytool -genkey -v -keystore gsa-automotive.keystore -alias gsa -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configure no Android Studio**:
   - Build > Generate Signed Bundle / APK
   - Use a keystore criada
   - Salve as credenciais em local seguro

3. **Build AAB** (recomendado para Play Store):
   - Selecione **Android App Bundle (AAB)** ao invés de APK
   - Google Play otimiza automaticamente para cada dispositivo

---

## ❓ Troubleshooting

### "Android SDK not found"
- Instale Android Studio ou configure ANDROID_HOME

### "Build failed - insufficient memory"
- Aumente memória do Gradle em `android/gradle.properties`:
  ```
  org.gradle.jvmargs=-Xmx4096m
  ```

### "Permission denied: gradlew"
- Execute: `chmod +x android/gradlew`

### APK não instala no celular
- Verifique se Android é 6.0+
- Habilite "Fontes desconhecidas" nas configurações
- Desinstale versão anterior se existir

---

## 📚 Documentação Adicional

- [Capacitor Android Docs](https://capacitorjs.com/docs/android)
- [Android Studio Guide](https://developer.android.com/studio)
- [Google Play Publishing](https://play.google.com/console/about/guides/releasewithconfidence/)

---

## 🎉 Próximos Passos

Após gerar o APK:

1. ✅ Teste em dispositivo real
2. ✅ Verifique todas as funcionalidades (câmera, GPS, uploads)
3. ✅ Configure analytics (opcional)
4. ✅ Prepare screenshots para a loja
5. ✅ Publique na Google Play Store

---

**Dica**: Para desenvolvimento contínuo, considere configurar um pipeline CI/CD que gere builds automaticamente a cada commit!
