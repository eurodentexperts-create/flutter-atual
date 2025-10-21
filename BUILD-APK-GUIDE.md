# 📱 Guia de Geração de APK - Euro Dent Experts

Este guia explica como gerar o arquivo APK do aplicativo Android.

## 📋 Pré-requisitos

Antes de começar, certifique-se de ter:

- ✅ Bun instalado (já configurado no Replit)
- ✅ Java JDK instalado (já configurado no Replit)
- ✅ Android SDK configurado (via Capacitor)
- ✅ Todos os arquivos do projeto atualizados

## 🚀 Opção 1: APK de Debug (Para Testes)

Use este método para gerar um APK **não-assinado** apenas para testes em dispositivos próprios.

### Como usar:

```bash
./build-apk.sh
```

### O que o script faz:

1. ✨ Limpa builds anteriores
2. 📦 Instala dependências (se necessário)
3. 🔨 Constrói a aplicação web (frontend + backend)
4. 🔄 Sincroniza código com Capacitor
5. 📱 Gera o APK de debug
6. 📋 Copia o APK para `euro-dent-experts.apk`

### Resultado:

- **Arquivo gerado:** `euro-dent-experts.apk`
- **Localização completa:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **Tamanho aproximado:** 30-50 MB
- **Uso:** Apenas para testes internos

### ⚠️ Limitações do APK de Debug:

- ❌ Não pode ser publicado na Google Play Store
- ❌ Mostra aviso de "app não verificado" ao instalar
- ❌ Não é otimizado (maior tamanho)
- ✅ Perfeito para testes durante desenvolvimento

---

## 🏆 Opção 2: APK de Release (Para Publicação)

Use este método para gerar um APK **assinado** pronto para publicação na Google Play Store ou distribuição oficial.

### Como usar:

```bash
./build-apk-release.sh
```

### ⚠️ Primeira execução:

Na primeira vez, o script irá **criar automaticamente uma keystore** (chave de assinatura). Você precisará fornecer:

1. **Senha da keystore** (mínimo 6 caracteres) - GUARDE BEM!
2. **Alias da chave** (sugestão: `euro-dent-key`)
3. **Senha da chave** (pode ser a mesma da keystore)
4. **Informações da organização:**
   - Nome completo
   - Nome da organização: `Euro Dent Experts`
   - Cidade: (sua cidade)
   - Estado: (seu estado)
   - Código do país: `BR` (para Brasil)

### 🔒 IMPORTANTE - Keystore:

A keystore é a **chave de assinatura** do seu app. Sem ela, você **NÃO PODERÁ atualizar** o app na Play Store!

**Faça backup imediato de:**
- ✅ Arquivo: `android/app/euro-dent-release-key.jks`
- ✅ Senhas da keystore e da chave (use um gerenciador de senhas)
- ✅ Alias usado (`euro-dent-key`)

**Guarde em:**
- 💾 Cofre digital (1Password, LastPass, Bitwarden, etc.)
- 💾 Backup em nuvem criptografado
- 💾 Pen drive em local seguro

### O que o script faz:

1. ✨ Verifica/cria a keystore de assinatura
2. 📦 Instala dependências
3. 🔨 Constrói a aplicação em modo produção (otimizado)
4. 🔄 Sincroniza com Capacitor
5. 🔐 Gera APK assinado e otimizado
6. 📋 Copia para `euro-dent-experts-release-YYYYMMDD.apk`

### Resultado:

- **Arquivo gerado:** `euro-dent-experts-release-YYYYMMDD.apk`
- **Localização completa:** `android/app/build/outputs/apk/release/app-release.apk`
- **Tamanho aproximado:** 25-40 MB (otimizado)
- **Uso:** Publicação oficial e distribuição

---

## 📲 Como Instalar o APK no Android

### Método 1: Via USB

1. Conecte o dispositivo Android ao computador via USB
2. Ative **"Depuração USB"** no dispositivo:
   - Vá em `Configurações` > `Sobre o telefone`
   - Toque 7 vezes em `Número da versão`
   - Volte e entre em `Opções do desenvolvedor`
   - Ative `Depuração USB`
3. Copie o arquivo APK para o dispositivo
4. No dispositivo, abra o gerenciador de arquivos
5. Localize o APK e toque para instalar

### Método 2: Via Download Direto

1. Faça upload do APK para Google Drive, Dropbox ou servidor web
2. No dispositivo Android, baixe o APK
3. Quando solicitar, ative **"Instalar apps desconhecidos"** para o navegador
4. Toque no arquivo baixado para instalar

