# Convenções de Internacionalização (i18n) - Flutter GSA

## Visão Geral
Este documento define as convenções e melhores práticas para tradução do app Flutter GSA.

## Estrutura de Arquivos

```
flutter_app/
├── lib/
│   ├── l10n/
│   │   ├── app_pt_BR.arb  # Português (Brasil) - idioma base
│   │   ├── app_de_DE.arb  # Alemão (Alemanha)
│   │   └── app_es_ES.arb  # Espanhol (Espanha)
│   └── generated/
│       └── l10n/
│           └── app_localizations.dart  # Gerado automaticamente
├── l10n.yaml              # Configuração l10n
└── docs/
    ├── i18n-conventions.md        # Este arquivo
    └── i18n-module-checklist.md   # Checklist por módulo
```

## Nomenclatura de Chaves

### Padrão Geral
Use **camelCase** (Flutter l10n converte automaticamente):
```
{module}{Section}{Label}
```

### Exemplos

#### Chaves Simples
- `dashboardTitle` - Título da tela
- `dashboardWelcome` - Mensagem de boas-vindas
- `clientsSearchPlaceholder` - Placeholder de busca

#### Chaves por Role
Quando o texto varia por perfil de usuário:
- `dashboardAdminTotalOrdersTitle` - Título para administrador
- `dashboardTechnicianMyOrdersTitle` - Título para técnico
- `dashboardManagerSummaryTitle` - Título para gerente

#### Chaves Compartilhadas/Comuns
Para textos reutilizáveis entre módulos:
- `save` - Botão salvar
- `cancel` - Botão cancelar
- `confirmDelete` - Confirmação de exclusão
- `loading` - Texto carregando
- `edit` - Editar
- `delete` - Excluir

**Nota:** Chaves comuns não precisam prefixo `common_`, apenas use o nome descritivo direto.

### Categorias de Chaves

#### 1. Navegação
```json
{
  "dashboard": "Dashboard",
  "clients": "Clientes",
  "serviceOrders": "Ordens de Serviço"
}
```

#### 2. Status
```json
{
  "statusInProgress": "Em Andamento",
  "statusCompleted": "Concluído",
  "statusPendingApproval": "Aguardando Aprovação"
}
```

#### 3. Ações
```json
{
  "edit": "Editar",
  "delete": "Excluir",
  "save": "Salvar",
  "cancel": "Cancelar"
}
```

#### 4. Mensagens
```json
{
  "success": "Sucesso",
  "error": "Erro",
  "confirmDelete": "Confirmar Exclusão"
}
```

#### 5. Campos de Formulário
```json
{
  "vehicle": "Veículo",
  "plate": "Placa",
  "client": "Cliente"
}
```

#### 6. Validações
```json
{
  "requiredField": "Campo obrigatório",
  "invalidValue": "Valor inválido",
  "invalidEmail": "E-mail inválido"
}
```

## Formatação

### Interpolação de Variáveis
Use placeholders com metadata completa no ARB para gerar métodos parametrizados:

**No arquivo .arb:**
```json
{
  "dashboardGreeting": "Olá, {name}!",
  "@dashboardGreeting": {
    "description": "Greeting message with user name",
    "placeholders": {
      "name": {
        "type": "String",
        "example": "João"
      }
    }
  },
  "budgetTotal": "Total: {value}",
  "@budgetTotal": {
    "description": "Budget total amount",
    "placeholders": {
      "value": {
        "type": "String",
        "format": "currency",
        "example": "R$ 1.500,00"
      }
    }
  },
  "ordersCount": "{count} {count, plural, =1{ordem encontrada} other{ordens encontradas}}",
  "@ordersCount": {
    "description": "Number of orders found",
    "placeholders": {
      "count": {
        "type": "int",
        "example": "5"
      }
    }
  }
}
```

**No código Dart (métodos gerados automaticamente):**
```dart
// O Flutter l10n gera métodos parametrizados automaticamente:
final l10n = AppLocalizations.of(context)!;

// Método gerado: dashboardGreeting(String name)
Text(l10n.dashboardGreeting(userName))

// Método gerado: budgetTotal(String value)
Text(l10n.budgetTotal(formattedValue))

// Método gerado: ordersCount(int count)
Text(l10n.ordersCount(totalOrders))
```

**⚠️ NÃO use `.replaceAll()` manual** - isso bypassa os métodos gerados e quebra pluralização!

### Números e Moedas
Use formatadores apropriados:

```dart
import 'package:intl/intl.dart';

// Moeda
final formatter = NumberFormat.currency(
  locale: Localizations.localeOf(context).toString(),
  symbol: 'R\$',
);
final formatted = formatter.format(value);

// Número
final numberFormatter = NumberFormat.decimalPattern(
  Localizations.localeOf(context).toString(),
);
```

### Datas
```dart
import 'package:intl/intl.dart';

final dateFormatter = DateFormat.yMd(
  Localizations.localeOf(context).toString(),
);
final formatted = dateFormatter.format(date);
```

### Pluralização
Use a sintaxe ICU MessageFormat integrada ao Flutter l10n:

```json
{
  "ordersFound": "{count, plural, =0{Nenhuma ordem encontrada} =1{1 ordem encontrada} other{{count} ordens encontradas}}",
  "@ordersFound": {
    "description": "Number of orders found with plural handling",
    "placeholders": {
      "count": {
        "type": "int"
      }
    }
  }
}
```

**No código:**
```dart
Text(l10n.ordersFound(orderCount))  // Método gerado com pluralização automática
```

## Idiomas Suportados

