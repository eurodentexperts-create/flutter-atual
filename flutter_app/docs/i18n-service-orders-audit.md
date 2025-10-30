# Service Orders Module - i18n Audit

**Date**: 2025-10-30  
**Module**: Service Orders (Ordens de Serviço)  
**Status**: Audit Complete ✅

## Overview

Comprehensive audit of all hardcoded text in the Service Orders module. This module includes list view, filters, add screen, details screen, edit dialog, and utility functions.

## Files Audited

1. `screens/service_orders_screen.dart` - Main list screen
2. `widgets/service_order_filters.dart` - Filters component  
3. `utils/service_order_utils.dart` - Status and service type utilities
4. `screens/add_service_order_screen.dart` - Create new order
5. `screens/service_order_details_screen.dart` - View/edit order details

## Identified Strings by Category

### 1. Status Names (6 keys) - service_order_utils.dart
Used in badges, filters, status dialog

```dart
'in_progress': 'Em Andamento'
'completed': 'Concluído'
'pending_approval': 'Aguardando Aprovação'
'approved': 'Aprovado'
'invoiced': 'Faturado'
'paid': 'Pago'
```

### 2. Service Type Names (3 keys) - service_order_utils.dart
Used in badges, filters, dropdowns

```dart
'amassado': 'Amassado'
'granizo': 'Granizo'
'outros': 'Outros'
```

### 3. Vehicle Parts (14 keys) - add/details screens
Used in parts selector dialog and display

```dart
'leftMudguard': 'Para-lama Esquerdo'
'hood': 'Capô'
'rightMudguard': 'Para-lama Direito'
'leftColumn': 'Coluna Esquerda'
'roof': 'Teto'
'rightColumn': 'Coluna Direita'
'leftFrontDoor': 'Porta Dianteira Esquerda'
'rightFrontDoor': 'Porta Dianteira Direita'
'leftRearDoor': 'Porta Traseira Esquerda'
'upperTrunk': 'Tampa Superior Mala'
'rightRearDoor': 'Porta Traseira Direita'
'leftSide': 'Lateral Esquerda'
'lowerTrunk': 'Tampa Inferior Mala'
'rightSide': 'Lateral Direita'
```

### 4. List Screen - service_orders_screen.dart (5 keys)

**Empty States:**
- "Nenhuma ordem encontrada com os filtros aplicados" (with filters)
- "Nenhuma ordem de serviço" (no filters)

**Pagination:**
- "Página $_currentPage de $totalPages (${filteredOrders.length} itens)"

**Cards:**
- "Cliente não encontrado"
- "Base: €${order.serviceValue!.toStringAsFixed(2)}"

### 5. Filters Widget - service_order_filters.dart (22 keys)

**Search & Actions:**
- "Buscar (placa, chassi, cliente, veículo)..."
- "Filtros"
- "Limpar filtros"
- "Filtros Avançados"
- "Ordenação"

**Filter Labels:**
- "Status"
- "Cliente"
- "Técnico"
- "Tipo de Serviço"
- "Data De"
- "Data Até"
- "Valor Mínimo (€)"
- "Valor Máximo (€)"

**Filter Options:**
- "Todos" (used in all dropdowns)

**Sort Options:**
- "Data"
- "Cliente"
- "Técnico"
- "Status"
- "Valor"
- "Veículo"

### 6. Add Screen - add_service_order_screen.dart (30 keys)

**Screen Title:**
- "Nova Ordem de Serviço"

**Form Labels:**
- "Cliente *"
- "Veículo *"
- "Placa"
- "Chassi"
- "Data"
- "Tipo de Serviço *"
- "Peças Trabalhadas *"
- "AW (Granizo)"
- "Técnico Responsável *"
- "Valor do Serviço (€) *"
- "Valor Admin (€)"
- "Observações"

**Placeholders/Hints:**
- "Ex: BMW X5 2020"
- "AA-00-BB"
- "VIN"
- "Número de AW"
- "0.00"
- "Notas adicionais sobre esta ordem de serviço"

**Helper Text:**
- "O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%"

**Parts Selector:**
- "Selecionar Peças Trabalhadas"
- "Selecionar peças..."
- "${_selectedParts.length} peças selecionadas"
- "Confirmar"

