# Euro Dent Experts - Flutter Mobile App

Aplicativo móvel Flutter para o sistema Euro Dent Experts - Gestão de Serviços Automotivos.

## 🚀 Funcionalidades

- **Dashboard**: Visão geral com estatísticas e gráficos
- **Gestão de Clientes**: Cadastro e gerenciamento de clientes
- **Ordens de Serviço**: Criação e acompanhamento de serviços automotivos
- **Orçamentos**: Sistema de orçamentação com upload de imagens
- **Faturação**: Gestão de faturas (FT, FR, NC, ND)
- **Gestão Financeira**: Controle de receitas e despesas
- **Multi-idioma**: Suporte para Português, Alemão e Espanhol
- **Autenticação JWT**: Sistema seguro de login com refresh tokens

## 🛠️ Tecnologias

- **Flutter**: Framework para desenvolvimento mobile
- **Provider**: Gerenciamento de estado
- **HTTP/Dio**: Comunicação com API REST
- **Secure Storage**: Armazenamento seguro de tokens
- **FL Chart**: Gráficos e analytics
- **PDF**: Geração e visualização de PDFs

## 📱 Configuração

### Pré-requisitos

- Flutter SDK (>=3.0.0)
- Android Studio / Xcode
- Backend Euro Dent Experts rodando

### Instalação

1. Clone o repositório e navegue até a pasta do app Flutter:
```bash
cd flutter_app
```

2. Instale as dependências:
```bash
flutter pub get
```

3. Configure a URL do backend em `lib/services/api_service.dart`:
```dart
static const String baseUrl = 'https://YOUR_REPLIT_URL';
```

4. Execute o app:
```bash
flutter run
```

## 🏗️ Estrutura do Projeto

```
lib/
├── models/          # Modelos de dados
├── providers/       # Gerenciamento de estado (Provider)
├── screens/         # Telas do aplicativo
├── services/        # Serviços (API, autenticação)
├── utils/           # Utilitários e helpers
├── widgets/         # Widgets reutilizáveis
└── main.dart        # Ponto de entrada
```

## 🔐 Autenticação

O app utiliza JWT com:
- Access tokens (15 minutos de expiração)
- Refresh tokens (30 dias de expiração)
- Armazenamento seguro com Flutter Secure Storage
- Refresh automático de tokens

## 📄 Licença

Este projeto é desenvolvido para Euro Dent Experts.
