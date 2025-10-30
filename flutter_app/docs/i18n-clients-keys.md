# i18n Keys: Clients Module

**Date**: 2025-10-30  
**Module**: Clients Screen (clients_screen.dart)  
**Status**: 🔍 Auditoria Completa

## Status Atual
✅ **Código já está usando AppLocalizations.translate()**  
⏳ **Chaves ainda não implementadas no sistema**

## Chaves Encontradas no Código

### 1. Diálogo de Criar/Editar Cliente
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 72 | `clients_new_client` | Título do diálogo - novo cliente | Dialog Title |
| 73 | `clients_edit_client` | Título do diálogo - editar cliente | Dialog Title |
| 83 | `clients_name` | Label do campo Nome | Form Label |
| 88 | `clients_please_enter_name` | Validação campo Nome | Form Validation |
| 97 | `clients_location` | Label do campo Localização | Form Label |
| 102 | `clients_please_enter_location` | Validação campo Localização | Form Validation |
| 113, 182 | `cancel` | Botão cancelar (genérico) | Button |
| 160, 161 | `save` | Botão salvar (genérico) | Button |

### 2. Mensagens de Sucesso
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 140 | `clients_created_success` | Cliente criado com sucesso | Success Message |
| 141 | `clients_updated_success` | Cliente atualizado com sucesso | Success Message |
| 194 | `clients_deleted_success` | Cliente excluído com sucesso | Success Message |

### 3. Diálogo de Exclusão
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 175 | `clients_delete_client` | Título do diálogo | Dialog Title |
| 177 | `clients_confirm_delete` | "Tem certeza que deseja excluir" | Confirmation Message |
| 212 | `delete` | Botão excluir (genérico) | Button |

### 4. Busca e Filtros
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 267 | `clients_search_placeholder` | Placeholder da busca | Placeholder |

### 5. Estados Vazios
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 306 | `clients_no_clients_found` | Nenhum cliente encontrado (filtro) | Empty State |
| 307 | `clients_no_clients_registered` | Nenhum cliente cadastrado | Empty State |
| 320 | `clients_add_first_client` | Botão "Adicionar primeiro cliente" | Button |

### 6. Cards e Tooltips
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 486 | `edit` | Tooltip botão editar (genérico) | Tooltip |
| 493 | `delete` | Tooltip botão excluir (já listado) | Tooltip |
| 515 | `clients_client_since` | "Cliente desde:" | Label |

### 7. Genéricos (já podem existir)
| Linha | Chave Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 150, 204 | `error` | Prefixo de mensagens de erro | Generic |
| 354 | `page_of` | "Página X de Y (Z itens)" | Pagination |

---

## Total de Chaves Identificadas: **20 únicas**

## Organização por Tipo (Convenção camelCase)

### Genéricos Reutilizáveis (5 chaves)
1. `cancel` - "Cancelar"
2. `save` - "Salvar"
3. `edit` - "Editar"
4. `delete` - "Excluir"
5. `error` - "Erro"

### Específicos de Clientes (15 chaves)
6. `clientsNewClient` - "Novo Cliente"
7. `clientsEditClient` - "Editar Cliente"
8. `clientsDeleteClient` - "Excluir Cliente"
9. `clientsName` - "Nome"
10. `clientsLocation` - "Localização"
11. `clientsPleaseEnterName` - "Por favor, insira o nome"
12. `clientsPleaseEnterLocation` - "Por favor, insira a localização"
13. `clientsCreatedSuccess` - "Cliente criado com sucesso"
14. `clientsUpdatedSuccess` - "Cliente atualizado com sucesso"
15. `clientsDeletedSuccess` - "Cliente excluído com sucesso"
16. `clientsConfirmDelete` - "Tem certeza que deseja excluir"
17. `clientsSearchPlaceholder` - "Buscar cliente..."
18. `clientsNoClientsFound` - "Nenhum cliente encontrado"
19. `clientsNoClientsRegistered` - "Nenhum cliente cadastrado"
20. `clientsAddFirstClient` - "Adicionar Primeiro Cliente"
21. `clientsClientSince` - "Cliente desde"

---

## Traduções Propostas

### Português (PT-BR)
```dart
// Genéricos
'cancel': 'Cancelar',
'save': 'Salvar',
'edit': 'Editar',
'delete': 'Excluir',
'error': 'Erro',

// Clientes - Diálogos
'clients_new_client': 'Novo Cliente',
'clients_edit_client': 'Editar Cliente',
'clients_delete_client': 'Excluir Cliente',

// Clientes - Formulário
'clients_name': 'Nome',
'clients_location': 'Localização',
'clients_please_enter_name': 'Por favor, insira o nome',
'clients_please_enter_location': 'Por favor, insira a localização',

// Clientes - Mensagens de Sucesso
'clients_created_success': 'Cliente criado com sucesso',
'clients_updated_success': 'Cliente atualizado com sucesso',
'clients_deleted_success': 'Cliente excluído com sucesso',

// Clientes - Confirmação
'clients_confirm_delete': 'Tem certeza que deseja excluir',

// Clientes - Busca
'clients_search_placeholder': 'Buscar por nome ou localização...',

// Clientes - Estados Vazios
'clients_no_clients_found': 'Nenhum cliente encontrado',
'clients_no_clients_registered': 'Nenhum cliente cadastrado',
'clients_add_first_client': 'Adicionar Primeiro Cliente',

// Clientes - Labels
'clients_client_since': 'Cliente desde',
```

