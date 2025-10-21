#!/bin/bash

# 📱 Script para commitar tudo e gerar APK no GitHub Actions
# Uso: ./commit-e-gerar-apk.sh

set -e

echo "🎨 Commitando todas as mudanças (ícones, PDF, permissões)..."
echo ""

# 1. Adicionar .gitignore atualizado
git add .gitignore

# 2. Forçar adição dos ícones do Android (mesmo que estejam no .gitignore antigo)
echo "📸 Adicionando ícones do Android..."
git add -f android/app/src/main/res/mipmap-*/ic_launcher*.png

# 3. Adicionar correções de código
echo "💻 Adicionando código atualizado..."
git add client/src/modules/relatorios/pages/detailed-reports.tsx
git add client/src/App.tsx
git add server/auth.ts
git add server/services/user/user.service.ts

# 4. Adicionar scripts
git add *.sh

# 5. Commit
echo "📝 Criando commit..."
git commit -m "feat: atualizar ícone app, corrigir PDF relatórios e adicionar permissões runtime

- Adicionar logo Euro Dent Experts como ícone do app
- Corrigir exportação PDF de relatórios detalhados no mobile nativo
- Implementar solicitação automática de permissões (câmera, localização, arquivos)
- Migrar bcrypt para bcryptjs (sem dependências nativas)
- Atualizar .gitignore para permitir versionamento de recursos Android" || echo "Nada para commitar"

# 6. Push para GitHub
echo "📤 Enviando para GitHub..."
git push origin main || git push origin master

echo ""
echo "✅ Mudanças enviadas com sucesso!"
echo ""
echo "⚡ GitHub Actions está gerando o APK com:"
echo "   ✅ Novo ícone Euro Dent Experts"
echo "   ✅ PDF de relatórios detalhados funcionando no mobile"
echo "   ✅ Permissões solicitadas automaticamente"
echo "   ✅ bcryptjs (sem dependências nativas)"
echo ""
echo "⏱️  Aguarde 5-10 minutos"
echo ""
echo "📊 Acompanhe em: https://github.com/rgatiramossas/GSA-app/actions"
echo ""
echo "📥 Quando pronto, baixe o APK em:"
echo "   Actions → Último workflow → Artifacts → android-apk"