| Código | Idioma | Arquivo |
|--------|--------|---------|
| pt_BR | Português (Brasil) | app_pt_BR.arb |
| de_DE | Alemão (Alemanha) | app_de_DE.arb |
| es_ES | Espanhol (Espanha) | app_es_ES.arb |

## Workflow de Tradução

### 1. Adicionar Nova Chave

1. Adicionar em `app_pt_BR.arb` (idioma base)
2. Adicionar em `app_de_DE.arb`
3. Adicionar em `app_es_ES.arb`

### 2. Gerar Classes
As classes são geradas automaticamente pelo Flutter:
```bash
flutter gen-l10n
```

### 3. Usar no Código
```dart
import 'package:flutter_gen/gen_l10n/app_localizations.dart';

// Em widgets - use getters camelCase gerados
Text(AppLocalizations.of(context)!.dashboardTitle)

// Com null-safety (recomendado)
final l10n = AppLocalizations.of(context)!;
Text(l10n.clientsTitle)

// Métodos parametrizados para textos com variáveis
Text(l10n.dashboardGreeting(userName))
Text(l10n.ordersFound(count))
```

## Boas Práticas

### ✅ FAZER

1. **Usar chaves descritivas em camelCase**
   ```json
   "dashboardAdminTotalOrdersTitle": "Total de Ordens"
   ```

2. **Reutilizar chaves comuns**
   ```dart
   Text(l10n.save)  // Reutilizar "Salvar" em todo app
   ```

3. **Agrupar por módulo com prefixos claros**
   ```json
   {
     "dashboardTitle": "Dashboard",
     "dashboardWelcome": "Bem-vindo",
     "dashboardSummary": "Resumo"
   }
   ```

4. **Adicionar descrições (@)**
   ```json
   {
     "title": "Euro Dent Experts",
     "@title": {
       "description": "Application title"
     }
   }
   ```

5. **Testar em todos os idiomas**
   - Trocar idioma no app
   - Verificar layouts não quebram
   - Confirmar textos fazem sentido

### ❌ EVITAR

1. **Chaves genéricas**
   ```json
   "text1": "Algum texto"  // ❌ Ruim
   ```

2. **Textos hardcoded**
   ```dart
   Text('Dashboard')  // ❌ Ruim
   Text(l10n.dashboard)  // ✅ Bom
   ```

3. **Duplicar traduções**
   ```json
   {
     "save1": "Salvar",
     "save2": "Salvar"  // ❌ Usar mesma chave
   }
   ```

4. **Concatenar strings traduzidas ou usar replaceAll manual**
   ```dart
   // ❌ Ruim - ordem muda em outros idiomas
   Text(l10n.total + ': ' + value)
   
   // ❌ Ruim - bypassa métodos gerados
   Text(l10n.totalLabel.replaceAll('{value}', value))
   
   // ✅ Bom - usa método parametrizado gerado
   Text(l10n.totalLabel(value))  
   ```
   
   No ARB:
   ```json
   {
     "totalLabel": "Total: {value}",
     "@totalLabel": {
       "placeholders": {"value": {"type": "String"}}
     }
   }
   ```

## Checklist de Qualidade

Antes de completar um módulo:

- [ ] Todas as chaves seguem padrão camelCase (ex: `moduleSectionLabel`)
- [ ] Traduções adicionadas em PT, DE e ES
- [ ] Nenhum texto hardcoded no código
- [ ] Placeholders com metadata completa (@) definidos no ARB
- [ ] Métodos parametrizados gerados usados (não `.replaceAll()` manual)
- [ ] Formatadores de número/data/moeda aplicados quando apropriado
- [ ] App testado em todos os 3 idiomas (PT/DE/ES)
- [ ] Nenhuma chave exposta (ex: "dashboardTitle" em vez de "Dashboard")
- [ ] Layouts não quebram com textos mais longos
- [ ] Build sem erros ou warnings (`flutter gen-l10n` executado)
- [ ] Documentação atualizada

## Exemplo Completo

### ARB (app_pt_BR.arb)
```json
{
  "dashboardTitle": "Dashboard",
  "dashboardGreeting": "Olá, {name}!",
  "@dashboardGreeting": {
    "description": "Greeting message with user name",
    "placeholders": {
      "name": {
        "type": "String",
        "example": "João"
      }
    }
  },
  "dashboardAdminTotalOrdersTitle": "Total de Ordens",
  "dashboardAdminTotalOrdersValue": "{count, plural, =0{Nenhuma ordem} =1{1 ordem} other{{count} ordens}}",
  "@dashboardAdminTotalOrdersValue": {
    "description": "Number of orders with pluralization",
    "placeholders": {
      "count": {
        "type": "int",
        "example": "5"
      }
    }
  }
}
```

### Código Dart
```dart
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:intl/intl.dart';

class DashboardScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final user = Provider.of<AuthProvider>(context).user;
    
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.dashboardTitle),  // Propriedade simples
      ),
      body: Column(
        children: [
          // Método gerado com parâmetro: dashboardGreeting(String name)
          Text(l10n.dashboardGreeting(user.name)),
          
          if (user.role == 'administrator') ...[
            Text(l10n.dashboardAdminTotalOrdersTitle),
            // Método gerado com pluralização: dashboardAdminTotalOrdersValue(int count)
            Text(l10n.dashboardAdminTotalOrdersValue(totalOrders)),
          ],
        ],
      ),
    );
  }
}
```

## Referências

- [Flutter Internationalization](https://docs.flutter.dev/development/accessibility-and-localization/internationalization)
- [ARB File Format](https://github.com/google/app-resource-bundle/wiki/ApplicationResourceBundleSpecification)
- [Intl Package](https://pub.dev/packages/intl)