### Alemão (DE-DE)
```dart
// Genéricos
'cancel': 'Abbrechen',
'save': 'Speichern',
'edit': 'Bearbeiten',
'delete': 'Löschen',
'error': 'Fehler',

// Clientes - Diálogos
'clients_new_client': 'Neuer Kunde',
'clients_edit_client': 'Kunde bearbeiten',
'clients_delete_client': 'Kunde löschen',

// Clientes - Formulário
'clients_name': 'Name',
'clients_location': 'Standort',
'clients_please_enter_name': 'Bitte geben Sie den Namen ein',
'clients_please_enter_location': 'Bitte geben Sie den Standort ein',

// Clientes - Mensagens de Sucesso
'clients_created_success': 'Kunde erfolgreich erstellt',
'clients_updated_success': 'Kunde erfolgreich aktualisiert',
'clients_deleted_success': 'Kunde erfolgreich gelöscht',

// Clientes - Confirmação
'clients_confirm_delete': 'Sind Sie sicher, dass Sie löschen möchten',

// Clientes - Busca
'clients_search_placeholder': 'Suche nach Name oder Standort...',

// Clientes - Estados Vazios
'clients_no_clients_found': 'Keine Kunden gefunden',
'clients_no_clients_registered': 'Keine Kunden registriert',
'clients_add_first_client': 'Ersten Kunden hinzufügen',

// Clientes - Labels
'clients_client_since': 'Kunde seit',
```

### Espanhol (ES-ES)
```dart
// Genéricos
'cancel': 'Cancelar',
'save': 'Guardar',
'edit': 'Editar',
'delete': 'Eliminar',
'error': 'Error',

// Clientes - Diálogos
'clients_new_client': 'Nuevo Cliente',
'clients_edit_client': 'Editar Cliente',
'clients_delete_client': 'Eliminar Cliente',

// Clientes - Formulário
'clients_name': 'Nombre',
'clients_location': 'Ubicación',
'clients_please_enter_name': 'Por favor, ingrese el nombre',
'clients_please_enter_location': 'Por favor, ingrese la ubicación',

// Clientes - Mensagens de Sucesso
'clients_created_success': 'Cliente creado con éxito',
'clients_updated_success': 'Cliente actualizado con éxito',
'clients_deleted_success': 'Cliente eliminado con éxito',

// Clientes - Confirmação
'clients_confirm_delete': '¿Está seguro de que desea eliminar',

// Clientes - Busca
'clients_search_placeholder': 'Buscar por nombre o ubicación...',

// Clientes - Estados Vazios
'clients_no_clients_found': 'No se encontraron clientes',
'clients_no_clients_registered': 'Ningún cliente registrado',
'clients_add_first_client': 'Agregar Primer Cliente',

// Clientes - Labels
'clients_client_since': 'Cliente desde',
```

---

## Notas de Implementação

### Chaves Genéricas vs Específicas
- **Decisão**: Criar chaves genéricas globais (`cancel`, `save`, `edit`, `delete`, `error`) que podem ser reutilizadas em todo o app
- **Benefício**: Reduz duplicação, facilita manutenção
- **Localização**: Adicionar seção "// Generic - Common Actions" no início dos Maps

### Código já preparado
✅ O arquivo `clients_screen.dart` JÁ está usando `localizations.translate()`  
✅ Não precisa modificar código, apenas adicionar chaves ao sistema

### Validação
- Verificar se `page_of` já existe (usado na paginação)
- Confirmar formato da mensagem de erro composta: `'${localizations.translate('error')}: $e'`

---

## Próximos Passos

1. ✅ Auditoria completa (este arquivo)
2. ⏳ Adicionar 20 chaves aos Maps PT/DE/ES em `app_localizations.dart`
3. ⏳ Adicionar getters camelCase
4. ⏳ Sincronizar `.arb` files
5. ⏳ Validar build sem erros
6. ⏳ Testar em PT/DE/ES

---

## Chaves Finais (20 keys - snake_case no Map)

```
// Generic
cancel
save
edit
delete
error

// Clients
clients_new_client
clients_edit_client
clients_delete_client
clients_name
clients_location
clients_please_enter_name
clients_please_enter_location
clients_created_success
clients_updated_success
clients_deleted_success
clients_confirm_delete
clients_search_placeholder
clients_no_clients_found
clients_no_clients_registered
clients_add_first_client
clients_client_since
```

**Total**: 20 chaves (5 genéricas + 15 específicas de clientes)
