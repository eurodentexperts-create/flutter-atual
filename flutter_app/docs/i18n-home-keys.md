# i18n Keys: Home/Navegação Module

**Date**: 2025-10-30  
**Module**: Home Screen (home_screen.dart)  
**Status**: 🔍 Auditoria Completa

## Textos Hardcoded Identificados

### 1. AppBar
| Linha | Texto Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 74 | `'Euro Dent Experts'` | Título da AppBar | App Branding |
| 90 | `'Sair'` | Tooltip do botão de logout | Tooltip |

### 2. Diálogo de Logout
| Linha | Texto Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 42 | `'Sair'` | Título do diálogo | Dialog Title |
| 43 | `'Tem certeza que deseja sair?'` | Mensagem de confirmação | Dialog Message |
| 47 | `'Cancelar'` | Botão de cancelar | Dialog Action |
| 55 | `'Sair'` | Botão de confirmar logout | Dialog Action |

### 3. BottomNavigationBar - Navegação Principal (5 items)
| Linha | Texto Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 109 | `'Home'` | Tab Dashboard | Navigation |
| 113 | `'Produção'` | Tab Produção (módulo) | Navigation |
| 117 | `'Financeiro'` | Tab Financeiro | Navigation |
| 121 | `'Relatórios'` | Tab Relatórios | Navigation |
| 125 | `'Settings'` | Tab Configurações | Navigation |

### 4. ProducaoModule - Sub-navegação (4 tabs)
| Linha | Texto Original | Contexto | Categoria |
|-------|---------------|----------|-----------|
| 169 | `'Clientes'` | Sub-tab Clientes | Sub-Navigation |
| 170 | `'Serviços'` | Sub-tab Ordens de Serviço | Sub-Navigation |
| 171 | `'Orçamentos'` | Sub-tab Orçamentos | Sub-Navigation |
| 172 | `'Agenda'` | Sub-tab Agendamento | Sub-Navigation |

---

## Total de Strings Identificadas: **14**

## Organização das Chaves (Convenção camelCase)

### App Branding
1. `appName` - "Euro Dent Experts"

### Navigation - Bottom Bar
2. `navHome` - "Home"
3. `navProduction` - "Produção"
4. `navFinancial` - "Financeiro"
5. `navReports` - "Relatórios"
6. `navSettings` - "Settings" / "Configurações"

### Navigation - Production Sub-Tabs
7. `navProductionClients` - "Clientes"
8. `navProductionServices` - "Serviços"
9. `navProductionBudgets` - "Orçamentos"
10. `navProductionScheduling` - "Agenda"

### Logout Dialog
11. `logoutDialogTitle` - "Sair"
12. `logoutDialogMessage` - "Tem certeza que deseja sair?"
13. `logoutDialogCancel` - "Cancelar"
14. `logoutDialogConfirm` - "Sair"

### Tooltips
*Já coberto por `logoutDialogTitle`*

---

## Notas de Implementação

### Consistência de Termos
- **"Settings"** está em inglês → Trocar para "Configurações" em PT
- **"Home"** vs **"Dashboard"**: Manter "Home" na navegação (comum em apps) ou usar termo localizado?
  - **Recomendação**: Usar "Início" (PT), "Startseite" (DE), "Inicio" (ES)
- **"Serviços"** é abreviação de "Ordens de Serviço" → OK para navegação

### Reutilização de Chaves
- `appName` já existe como `app_name` no Login module → **Reutilizar**
- `logoutDialogCancel` pode ser genérico `dialogCancel` → **Decidir se criar chaves globais**

### Validação de UX
- Todos os textos de navegação devem ser curtos (máx. 12 caracteres)
- Alemão tende a ser mais longo → Validar que cabe no BottomNavigationBar

---

## Próximos Passos

1. ✅ Auditoria completa (este arquivo)
2. ⏳ Adicionar 14 chaves aos Maps PT/DE/ES em `app_localizations.dart`
3. ⏳ Sincronizar `.arb` files
4. ⏳ Adicionar getters camelCase
5. ⏳ Substituir hardcoded strings no `home_screen.dart`
6. ⏳ Validar build e funcionamento

---

## Chaves Finais (14 keys)

```dart
// Navigation - Main
navHome
navProduction
navFinancial
navReports
navSettings

// Navigation - Production Sub-tabs
navProductionClients
navProductionServices
navProductionBudgets
navProductionScheduling

// Logout Dialog
logoutDialogTitle
logoutDialogMessage
logoutDialogCancel
logoutDialogConfirm

// App Branding (reutilizar)
appName (já existe)
```

**Total**: 13 novas chaves + 1 reutilizada = **14 strings traduzidas**
