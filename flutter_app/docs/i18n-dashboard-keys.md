# Definição de Chaves i18n - Dashboard

**Total de chaves:** 58 chaves  
**Nomenclatura:** camelCase  
**Organização:** Por role (Admin, Technician, Manager) + Compartilhadas

---

## 1. CHAVES COMPARTILHADAS (Usadas por múltiplos roles)

### Ações e Tooltips
```
showValues              // "Mostrar valores"
hideValues              // "Ocultar valores"  
refresh                 // "Atualizar" (já existe como comum)
tryAgain                // "Tentar novamente" (já existe)
```

### Estados Vazios e Mensagens
```
noData                  // "Sem dados para exibir"
noRevenueData           // "Sem dados de receita"
roleNotRecognized       // "Role não reconhecido"
```

### Mensagens de Erro
```
serverTemporarilyUnavailable    // "Servidor temporariamente indisponível"
dashboardLoadError              // "Erro ao carregar dados: {error}"
  @dashboardLoadError: {
    "placeholders": {
      "error": {"type": "String"}
    }
  }
```

### Valores Ocultos
```
hiddenValue            // "•••••"
```

### Métricas Comuns (usadas por Admin E Manager)
```
dashboardTotalOrders          // "Total de Ordens"
dashboardCompletedOrders      // "Concluídas"
dashboardCompletionRate       // "{percentage}% de conclusão"
  @dashboardCompletionRate: {
    "placeholders": {
      "percentage": {"type": "int"}
    }
  }
```

---

## 2. CHAVES ADMIN DASHBOARD

### Métricas
```
dashboardAdminTotalRevenue     // "Receita Total"
dashboardAdminAvgTicket        // "Ticket Médio"
```

### Gráfico de Receita
```
dashboardAdminRevenueChart            // "Evolução da Receita"
dashboardAdminRevenueChartSubtitle    // "Análise temporal"
dashboardAdminRevenuePeriod7d         // "7d"
dashboardAdminRevenuePeriod15d        // "15d"
dashboardAdminRevenuePeriod30d        // "30d"
```

### Distribuição de Serviços
```
dashboardServiceDistribution          // "Distribuição de Serviços"
dashboardServiceDistributionSubtitle  // "Por tipo de serviço"
```

### Distribuição de Status
```
dashboardStatusDistribution           // "Distribuição por Status"
dashboardStatusDistributionSubtitle   // "Status das ordens"
dashboardStatusPendingApproval        // "Pend. Aprovação"
```

**Nota:** Tipos de serviço (`Amassado`, `Granizo`, `Outros`) e status (`Em Andamento`, `Concluídas`, `Faturadas`) já existem nos ARBs como `serviceTypeAmassado`, `statusInProgress`, etc.

---

## 3. CHAVES TECHNICIAN DASHBOARD

### Saudação
```
dashboardTechnicianGreeting           // "Olá, {name}!"
  @dashboardTechnicianGreeting: {
    "placeholders": {
      "name": {"type": "String"}
    }
  }

dashboardTechnicianActivitiesToday    // "Suas atividades hoje"

dashboardTechnicianSummary            // "{schedules} agendamentos • {completed} concluídos esta semana"
  @dashboardTechnicianSummary: {
    "placeholders": {
      "schedules": {"type": "int"},
      "completed": {"type": "int"}
    }
  }
```

### Métricas
```
dashboardTechnicianMyServices         // "Meus Serviços"
dashboardTechnicianMyRevenue          // "Minha Receita"
dashboardTechnicianThisWeek           // "Esta Semana"
dashboardTechnicianThisWeekCompleted  // "Concluídos"
dashboardTechnicianUpcoming           // "Próximos"
dashboardTechnicianUpcomingTomorrow   // "Amanhã"
```

### Agendamentos
```
dashboardTechnicianTodaySchedules     // "Agendamentos de Hoje"
dashboardTechnicianWeeklySchedule     // "Minha Agenda Semanal"
dashboardTechnicianNoSchedules        // "Nenhum agendamento esta semana"
```

### Fallbacks
```
dashboardTechnicianClientFallback     // "Cliente"
dashboardTechnicianLocationFallback   // "Local"
dashboardTechnicianServiceFallback    // "Serviço"
dashboardTechnicianClientUndefined    // "Cliente não definido"
```

---

## 4. CHAVES MANAGER DASHBOARD

### Métricas
```
dashboardManagerInProgress            // "Em Andamento"
dashboardManagerServiceTypes          // "Tipos de Serviço"
```

**Nota:** Manager reutiliza `dashboardTotalOrders`, `dashboardCompletedOrders`, `dashboardCompletionRate` das chaves compartilhadas.

---

