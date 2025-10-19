# 📱 Guia de Debug do Modo Offline Mobile

Este guia explica como coletar logs do app mobile Android para identificar problemas no modo offline.

## 🎯 Pré-requisitos

1. **Celular Android** com o app GSA instalado
2. **Cabo USB** para conectar o celular ao computador
3. **Depuração USB ativada** no celular
4. **ADB instalado** no computador

---

## 🔧 1. Ativar Depuração USB no Celular

### Passo a passo:

1. Vá em **Configurações** → **Sobre o telefone**
2. Toque **7 vezes** em "Número da versão" ou "Número de compilação"
3. Voltará uma mensagem "Você é um desenvolvedor!"
4. Volte e vá em **Configurações** → **Opções do desenvolvedor**
5. Ative **Depuração USB**

---

## 🖥️ 2. Instalar ADB no Computador

### Ubuntu/Debian:
```bash
sudo apt install adb
```

### macOS:
```bash
brew install android-platform-tools
```

### Windows:
Baixe [Android SDK Platform Tools](https://developer.android.com/studio/releases/platform-tools)

---

## 📊 3. Coletar Logs do App Mobile

### Usando o script automatizado:

```bash
./debug-mobile-logs.sh
```

O script irá:
- ✅ Verificar se o celular está conectado
- ✅ Filtrar apenas logs relevantes (LocalDatabase, Sync, SQLite)
- ✅ Salvar os logs em um arquivo timestamped

### Saída do script:

```
========================================
GSA Mobile Debug - Coleta de Logs
========================================

✅ Dispositivo conectado detectado

Coletando logs relevantes para debug do modo offline...
Filtros: LocalDatabase, useOfflineMode, Sync, SQLite, Capacitor

========================================

[Logs aparecerão aqui em tempo real]
```

Pressione **Ctrl+C** para parar a coleta.

---

## 🧪 4. Testar o Modo Offline

### Cenário de teste:

1. **Conecte o celular ao computador** e inicie a coleta de logs:
   ```bash
   ./debug-mobile-logs.sh teste_offline.log
   ```

2. **Abra o app GSA** no celular e faça login

3. **Ative o modo avião** no celular (desliga internet)

4. **Tente criar uma Ordem de Serviço**:
   - Preencha todos os campos obrigatórios
   - Adicione pelo menos 1 foto
   - Clique em "Criar OS"

5. **Observe os logs** no terminal do computador

---

## 🔍 5. O que procurar nos logs

### ✅ Logs de sucesso esperados (FLUXO COMPLETO):

```
[AddServiceModal] handleSubmit called
[AddServiceModal] isOffline: true
[AddServiceModal] Converting 3 images to base64
[AddServiceModal] Converting image 1/3: IMG_123.jpg 245632 bytes
[AddServiceModal] ✓ Image 1/3 converted
[AddServiceModal] Converting image 2/3: IMG_124.jpg 312045 bytes
[AddServiceModal] ✓ Image 2/3 converted
[AddServiceModal] Converting image 3/3: IMG_125.jpg 198234 bytes
[AddServiceModal] ✓ Image 3/3 converted
[AddServiceModal] All images converted successfully
[AddServiceModal] Calling createServiceOrder.mutate
[useOfflineServiceOrders] ========== CREATE SERVICE ORDER START ==========
[useOfflineServiceOrders] isOffline: true isOfflineSupported: true
[useOfflineServiceOrders] ✓ Offline mode - creating local service order
[useOfflineServiceOrders] Calling localDB.addServiceOrder...
[LocalDatabase] addServiceOrder called
[LocalDatabase] isInitialized: true
[LocalDatabase] db exists: true
[LocalDatabase] Inserting service order: so_abc123
[LocalDatabase] Adding to sync queue: so_abc123
[LocalDatabase] Service order created successfully: so_abc123
[useOfflineServiceOrders] ✓ LocalDB returned successfully: so_abc123
[useOfflineServiceOrders] ✓ Returning offline result: so_abc123
[useOfflineServiceOrders] ========== CREATE SERVICE ORDER SUCCESS (OFFLINE) ==========
[AddServiceModal] Mutation SUCCESS: so_abc123
```

### ❌ Logs de erro que indicam problemas:

#### Erro 1: Database não inicializado
```
[LocalDatabase] ❌ Initialization failed
[LocalDatabase] Error message: [mensagem de erro específica]
```
☝️ **Problema:** SQLite não conseguiu inicializar

#### Erro 2: Modo offline não detectado
```
[AddServiceModal] isOffline: false
[useOfflineServiceOrders] Online mode - creating server service order
```
☝️ **Problema:** App não detectou que está offline (NetworkMonitor falhando)

#### Erro 3: Database não inicializado ao tentar salvar
```
[LocalDatabase] isInitialized: false
[LocalDatabase] Database not initialized - call initialize() first
[useOfflineServiceOrders] ❌ LocalDB.addServiceOrder failed
```
☝️ **Problema:** Tentou salvar mas SQLite não estava pronto

#### Erro 4: Conversão de imagens travou
```
[AddServiceModal] Converting image 1/15: IMG_123.jpg 4523645 bytes
[AddServiceModal] Converting image 2/15: IMG_124.jpg 5234123 bytes
[sem mais logs após isso - travou]
```
☝️ **Problema:** Imagens muito grandes ou muitas imagens causando travamento

#### Erro 5: Timeout na conversão de imagens
```
[AddServiceModal] Image conversion failed: Image conversion timeout after 10s: IMG_XYZ.jpg
```
☝️ **Problema:** Imagem muito grande (>10MB) não converteu a tempo

#### Erro 6: Erro genérico do SQLite
```
SQLite error code [número]: [mensagem]
```
☝️ **Problema:** Erro específico do SQLite (verificar código do erro)

---

## 📋 6. Checklist de Diagnóstico

Use este checklist para identificar o problema:

- [ ] **Plataforma detectada corretamente?**
  - Deve mostrar `Platform detected: android`
  - Se mostrar `web`, o app não está rodando no mobile

- [ ] **LocalDatabase inicializou?**
  - Deve mostrar `✅ Initialization completed successfully`
  - Se não, verifique mensagens de erro

- [ ] **Modo offline detectado?**
  - Com modo avião ativado, deve mostrar `isOffline: true`
  - Se não, há problema no NetworkMonitor

- [ ] **Criação offline tentada?**
  - Deve mostrar `Creating offline service order`
  - Se mostrar `Creating online service order`, não detectou offline

- [ ] **Salvamento local bem-sucedido?**
  - Deve mostrar `Service order created successfully: so_xxx`
  - Se não, há problema no SQLite

---

## 🐛 7. Problemas Comuns

### Problema: "Platform detected: web"

**Causa:** App está rodando no navegador, não no celular

**Solução:** Gere novo APK e instale no celular:
```bash
./build-apk.sh
```

---

### Problema: "Initialization failed" + "encryption error"

**Causa:** Encriptação do SQLite causando problemas

**Solução:** Já corrigido - `capacitor.config.ts` agora tem `androidIsEncryption: false`

---

### Problema: Badge mostra "Modo offline indisponível"

**Causa:** LocalDatabase falhou em inicializar

**Solução:** Verifique os logs para identificar erro específico do SQLite

**Nota:** O plugin SQLite **não requer permissões de armazenamento** no Android moderno (API 19+). Ele usa armazenamento interno do app.

---

### Problema: App trava em "Criando..."

**Causa:** App não está salvando localmente, tentando chamar API sem internet

**Solução:** 
1. Verifique se `isOffline` está true nos logs
2. Verifique se LocalDatabase inicializou corretamente

---

## 📤 8. Compartilhar Logs

Se o problema persistir, compartilhe o arquivo de logs gerado:

```bash
# O script gera arquivo com timestamp
mobile_debug_20241018_143025.log
```

Envie este arquivo junto com:
- Versão do Android
- Modelo do celular
- Passos exatos que causaram o problema

---

## ✅ 9. Verificar Sincronização

Após criar offline e reconectar:

1. **Desative o modo avião**
2. **Observe os logs**:
   ```
   [SyncService] Network status changed: online
   [SyncService] Auto-sync triggered by network reconnection
   [SyncService] Uploading pending changes...
   [SyncService] Uploaded service order: so_xxx
   ```

3. **Verifique o app** - a OS deve aparecer na lista

---

## 🆘 Comandos Úteis

### Verificar dispositivos conectados:
```bash
adb devices
```

### Limpar logs antigos:
```bash
adb logcat -c
```

### Ver todos os logs (sem filtro):
```bash
adb logcat -v time
```

### Ver apenas erros do app:
```bash
adb logcat *:E | grep GSA
```

---

## 📞 Suporte

Se após seguir este guia o problema persistir:

1. Colete os logs completos usando o script
2. Anote a versão do app (em Configurações → Sobre)
3. Descreva o comportamento esperado vs observado
4. Compartilhe o arquivo de logs gerado
