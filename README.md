# GSA - Gestão de Serviços Automotivos

Sistema completo de gestão automotiva para web, desenvolvido para Euro Dent Experts.

## 🚀 Funcionalidades

- **Gestão de Clientes**: Cadastro e gerenciamento de clientes
- **Ordens de Serviço**: Criação e acompanhamento de serviços automotivos
- **Orçamentos**: Sistema de orçamentação integrado com upload de imagens
- **Gestão Financeira**: Controle de receitas, despesas e pagamentos
- **Relatórios e Analytics**: Dashboard com análises e exportação de dados
- **Multi-idioma**: Suporte para Português, Alemão e Espanhol
- **Autenticação**: Sistema de login com controle de acesso por função

## 🛠️ Tecnologias

- **Frontend**: React + TypeScript + Vite
- **Backend**: Express.js + Node.js
- **Database**: Turso (LibSQL/SQLite)
- **ORM**: Drizzle
- **UI**: Tailwind CSS + shadcn/ui
- **Cloud Storage**: Cloudinary
- **Internacionalização**: i18next

## 🔧 Instalação

1. Clone o repositório
2. Instale as dependências: `npm install`
3. Configure as variáveis de ambiente (ver .env.example)
4. Execute: `npm run dev`

## 📝 Variáveis de Ambiente

```env
DATABASE_URL=your_turso_database_url
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

## 🏗️ Estrutura do Projeto

```
├── client/          # Frontend React
├── server/          # Backend Express
├── shared/          # Schemas compartilhados (Drizzle + Zod)
└── migrations/      # Migrações do banco de dados
```

## 📄 Licença

Este projeto foi desenvolvido para gestão de serviços automotivos.