**Images Section:**
- "Imagens (${_selectedImages.length}/15) *"
- "Tirar foto"
- "Galeria"
- "Nenhuma imagem adicionada"

**Buttons:**
- "Criar Ordem de Serviço"
- "Criando..."

**User Display:**
- "(Você)" - appended to current user

### 7. Validation Messages - add_service_order_screen.dart (12 keys)

**Errors:**
- "Por favor, selecione um cliente"
- "Preencha os campos obrigatórios"
- "Preencha placa ou chassi"
- "Selecione as peças trabalhadas"
- "Adicione pelo menos uma imagem"
- "Por favor, insira um valor de serviço válido (número maior ou igual a 0)"
- "Por favor, insira um valor administrativo válido (número maior ou igual a 0)"
- "Máximo de 15 imagens"
- "Erro ao selecionar imagens: ${e.toString()}"
- "Erro ao capturar foto: ${e.toString()}"
- "Erro ao criar OS: $e"
- "Erro ao carregar dados: $e"
- "Falha ao criar ordem de serviço"
- "Selecione um técnico"

**Success:**
- "Ordem criada com sucesso"

### 8. Details Screen - service_order_details_screen.dart (35 keys)

**AppBar:**
- "OS #${widget.serviceOrderId.toString().padLeft(3, '0')}"
- "Editar"
- "Excluir"

**Status Card:**
- "Status Atual"
- "Alterar"
- "Alterar Status" (dialog title)

**Section Titles:**
- "Imagens (${_imageUrls.length})"
- "Informações do Veículo"
- "Informações do Serviço"
- "Peças Trabalhadas"
- "Pessoas"
- "Observações"

**Info Row Labels:**
- "Veículo"
- "Placa"
- "Chassis"
- "Data"
- "Criado em"
- "Tipo de Serviço"
- "Valor Base"
- "Valor Admin"
- "AW Count"
- "Cliente"
- "Técnico"

**Delete Dialog:**
- "Excluir Ordem de Serviço"
- "Tem certeza que deseja excluir esta ordem de serviço? Esta ação não pode ser desfeita."
- "Cancelar"
- "Excluir"

**Messages:**
- "Ordem de serviço excluída com sucesso"
- "Erro ao excluir: $e"
- "Status atualizado com sucesso"
- "Erro ao atualizar status: $e"
- "Erro ao carregar dados: $e"
- "Tentar Novamente"
- "Ordem de serviço não encontrada"

**Edit Dialog:**
- "Máximo de 15 imagens permitido"

## Total Count

**Estimated: 127 keys**

Breakdown:
- Status names: 6
- Service types: 3  
- Vehicle parts: 14
- List screen: 5
- Filters: 22
- Add screen: 30
- Validation: 14
- Details screen: 33

## Implementation Notes

1. **Status & Service Types** should be in `service_order_utils.dart` as Map constants
2. **Vehicle Parts** appear in multiple screens - create shared constant
3. **Reusable keys** from Clients module: cancel, save, edit, delete, error
4. **Parameterized messages** needed for:
   - Error messages with dynamic content: `$e`, `${e.toString()}`
   - Pagination: `$_currentPage`, `$totalPages`, `${filteredOrders.length}`
   - Image counts: `${_imageUrls.length}`, `${_selectedImages.length}`, `${_selectedParts.length}`
   - Values: `${order.serviceValue!.toStringAsFixed(2)}`
   - OS number: `${widget.serviceOrderId.toString().padLeft(3, '0')}`

5. **Special patterns**:
   - "(Você)" suffix for current user
   - "Base: €..." for admin view
   - Date formatting: DateFormat('dd/MM/yyyy') and DateFormat('dd/MM/yyyy HH:mm')

## Next Steps

1. ✅ Audit complete
2. ⏳ Define i18n keys (snake_case) with proper categories
3. ⏳ Add translations PT/DE/ES to Maps and ARB files
4. ⏳ Update code to use translate() instead of hardcoded strings
5. ⏳ Validate build and runtime testing

## Related Modules

- Clients (already i18n)
- Financial (invoice/payment status references)
- Reports (may reference OS statuses)
