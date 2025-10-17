# 🔐 Configuração da Keystore para Release APK

## Opção 1: Usar Secrets do GitHub Actions (Recomendado)

Os workflows já estão configurados para usar secrets. Siga o guia em `GITHUB_ACTIONS_SETUP.md`.

## Opção 2: Configuração Manual Local

Se você quer fazer build de release localmente (sem GitHub Actions):

### 1. Criar Keystore

```bash
cd android/app
keytool -genkey -v -keystore euro-dent-release-key.jks \
  -alias euro-dent-key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass SUA_SENHA_AQUI \
  -keypass SUA_SENHA_AQUI \
  -dname "CN=Euro Dent Experts, O=Euro Dent Experts, C=BR"
```

### 2. Criar arquivo de propriedades

Crie `android/key.properties`:

```properties
storeFile=euro-dent-release-key.jks
storePassword=SUA_SENHA_KEYSTORE
keyAlias=euro-dent-key
keyPassword=SUA_SENHA_KEY
```

### 3. Configurar build.gradle

Edite `android/app/build.gradle` e adicione antes de `android {`:

```gradle
def keystorePropertiesFile = rootProject.file("key.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    ...
    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            ...
        }
    }
}
```

### 4. Build Release

```bash
cd android
./gradlew assembleRelease
```

APK estará em: `android/app/build/outputs/apk/release/app-release.apk`

### ⚠️ IMPORTANTE - Segurança

- **NUNCA** commite `key.properties` ou `.jks` no Git
- Adicione ao `.gitignore`:

```
# Keystore files
*.jks
*.keystore
key.properties
android/key.properties
android/app/*.jks
android/app/*.keystore
```

### 💾 Backup da Keystore

Faça backup em múltiplos locais seguros:
1. Gerenciador de senhas (1Password, Bitwarden)
2. Drive criptografado
3. Pen drive em cofre físico

**SEM A KEYSTORE = NÃO CONSEGUE ATUALIZAR O APP NA PLAY STORE!**
