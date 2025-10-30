# 📊 Monitoring e Error Tracking com Sentry

Este documento descreve a implementação completa do Sentry para monitoramento de erros e performance no GSA Automotive.

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Configuração](#configuração)
3. [Backend (Node.js/Express)](#backend-nodejsexpress)
4. [Frontend (React/Vite)](#frontend-reactvite)
5. [Mobile (Flutter)](#mobile-flutter)
6. [Ambientes](#ambientes)
7. [Dados Sensíveis](#dados-sensíveis)
8. [Recursos Disponíveis](#recursos-disponíveis)
9. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

O Sentry foi implementado em todas as camadas da aplicação GSA Automotive:

- ✅ **Backend**: Node.js/Express com @sentry/node
- ✅ **Frontend**: React/Vite com @sentry/react
- ✅ **Mobile**: Flutter com sentry_flutter

### Características Principais

- 🔒 **Apenas Production**: Sentry só é ativado em ambiente de produção
- 🛡️ **Sanitização Automática**: Dados sensíveis são removidos antes do envio
- 📈 **Performance Monitoring**: Rastreamento de transações e performance
- 🎥 **Session Replay**: Gravação de sessões (frontend e mobile)
- 📸 **Screenshots**: Capturas de tela em erros (mobile)

---

## ⚙️ Configuração

### 1. Criar Conta no Sentry

1. Acesse [sentry.io](https://sentry.io)
2. Crie uma conta ou faça login
3. Crie um novo projeto para cada plataforma:
   - **Backend**: Node.js
   - **Frontend**: React
   - **Mobile**: Flutter

### 2. Obter DSN Keys

Para cada projeto criado, você receberá um **DSN (Data Source Name)**. Exemplo:
```
https://abc123@o123456.ingest.sentry.io/7890123
```

### 3. Configurar Variáveis de Ambiente

#### Backend (.env)
```bash
# Sentry DSN para o backend Node.js
SENTRY_DSN=https://your-backend-dsn@sentry.io/project-id

# Opcional: rastrear versão/release
SENTRY_RELEASE=gsa-automotive@1.0.0
```

#### Frontend (.env)
```bash
# Sentry DSN para o frontend React (VITE_ é obrigatório!)
VITE_SENTRY_DSN=https://your-frontend-dsn@sentry.io/project-id

# Opcional: rastrear versão/release
VITE_SENTRY_RELEASE=gsa-automotive@1.0.0
```

#### Mobile (flutter_app/.env)
```bash
# Sentry DSN para o app Flutter
SENTRY_DSN_FLUTTER=https://your-flutter-dsn@sentry.io/project-id

# Opcional: rastrear versão/release
SENTRY_RELEASE=gsa-automotive@1.0.0
```

### 4. Verificar NODE_ENV

**IMPORTANTE**: Sentry só é ativado quando `NODE_ENV=production`

```bash
# Para desenvolvimento (Sentry desabilitado)
NODE_ENV=development

# Para produção (Sentry habilitado)
NODE_ENV=production
```

---

## 🖥️ Backend (Node.js/Express)

### Arquivos Modificados

1. **server/config/sentry.ts** (NOVO)
   - Configuração centralizada do Sentry
   - Sanitização de dados sensíveis
   - Performance monitoring

2. **server/index.ts**
   - Inicialização do Sentry ANTES das rotas
   - Request handler
   - Tracing handler
   - Error handler

### Recursos Habilitados

- ✅ **Error Tracking**: Captura automática de erros
- ✅ **Performance Monitoring**: Rastreamento de requests HTTP
- ✅ **Profiling**: Análise de performance do código
- ✅ **Sanitização**: Headers e query params sensíveis removidos

### Dados Sanitizados

Os seguintes dados são **removidos automaticamente**:
- `authorization` header
- `cookie` header
- `x-csrf-token` header
- Query params com `password` ou `token`

### Exemplo de Uso Manual

```typescript
import { Sentry } from './config/sentry';

// Capturar erro manualmente
try {
  // ... código
} catch (error) {
  Sentry.captureException(error);
  throw error;
}

// Adicionar contexto
Sentry.setContext('user', {
  id: user.id,
  email: user.email // Não incluir dados sensíveis!
});

// Adicionar tags
Sentry.setTag('feature', 'invoices');
```

---

## 🌐 Frontend (React/Vite)

### Arquivos Modificados

1. **client/src/main.tsx**
   - Inicialização do Sentry antes do React
   - Browser tracing
   - Session replay
   - Sanitização de breadcrumbs

### Recursos Habilitados

- ✅ **Error Tracking**: Captura de erros React
- ✅ **Browser Tracing**: Rastreamento de navegação
- ✅ **Session Replay**: Gravação de sessões de usuários
  - 10% de sessões normais
  - 100% de sessões com erros
- ✅ **Sanitização**: Dados sensíveis removidos de breadcrumbs

### Dados Sanitizados

Os seguintes campos são **removidos automaticamente** dos breadcrumbs:
- `password`
- `token`
- `authorization`

### Exemplo de Uso Manual

```typescript
import * as Sentry from '@sentry/react';

// Capturar erro manualmente
try {
  // ... código
} catch (error) {
  Sentry.captureException(error);
}

// Adicionar breadcrumb
Sentry.addBreadcrumb({
  category: 'user-action',
  message: 'User clicked submit',
  level: 'info',
});

// Criar transação para performance tracking
const transaction = Sentry.startTransaction({
  name: 'Budget Creation',
  op: 'user-interaction',
});

// ... código a medir

transaction.finish();
```

---

## 📱 Mobile (Flutter)

### Arquivos Modificados

1. **flutter_app/pubspec.yaml**
   - Adicionado `sentry_flutter: ^8.0.0`

2. **flutter_app/lib/main.dart**
   - Wrapping com `SentryFlutter.init`
   - Screenshot capture em erros
   - Auto session tracking
   - Sanitização de device info

### Recursos Habilitados

- ✅ **Error Tracking**: Captura de erros Flutter
- ✅ **Performance Monitoring**: Rastreamento de transações
- ✅ **Auto Session Tracking**: Rastreamento automático de sessões
- ✅ **Screenshots**: Capturas de tela em erros (qualidade baixa)
- ✅ **Sanitização**: Nome e modelo do dispositivo ocultados

### Dados Sanitizados

Os seguintes dados são **ocultados automaticamente**:
- Nome do dispositivo → `[redacted]`
- Modelo do dispositivo → `[redacted]`

### Exemplo de Uso Manual

```dart
import 'package:sentry_flutter/sentry_flutter.dart';

// Capturar erro manualmente
try {
  // ... código
} catch (error, stackTrace) {
  await Sentry.captureException(
    error,
    stackTrace: stackTrace,
  );
}

// Adicionar contexto
Sentry.configureScope((scope) {
  scope.setUser(SentryUser(
    id: user.id,
    email: user.email,
  ));
  scope.setTag('screen', 'dashboard');
});

// Criar transação para performance tracking
final transaction = Sentry.startTransaction(
  'Budget Creation',
  'user-interaction',
);

try {
  // ... código a medir
} finally {
  await transaction.finish();
}
```

---

## 🌍 Ambientes

### Development (Sentry DESABILITADO)

```bash
NODE_ENV=development
```

**Comportamento**:
- ❌ Sentry não é inicializado
- ✅ Logs no console apenas
- ✅ Desenvolvimento mais rápido

### Production (Sentry HABILITADO)

```bash
NODE_ENV=production
```

**Comportamento**:
- ✅ Sentry totalmente ativo
- ✅ Erros enviados para Sentry
- ✅ Performance monitoring ativo
- ✅ Session replay ativo (frontend/mobile)

### Verificar Status

**Backend/Frontend**: Verifique os logs de inicialização:
```
[Sentry] Initialized successfully for environment: production
```
ou
```
[Sentry] Skipping initialization (environment: development, DSN provided: true)
```

**Flutter**: Verifique os logs do app:
```
[Sentry] Initialized for production
```
ou
```
[Sentry] Skipping initialization (production: false, DSN provided: true)
```

---

## 🔒 Dados Sensíveis

### O que é Sanitizado?

Para garantir a segurança e privacidade, os seguintes dados são **automaticamente removidos**:

#### Backend
- Headers: `authorization`, `cookie`, `x-csrf-token`
- Query params contendo: `password`, `token`

#### Frontend
- Breadcrumbs: `password`, `token`, `authorization`

#### Mobile
- Device info: `name`, `model`

### Boas Práticas

❌ **NÃO enviar**:
- Senhas
- Tokens de autenticação
- Chaves de API
- Dados de cartão de crédito
- CPF/CNPJ completos
- Informações médicas/sensíveis

✅ **PODE enviar**:
- User ID (não email)
- Stack traces
- URLs (sem query params sensíveis)
- Mensagens de erro genéricas
- Métricas de performance

---

## 📈 Recursos Disponíveis

### 1. Error Tracking
- Erros capturados automaticamente
- Stack traces completos
- Contexto do erro (user, tags, etc)

### 2. Performance Monitoring
- **Backend**: Tempo de requests HTTP
- **Frontend**: Tempo de navegação entre páginas
- **Mobile**: Tempo de transações e operações

### 3. Session Replay
- **Frontend**: 10% de sessões normais, 100% com erros
- **Mobile**: Screenshots em erros

### 4. Releases & Deployments
Use `SENTRY_RELEASE` para rastrear versões:
```bash
SENTRY_RELEASE=gsa-automotive@1.0.1
```

### 5. Alertas
Configure alertas no Sentry.io para:
- Novos erros
- Aumento repentino de erros
- Performance degradada
- Quota usage

---

## 🛠️ Troubleshooting

### Sentry não está capturando erros

**Verifique**:
1. ✅ `NODE_ENV=production`
2. ✅ DSN configurado corretamente no `.env`
3. ✅ `.env` não está no `.gitignore` (usar `.env.example` como template)
4. ✅ Aplicação reiniciada após alterar `.env`

### Erro: "DSN not provided"

**Solução**: Configure a variável de ambiente correspondente:
- Backend: `SENTRY_DSN`
- Frontend: `VITE_SENTRY_DSN`
- Mobile: `SENTRY_DSN_FLUTTER`

### Muitos eventos sendo enviados

**Solução**: Ajuste as sample rates:

**Backend** (`server/config/sentry.ts`):
```typescript
tracesSampleRate: 0.5, // 50% das transações
```

**Frontend** (`client/src/main.tsx`):
```typescript
tracesSampleRate: 0.5, // 50% das transações
replaysSessionSampleRate: 0.05, // 5% de sessões
```

### Dados sensíveis sendo enviados

**Solução**: Atualize os hooks `beforeSend` em cada plataforma para sanitizar os dados específicos.

### Flutter: Package não encontrado

**Solução**: Execute o comando:
```bash
cd flutter_app
flutter pub get
```

---

## 📚 Recursos Adicionais

- [Documentação Oficial Sentry](https://docs.sentry.io/)
- [Sentry Node.js](https://docs.sentry.io/platforms/node/)
- [Sentry React](https://docs.sentry.io/platforms/javascript/guides/react/)
- [Sentry Flutter](https://docs.sentry.io/platforms/flutter/)

---

## ✅ Checklist de Implementação

- [x] Packages instalados (@sentry/node, @sentry/react, sentry_flutter)
- [x] Backend configurado (server/config/sentry.ts, server/index.ts)
- [x] Frontend configurado (client/src/main.tsx)
- [x] Flutter configurado (pubspec.yaml, lib/main.dart)
- [x] .env.example atualizado
- [x] Documentação criada (docs/MONITORING.md)
- [x] Sanitização de dados sensíveis implementada
- [x] Apenas production habilitado
- [ ] DSN keys configuradas no Sentry.io
- [ ] Variáveis de ambiente configuradas (.env)
- [ ] Testado em produção

---

**Última atualização**: Outubro 2025  
**Versão**: 1.0.0  
**Autor**: Equipe GSA Automotive
