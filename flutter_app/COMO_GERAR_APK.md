# 📱 Como Gerar o APK com GitHub Actions

O projeto está configurado para compilar o APK **automaticamente** usando GitHub Actions!

## 🚀 Método 1: Build Automático (Recomendado)

Sempre que você fizer **push** para o GitHub, o APK será compilado automaticamente!

### Passos:

1. **Faça commit e push do código:**
```bash
git add .
git commit -m "Update Flutter app"
git push origin main
```

2. **Vá até o GitHub:**
   - Acesse seu repositório no GitHub
   - Clique na aba **Actions**
   - Veja o workflow "Build Android APK" rodando

3. **Baixe o APK:**
   - Quando terminar (5-10 minutos), clique no workflow
   - Role até **Artifacts** no final da página
   - Baixe os APKs:
     - `release-apk-arm64-v8a` (maioria dos celulares modernos)
     - `release-apk-armeabi-v7a` (celulares mais antigos)
     - `debug-apk` (para testes)

## 🎯 Método 2: Build Manual

Você também pode disparar o build manualmente sem fazer push:

1. **Vá para Actions no GitHub**
2. **Clique em "Build Android APK"**
3. **Clique em "Run workflow"**
4. **Clique no botão verde "Run workflow"**
5. **Aguarde e baixe os artifacts**

## 📦 Método 3: Criar Release (Para distribuição)

Para criar uma versão oficial com download direto:

### Via Tag (Automático):
```bash
git tag v1.0.0
git push origin v1.0.0
```

### Via Manual:
1. Vá para **Actions** > **Create Release**
2. Clique em **Run workflow**
3. Digite a versão (ex: v1.0.0)
4. Clique em **Run workflow**

O APK será criado e publicado em **Releases** automaticamente!

## 📥 Como Baixar o APK

### Para Builds Automáticos:
1. GitHub → Actions → Último workflow verde ✅
2. Role até o final → Artifacts
3. Baixe: `release-apk-arm64-v8a.zip`
4. Descompacte e instale o APK

### Para Releases:
1. GitHub → Releases
2. Clique na versão mais recente
3. Baixe: `gsa-automotive-vX.X.X.apk`
4. Instale direto (não precisa descompactar)

## 🔍 Qual APK usar?

| APK | Dispositivos | Tamanho |
|-----|--------------|---------|
| **arm64-v8a** | Celulares modernos (2017+) | ~20MB |
| **armeabi-v7a** | Celulares antigos (2010-2016) | ~18MB |
| **x86_64** | Emuladores Android | ~25MB |
| **universal** | Todos os dispositivos | ~45MB |

**Recomendado**: Use `arm64-v8a` para a maioria dos usuários.

## ⚙️ Configurações dos Workflows

### Build Automático
- **Quando**: A cada push para `main` ou `master`
- **Tempo**: ~5-10 minutos
- **Armazena**: Artifacts por 90 dias
- **Arquivo**: `.github/workflows/build-android.yml`

### Release
- **Quando**: Ao criar uma tag `v*` ou manualmente
- **Tempo**: ~5-10 minutos
- **Publica**: Release pública no GitHub
- **Arquivo**: `.github/workflows/release.yml`

## 🐛 Troubleshooting

### Build falhou?
1. Vá para Actions → Clique no workflow falhado
2. Veja os logs para identificar o erro
3. Corrija o erro e faça push novamente

### APK não aparece?
- Certifique-se de que o workflow terminou (ícone verde ✅)
- Role até o final da página para ver Artifacts
- Aguarde alguns minutos após o término

### Erro de permissão?
- Vá para Settings → Actions → General
- Em "Workflow permissions", selecione "Read and write permissions"
- Salve

## 📞 Suporte

Se tiver problemas:
1. Verifique os logs no Actions
2. Certifique-se de que os arquivos `.github/workflows/` estão no repositório
3. Verifique se as permissões do GitHub Actions estão habilitadas

---

## 🎉 Resumo

Você **nunca mais precisa compilar localmente**!

1. Faça push → APK compila automaticamente
2. Baixe em Actions → Artifacts
3. Instale no celular
4. Pronto! 🚀
