# Guia de Configuração Capacitor - GSA Automotive

## 📱 Sobre

O GSA Automotive agora suporta builds nativos para Android e iOS usando o Capacitor. O app pode acessar recursos nativos do dispositivo:

- 📷 **Câmera** - Capturar fotos diretamente pelo app
- 📍 **Localização** - Rastreamento GPS para técnicos e agendamentos
- 💾 **Armazenamento** - Cache local para funcionamento offline

## 🚀 Comandos Principais

### Build e Sincronização

```bash
# 1. Build do projeto web
npm run build

# 2. Sincronizar com plataformas nativas (após cada alteração no código)
npx cap sync

# 3. Sincronizar apenas Android
npx cap sync android

# 4. Sincronizar apenas iOS
npx cap sync ios
```

### Abrir Projetos Nativos

```bash
# Abrir no Android Studio
npx cap open android

# Abrir no Xcode (macOS only)
npx cap open ios
```

### Run em Dispositivos

```bash
# Executar no Android (conectado via USB ou emulador)
npx cap run android

# Executar no iOS (macOS only, conectado via USB ou simulador)
npx cap run ios
```

## 🛠️ Setup Inicial

### Pré-requisitos

#### Para Android:
- **Android Studio** instalado
- **Android SDK** configurado
- **Java JDK 11+** instalado

#### Para iOS (macOS only):
- **Xcode** instalado
- **CocoaPods** instalado (`sudo gem install cocoapods`)
- **Xcode Command Line Tools** instalados

### Primeiro Build

1. **Clone o repositório e instale dependências**
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente**
   - Copie `.env.example` para `.env`
   - Configure `DATABASE_URL`, `CLOUDINARY_URL`, etc.

3. **Build da aplicação web**
   ```bash
   npm run build
   ```

4. **Adicione as plataformas** (já foi feito, mas caso precise refazer):
   ```bash
   npx cap add android
   npx cap add ios
   ```

5. **Sincronize o projeto**
   ```bash
   npx cap sync
   ```

## 📦 Estrutura de Arquivos

```
/
├── capacitor.config.ts          # Configuração principal do Capacitor
├── android/                     # Projeto Android nativo
│   └── app/src/main/
│       └── AndroidManifest.xml  # Permissões Android
├── ios/                         # Projeto iOS nativo
│   └── App/App/
│       └── Info.plist          # Permissões iOS
├── client/src/
│   ├── plugins/
│   │   └── capacitor.ts        # Helpers dos plugins
│   └── hooks/
│       ├── use-platform.ts     # Hook de detecção de plataforma
│       ├── use-camera.ts       # Hook de câmera
│       └── use-geolocation.ts  # Hook de localização
└── dist/public/                # Build web (gerado por `npm run build`)
```

## 🔧 Configuração de Permissões

### Android (`android/app/src/main/AndroidManifest.xml`)

As seguintes permissões já estão configuradas:

- ✅ `CAMERA` - Acesso à câmera
- ✅ `READ_MEDIA_IMAGES` - Leitura de imagens (Android 13+)
- ✅ `READ_EXTERNAL_STORAGE` - Leitura de arquivos (Android 12-)
- ✅ `WRITE_EXTERNAL_STORAGE` - Escrita de arquivos (Android 12-)
- ✅ `ACCESS_COARSE_LOCATION` - Localização aproximada
- ✅ `ACCESS_FINE_LOCATION` - Localização precisa

### iOS (`ios/App/App/Info.plist`)

As seguintes descrições de uso já estão configuradas:

- ✅ `NSCameraUsageDescription` - Por que precisamos da câmera
- ✅ `NSPhotoLibraryUsageDescription` - Por que precisamos da galeria
- ✅ `NSPhotoLibraryAddUsageDescription` - Por que salvamos fotos
- ✅ `NSLocationWhenInUseUsageDescription` - Por que precisamos da localização em uso
- ✅ `NSLocationAlwaysAndWhenInUseUsageDescription` - Por que precisamos localização sempre
- ✅ `NSLocationAlwaysUsageDescription` - Por que precisamos localização em background

## 📱 Plugins Instalados

### 1. Camera (@capacitor/camera)

```typescript
import { useCamera } from '@/hooks/use-camera';

const { capturePhoto } = useCamera();

// Capturar foto da câmera
const photo = await capturePhoto('camera');

// Selecionar da galeria
const photo = await capturePhoto('gallery');
```

### 2. Geolocation (@capacitor/geolocation)

```typescript
import { useGeolocation } from '@/hooks/use-geolocation';

const { position, error, isLoading } = useGeolocation();

// position.latitude
// position.longitude
// position.accuracy
```

### 3. Filesystem (@capacitor/filesystem)

```typescript
import { writeFile, readFile, deleteFile } from '@/plugins/capacitor';

// Escrever arquivo
await writeFile('data.json', JSON.stringify(data));

// Ler arquivo
const content = await readFile('data.json');

// Deletar arquivo
await deleteFile('data.json');
```

## 🔄 Workflow de Desenvolvimento

### Desenvolvimento Web (navegador)