### Método 3: Via ADB (Avançado)

```bash
# Instalar via ADB (Android Debug Bridge)
adb install -r euro-dent-experts.apk
```

---

## 🏪 Como Publicar na Google Play Store

### Pré-requisitos:

1. ✅ APK de **release** gerado (com `build-apk-release.sh`)
2. ✅ Conta de desenvolvedor na Google Play ($25 taxa única)
3. ✅ Imagens e descrições do app preparadas

### Passo a passo:

1. **Acesse o Google Play Console:**
   - URL: https://play.google.com/console
   - Faça login com sua conta Google

2. **Crie um novo aplicativo:**
   - Clique em "Criar app"
   - Nome: `Euro Dent Experts`
   - Idioma padrão: Português (Brasil)
   - Tipo: App (não é jogo)

3. **Configure a listagem da loja:**
   - Descrição curta (80 caracteres)
   - Descrição completa (4000 caracteres)
   - Ícone do app (512x512 px)
   - Screenshots (mínimo 2, até 8)
   - Imagem de destaque (1024x500 px)

4. **Configure a classificação de conteúdo:**
   - Responda o questionário
   - App empresarial (geralmente classificação Livre)

5. **Faça upload do APK:**
   - Vá em "Produção" > "Criar nova versão"
   - Arraste o arquivo `euro-dent-experts-release-YYYYMMDD.apk`
   - Preencha as "Notas da versão" (o que há de novo)
   - Código da versão é incrementado automaticamente

6. **Revise e publique:**
   - Confira todas as informações
   - Clique em "Revisar versão"
   - Clique em "Iniciar lançamento para produção"

### ⏱️ Tempo de análise:

- Google geralmente leva **24-48 horas** para aprovar
- Você receberá email quando estiver publicado
- Atualizações futuras são mais rápidas (poucas horas)

---

## 🔄 Atualizando o App

Quando fizer alterações no código e quiser atualizar o app:

### Para testes:

```bash
./build-apk.sh
```

### Para publicação:

```bash
./build-apk-release.sh
```

**IMPORTANTE:** Use a **mesma keystore** em todas as atualizações! Caso contrário, o Google Play não aceitará a atualização.

---

## 🐛 Solução de Problemas

### Erro: "gradlew: command not found"

**Solução:**
```bash
cd android
chmod +x gradlew
cd ..
./build-apk.sh
```

### Erro: "Keystore password is incorrect"

**Solução:** Você digitou a senha errada. Use a senha que você definiu ao criar a keystore.

### Erro: "Build failed" ou "Compilation error"

**Solução:**
1. Verifique se todas as dependências estão instaladas: `bun install`
2. Limpe o cache: `rm -rf dist/ android/app/build/`
3. Tente novamente

### APK muito grande (>100 MB)

**Solução:**
1. Verifique se está usando o build de **release** (otimizado)
2. Remova assets não utilizados da pasta `public/`
3. Use ferramentas de compressão de imagens

### App não instala no dispositivo

**Solução:**
1. Ative "Fontes desconhecidas" nas configurações de segurança
2. Certifique-se que o dispositivo tem espaço livre (mínimo 100 MB)
3. Desinstale versões antigas do app antes de instalar nova

---

## 📊 Estrutura de Arquivos Gerados

```
📁 Projeto
├── 📄 build-apk.sh                          # Script de build debug
├── 📄 build-apk-release.sh                  # Script de build release
├── 📄 euro-dent-experts.apk                 # APK de debug
├── 📄 euro-dent-experts-release-YYYYMMDD.apk # APK de release
└── 📁 android/
    ├── 📁 app/
    │   ├── 📄 euro-dent-release-key.jks     # 🔒 KEYSTORE (BACKUP!)
    │   └── 📁 build/
    │       └── 📁 outputs/
    │           └── 📁 apk/
    │               ├── 📁 debug/
    │               │   └── app-debug.apk
    │               └── 📁 release/
    │                   └── app-release.apk
    └── ...
```

---

## 📞 Suporte

Em caso de dúvidas ou problemas:

1. Verifique os logs de erro no terminal
2. Consulte a documentação do Capacitor: https://capacitorjs.com
3. Revise este guia completo

---

**Última atualização:** 17 de Outubro de 2025  
**Versão do guia:** 1.0  
**Sistema:** GSA - Gestão de Serviços Automotivos
