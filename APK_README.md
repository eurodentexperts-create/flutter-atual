# 📱 Gerar APK Android - GSA Automotive

## ✅ Status: Build Preparado!

O projeto foi compilado e sincronizado com sucesso:
- ✅ Build web concluído (`dist/public/`)
- ✅ Sincronizado com Capacitor Android
- ✅ Plugins configurados (Câmera, GPS, Filesystem)

## 🎯 Como Gerar o APK

### Opção 1: 🚀 Android Studio (Mais Fácil - Recomendado)

**Na sua máquina local:**

1. Clone este repositório
2. Instale Node.js e npm
3. Execute:
   ```bash
   npm install
   npm run build
   npx cap sync android
   npx cap open android
   ```
4. No Android Studio:
   - Aguarde o Gradle Sync
   - **Build > Build Bundle(s) / APK(s) > Build APK(s)**
   - APK estará em: `android/app/build/outputs/apk/debug/app-debug.apk`

### Opção 2: 🛠️ Script Automático (Experimental)

**Neste ambiente Replit:**

```bash
./generate_apk.sh
```

Este script vai:
1. Baixar Android SDK Command Line Tools
2. Instalar build tools necessários
3. Fazer build do APK automaticamente

⚠️ **Atenção**: Primeira execução pode demorar ~10-15 minutos e usar ~500MB de disco.

### Opção 3: ☁️ Build em Nuvem (Sem instalações)

Use um serviço de build:

- **GitHub Actions** (grátis)
- **Ionic Appflow** 
- **EAS Build (Expo)**

## 📥 Instalando o APK

1. Baixe o arquivo `.apk` gerado
2. Transfira para seu celular Android
3. Abra o arquivo no celular
4. Permita instalação de fontes desconhecidas (se solicitado)
5. Instale o app!

## 📋 Arquivos Importantes

- `BUILD_APK_INSTRUCTIONS.md` - Guia completo detalhado
- `CAPACITOR_GUIDE.md` - Documentação do Capacitor
- `generate_apk.sh` - Script de build automático
- `android/` - Projeto Android nativo
- `capacitor.config.ts` - Configuração do app

## 🔧 Configurações

Antes de gerar o APK de produção, configure:

```bash
# .env ou Replit Secrets
VITE_API_URL=https://eurodentexperts.com
CLOUDINARY_URL=cloudinary://...
DATABASE_URL=libsql://...
```

## ❓ Precisa de Ajuda?

Consulte `BUILD_APK_INSTRUCTIONS.md` para:
- Troubleshooting
- Build assinado (Google Play)
- Personalização (ícone, nome, etc.)
- Requisitos do sistema

## 🎉 Próximos Passos

Após instalar o APK:
1. Teste câmera, GPS e upload de imagens
2. Verifique conexão com o servidor
3. Teste funcionalidades offline