```bash
npm run dev
```

O app funciona normalmente no navegador com fallbacks para:
- Input file padrão ao invés de câmera nativa
- Geolocation API do navegador
- localStorage ao invés de filesystem nativo

### Desenvolvimento Mobile

1. **Faça mudanças no código**

2. **Build e sincronize**
   ```bash
   npm run build && npx cap sync
   ```

3. **Abra no IDE nativo**
   ```bash
   npx cap open android
   # ou
   npx cap open ios
   ```

4. **Execute no dispositivo/emulador** direto pelo Android Studio ou Xcode

### Live Reload (opcional)

Para desenvolvimento mais rápido com live reload:

1. **Configure o servidor local no capacitor.config.ts**:
   ```typescript
   server: {
     url: 'http://192.168.1.100:5000', // Seu IP local
     cleartext: true
   }
   ```

2. **Inicie o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```

3. **Sincronize e execute**:
   ```bash
   npx cap sync && npx cap run android
   ```

⚠️ **Importante**: Remova a configuração `server.url` antes de fazer o build de produção!

## 📦 Build de Produção

### Android APK/AAB

1. **Build do projeto web**:
   ```bash
   npm run build
   npx cap sync android
   ```

2. **Abra no Android Studio**:
   ```bash
   npx cap open android
   ```

3. **No Android Studio**:
   - Build > Generate Signed Bundle / APK
   - Selecione APK ou AAB
   - Configure signing key
   - Build release

### iOS IPA

1. **Build do projeto web**:
   ```bash
   npm run build
   npx cap sync ios
   ```

2. **Abra no Xcode**:
   ```bash
   npx cap open ios
   ```

3. **No Xcode**:
   - Selecione Generic iOS Device ou seu dispositivo
   - Product > Archive
   - Distribute App
   - Configure provisioning profile
   - Export IPA

## 🐛 Troubleshooting

### Erro: "Unable to find capacitor.config.json"

```bash
# Certifique-se de que o arquivo capacitor.config.ts existe na raiz do projeto
ls -la capacitor.config.ts
```

### Erro: "Web assets not found"

```bash
# Certifique-se de fazer o build antes de sincronizar
npm run build
npx cap sync
```

### Erro de permissão Android

- Verifique se todas as permissões estão no `AndroidManifest.xml`
- Desinstale e reinstale o app
- Limpe o cache: Build > Clean Project no Android Studio

### Erro de permissão iOS

- Verifique se todas as descrições estão no `Info.plist`
- Resete permissões: Settings > General > Reset > Reset Location & Privacy
- Reconstrua o app

### Câmera não funciona

- **Android**: Verifique permissões no AndroidManifest.xml
- **iOS**: Verifique NSCameraUsageDescription no Info.plist
- **Web**: Use HTTPS (câmera não funciona em HTTP)

### Localização não funciona

- **Android**: Certifique-se de ter ACCESS_FINE_LOCATION
- **iOS**: Certifique-se de ter NSLocationWhenInUseUsageDescription
- Habilite localização nas configurações do dispositivo

## 🔐 Autenticação em App Nativo

O sistema usa **token-based authentication** (Bearer tokens) que funciona perfeitamente tanto no web quanto no app nativo:

- **Web**: Token armazenado em localStorage
- **Mobile**: Token armazenado em localStorage do Capacitor
- **Backend**: Validação via header `Authorization: Bearer {token}`

Não é necessária configuração adicional de cookies ou CORS!

## 🌐 Configuração de API URL

O app detecta automaticamente a plataforma e usa a URL correta:

- **Web**: URLs relativas (`/api/...`) - funciona normalmente
- **Native**: URLs absolutas configuradas via variável de ambiente

### Variáveis de Ambiente (.env)

```bash
# URL da API para builds nativos
# Desenvolvimento (opcional, padrão: http://localhost:5000)
VITE_API_URL=http://192.168.1.100:5000

# Produção
VITE_API_URL=https://eurodentexperts.com
```

**Importante**: 
- Para desenvolvimento local com dispositivo físico, use o IP local da sua máquina
- Para produção, use a URL pública do servidor
- A variável é lida automaticamente por `client/src/lib/api-config.ts`

## 📝 Notas Importantes

1. **Sempre faça build antes de sync**: `npm run build && npx cap sync`
2. **Teste permissões em dispositivos reais**: Emuladores podem ter limitações
3. **Use HTTPS em produção**: Alguns recursos exigem conexão segura
4. **Configure variáveis de ambiente**: Nunca commite secrets no repositório
5. **Mantenha plugins atualizados**: `npm update @capacitor/*`

## 🆘 Suporte

- **Documentação oficial**: https://capacitorjs.com/docs
- **Capacitor Camera**: https://capacitorjs.com/docs/apis/camera
- **Capacitor Geolocation**: https://capacitorjs.com/docs/apis/geolocation
- **Capacitor Filesystem**: https://capacitorjs.com/docs/apis/filesystem

## 📄 Licença

Este projeto está sob a licença MIT. Consulte o arquivo LICENSE para mais detalhes.