## 5. CHAVES DE PERÍODOS E DATAS

### Dias da Semana (Abreviados)
```
weekdaySunShort      // "Dom"
weekdayMonShort      // "Seg"
weekdayTueShort      // "Ter"
weekdayWedShort      // "Qua"
weekdayThuShort      // "Qui"
weekdayFriShort      // "Sex"
weekdaySatShort      // "Sáb"
```

### Períodos do Dia
```
periodMorning        // "Manhã"
periodAfternoon      // "Tarde"
periodFullDay        // "Dia Inteiro"
```

---

## 6. RESUMO DE CHAVES POR CATEGORIA

| Categoria | Quantidade | Detalhes |
|-----------|------------|----------|
| **Compartilhadas** | 10 | Ações, erros, estados vazios, métricas comuns |
| **Admin** | 11 | Métricas, gráficos, distribuições |
| **Technician** | 18 | Saudação, métricas pessoais, agendamentos |
| **Manager** | 2 | Métricas específicas |
| **Períodos/Datas** | 10 | Dias da semana + períodos |
| **Reutilizadas dos ARB** | 7 | Tipos de serviço, status |
| **TOTAL** | **58 chaves novas** | + 7 reutilizadas = 65 total |

---

## 7. CHAVES REUTILIZADAS (JÁ EXISTEM NOS ARB)

Estas chaves já estão definidas e NÃO precisam ser adicionadas novamente:

```
// Tipos de Serviço
serviceTypeAmassado      // "Amassado" / "Abolladura" / "Dellenentfernung"
serviceTypeGranizo       // "Granizo" / "Granizo" / "Hagelschaden"
serviceTypeOutros        // "Outros" / "Otros" / "Andere"

// Status
statusInProgress         // "Em Andamento" / "En Progreso" / "In Bearbeitung"
statusCompleted          // "Concluído" / "Completado" / "Abgeschlossen"
statusInvoiced           // "Faturado" / "Facturado" / "Berechnet"
statusPendingApproval    // "Aguardando Aprovação" / "Pendiente de Aprobación" / "Wartet auf Genehmigung"

// Ações Comuns
refresh                  // "Atualizar" (pode ser mapeado para "Atualizar")
tryAgain                 // "Tentar Novamente" / "Intentar de Nuevo" / "Erneut versuchen"
```

---

## 8. MAPEAMENTO CÓDIGO → CHAVE

### Exemplo de Uso no Código

**ANTES (hardcoded):**
```dart
Text('Total de Ordens')
Text('Olá, ${_userName.split(' ')[0]}!')
Text('${_calculateCompletionRate()}% de conclusão')
```

**DEPOIS (com l10n):**
```dart
Text(l10n.dashboardTotalOrders)
Text(l10n.dashboardTechnicianGreeting(_userName.split(' ')[0]))
Text(l10n.dashboardCompletionRate(_calculateCompletionRate()))
```

---

## 9. METADATA DE PLACEHOLDERS

### Chaves com Variáveis Dinâmicas

#### 1. dashboardLoadError
```json
"dashboardLoadError": "Erro ao carregar dados: {error}",
"@dashboardLoadError": {
  "description": "Error message when dashboard fails to load",
  "placeholders": {
    "error": {
      "type": "String",
      "example": "Timeout"
    }
  }
}
```

#### 2. dashboardCompletionRate
```json
"dashboardCompletionRate": "{percentage}% de conclusão",
"@dashboardCompletionRate": {
  "description": "Completion rate percentage",
  "placeholders": {
    "percentage": {
      "type": "int",
      "example": "85"
    }
  }
}
```

#### 3. dashboardTechnicianGreeting
```json
"dashboardTechnicianGreeting": "Olá, {name}!",
"@dashboardTechnicianGreeting": {
  "description": "Personalized greeting for technician",
  "placeholders": {
    "name": {
      "type": "String",
      "example": "João"
    }
  }
}
```

#### 4. dashboardTechnicianSummary
```json
"dashboardTechnicianSummary": "{schedules} agendamentos • {completed} concluídos esta semana",
"@dashboardTechnicianSummary": {
  "description": "Summary of technician activities",
  "placeholders": {
    "schedules": {
      "type": "int",
      "example": "3"
    },
    "completed": {
      "type": "int",
      "example": "5"
    }
  }
}
```

---

## 10. PRÓXIMAS ETAPAS

- [x] **Auditoria completa** (61 textos identificados)
- [x] **Definição de chaves** (58 chaves novas em camelCase)
- [ ] **Adicionar traduções PT/DE/ES aos .arb**
- [ ] **Implementar no código**
- [ ] **Validar em todos os idiomas**

**Status:** Chaves definidas e documentadas - Pronto para fase de tradução
