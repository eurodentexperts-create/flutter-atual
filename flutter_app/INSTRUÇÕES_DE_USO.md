# 📱 Instruções de Uso - GSA Flutter App

## 🚀 Como Configurar e Executar

### Passo 1: Configurar a URL do Backend

Antes de executar o app, você precisa configurar a URL do seu backend Express.js.

Abra o arquivo `lib/services/api_service.dart` e altere a linha:

```dart
static const String baseUrl = 'https://YOUR_REPLIT_URL';
```

Para a URL real do seu servidor Replit. Por exemplo:
```dart
static const String baseUrl = 'https://seu-projeto.replit.app';
```

### Passo 2: Instalar Dependências

No diretório `flutter_app`, execute:

```bash
flutter pub get
```

### Passo 3: Executar o App

#### Para Android:
```bash
flutter run
```

#### Para iOS:
```bash
flutter run -d ios
```

#### Para listar dispositivos disponíveis:
```bash
flutter devices
```

## 📦 Como Gerar APK para Android

### APK de Debug:
```bash
flutter build apk --debug
```

O arquivo será gerado em: `build/app/outputs/flutter-apk/app-debug.apk`

### APK de Release:
```bash
flutter build apk --release
```

O arquivo será gerado em: `build/app/outputs/flutter-apk/app-release.apk`

### App Bundle (para Google Play Store):
```bash
flutter build appbundle --release
```

## 🔑 Credenciais de Teste

Use as mesmas credenciais do sistema web para fazer login.

## 📱 Funcionalidades Disponíveis

✅ **Login e Autenticação**
- Login com JWT
- Refresh automático de tokens
- Logout seguro

✅ **Dashboard**
- Visão geral de estatísticas
- Contadores de clientes, OS, orçamentos e faturas
- Resumo financeiro

✅ **Clientes**
- Listar todos os clientes
- Criar novo cliente
- Editar cliente existente
- Excluir cliente

✅ **Ordens de Serviço**
- Listar ordens de serviço
- Filtrar por status
- Visualizar detalhes

✅ **Orçamentos**
- Listar orçamentos
- Filtrar por status
- Visualizar valores

✅ **Faturas**
- Listar faturas
- Filtrar por status
- Visualizar detalhes
- Download de PDF (a implementar)

✅ **Financeiro**
- Resumo de receitas e despesas
- Saldo total
- Filtrar por tipo

## 🛠️ Estrutura do Código

```
lib/
├── models/              # Modelos de dados (User, Client, ServiceOrder, etc.)
├── providers/           # Gerenciamento de estado com Provider
├── screens/             # Telas do aplicativo
├── services/            # API service e autenticação
├── utils/               # Utilitários e localização
└── main.dart            # Ponto de entrada
```

## 🐛 Troubleshooting

### Erro de conexão com API:
1. Verifique se a URL do backend está correta
2. Certifique-se de que o backend está rodando
3. Verifique sua conexão com a internet

### Erro ao compilar Android:
```bash
cd android
./gradlew clean
cd ..
flutter clean
flutter pub get
flutter run
```

### Erro "flutter not found":
Certifique-se de que o Flutter SDK está instalado e no PATH:
```bash
flutter doctor
```

## 📚 Próximos Passos para Desenvolvimento

1. **Implementar criação/edição de Ordens de Serviço**
2. **Adicionar upload de imagens para Orçamentos**
3. **Implementar geração e download de PDFs**
4. **Adicionar tela de configurações**
5. **Implementar agendamentos**
6. **Adicionar notificações push**
7. **Implementar modo offline com sincronização**

## 💡 Dicas

- Use `flutter run --release` para melhor performance em dispositivos físicos
- Use hot reload (pressione `r` no terminal) para ver mudanças instantaneamente
- Use `flutter analyze` para verificar problemas no código
- Use `flutter test` para rodar testes

## 📞 Suporte

Para problemas ou dúvidas, consulte a documentação do Flutter:
- https://flutter.dev/docs
- https://pub.dev (para pacotes)
