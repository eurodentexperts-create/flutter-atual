# Auditoria i18n - Dashboard Screen

**Arquivo:** `flutter_app/lib/screens/dashboard_screen.dart`  
**Data:** 30/10/2025  
**Total de textos hardcoded:** ~61 textos únicos

---

## 1. ADMIN DASHBOARD

### 1.1 Títulos de Métricas (Metric Cards)
- [x] `Total de Ordens` (linha 239)
- [x] `Receita Total` (linha 246)
- [x] `Concluídas` (linha 253)
- [x] `Ticket Médio` (linha 261)

### 1.2 Subtítulos/Descrições
- [x] `{X}% de conclusão` (linha 257)

### 1.3 Gráfico de Receita
- [x] `Evolução da Receita` (linha 620)
- [x] `Análise temporal` (linha 626)
- [x] `Sem dados de receita` (linha 657)

### 1.4 Dropdown de Período
- [x] `7d` (linha 636)
- [x] `15d` (linha 637)
- [x] `30d` (linha 638)

### 1.5 Gráfico Distribuição de Serviços
- [x] `Distribuição de Serviços` (linha 753)
- [x] `Por tipo de serviço` (linha 759)
- [x] `Amassado` (linha 776 - dados)
- [x] `Granizo` (linha 777 - dados)
- [x] `Outros` (linha 778 - dados)
- [x] `Sem dados para exibir` (linha 838)

### 1.6 Gráfico Distribuição de Status
- [x] `Distribuição por Status` (linha 873)
- [x] `Status das ordens` (linha 879)
- [x] `Em Andamento` (linha 902 - rótulo)
- [x] `Concluídas` (linha 908 - rótulo)
- [x] `Faturadas` (linha 914 - rótulo)
- [x] `Pend. Aprovação` (linha 920 - rótulo)
- [x] `Sem dados para exibir` (linha 966)

---

## 2. TECHNICIAN DASHBOARD

### 2.1 Saudação e Resumo (Greeting Card)
- [x] `Olá, {nome}!` (linha 312 - com interpolação)
- [x] `Suas atividades hoje` (linha 313)
- [x] `{count} agendamentos • {count} concluídos esta semana` (linha 314 - com interpolações)

### 2.2 Títulos de Métricas
- [x] `Meus Serviços` (linha 334)
- [x] `Minha Receita` (linha 341)
- [x] `Esta Semana` (linha 348)
- [x] `Próximos` (linha 355)

### 2.3 Subtítulos
- [x] `Concluídos` (linha 352)
- [x] `Amanhã` (linha 359)

### 2.4 Agendamentos de Hoje (Alert)
- [x] `Agendamentos de Hoje` (linha 1020)
- [x] `Cliente` (linha 1052 - fallback)
- [x] `Local` (linha 1052 - fallback)

### 2.5 Agenda Semanal
- [x] `Minha Agenda Semanal` (linha 1079)
- [x] `Nenhum agendamento esta semana` (linha 1091)
- [x] `Cliente não definido` (linha 1146 - fallback)
- [x] `Local` (linha 1153 - fallback)
- [x] `Serviço` (linha 1153 - fallback)

### 2.6 Dias da Semana (Array)
- [x] `Dom` (linha 1258)
- [x] `Seg` (linha 1258)
- [x] `Ter` (linha 1258)
- [x] `Qua` (linha 1258)
- [x] `Qui` (linha 1258)
- [x] `Sex` (linha 1258)
- [x] `Sáb` (linha 1258)

### 2.7 Períodos do Dia
- [x] `Manhã` (linha 1265)
- [x] `Tarde` (linha 1267)
- [x] `Dia Inteiro` (linha 1269)

---

## 3. MANAGER DASHBOARD

### 3.1 Títulos de Métricas
- [x] `Total de Ordens` (linha 406)
- [x] `Em Andamento` (linha 413)
- [x] `Concluídas` (linha 420)
- [x] `Tipos de Serviço` (linha 428)

### 3.2 Subtítulos
- [x] `{X}% de conclusão` (linha 424)

---

## 4. COMPONENTES COMPARTILHADOS

### 4.1 Botões de Ação (Tooltips)
- [x] `Mostrar valores` (linha 469)
- [x] `Ocultar valores` (linha 469)
- [x] `Atualizar` (linha 474)

### 4.2 Indicador de Privacidade
- [x] `•••••` (linha 549 - valores ocultos)

### 4.3 Mensagens de Erro
- [x] `Servidor temporariamente indisponível` (linha 124)
- [x] `Erro ao carregar dados: {erro}` (linha 125 - com interpolação)
- [x] `Tentar novamente` (linha 132)

### 4.4 Loading/Empty States
- [x] `Role não reconhecido` (linha 209)

---

## 5. ANÁLISE POR CATEGORIA

### Saudações e Mensagens Personalizadas (3)
1. `Olá, {nome}!`
2. `Suas atividades hoje`
3. `{count} agendamentos • {count} concluídos esta semana`

### Títulos de Métricas (12)
1. `Total de Ordens`
2. `Receita Total`
3. `Concluídas`
4. `Ticket Médio`
5. `Meus Serviços`
6. `Minha Receita`
7. `Esta Semana`
8. `Próximos`
9. `Em Andamento`
10. `Tipos de Serviço`
11. `Agendamentos de Hoje`
12. `Minha Agenda Semanal`

### Subtítulos e Descrições (7)
1. `{X}% de conclusão`
2. `Concluídos`
3. `Amanhã`
4. `Análise temporal`
5. `Por tipo de serviço`
6. `Status das ordens`
7. `Sem dados para exibir`

### Gráficos (2)
1. `Evolução da Receita`
2. `Distribuição por Status`
3. `Distribuição de Serviços`

### Dropdowns e Períodos (3)
1. `7d`, `15d`, `30d`

### Tipos de Serviço (3)
1. `Amassado`
2. `Granizo`
3. `Outros`

### Status (4)
1. `Em Andamento`
2. `Concluídas`
3. `Faturadas`
4. `Pend. Aprovação`

### Dias da Semana (7)
1. `Dom`, `Seg`, `Ter`, `Qua`, `Qui`, `Sex`, `Sáb`

### Períodos do Dia (3)
1. `Manhã`
2. `Tarde`
3. `Dia Inteiro`

### Tooltips e Botões (4)
1. `Mostrar valores`
2. `Ocultar valores`
3. `Atualizar`
4. `Tentar novamente`

### Mensagens de Erro e Estados Vazios (6)
1. `Servidor temporariamente indisponível`
2. `Erro ao carregar dados: {erro}`
3. `Role não reconhecido`
4. `Sem dados de receita`
5. `Nenhum agendamento esta semana`
6. `Cliente não definido`, `Local`, `Serviço` (fallbacks)

---

## 6. TEXTOS COM INTERPOLAÇÃO

### Variáveis Dinâmicas Identificadas:

1. **Nome do usuário:**
   - `Olá, {nome}!` → `dashboardGreeting(String name)`

2. **Contagens:**
   - `{count} agendamentos • {count} concluídos esta semana` → `dashboardTechnicianSummary(int schedules, int completed)`
   - `{X}% de conclusão` → `dashboardCompletionRate(int percentage)`

3. **Valores monetários:**
   - Já formatados por `_formatCurrency()` - não precisa tradução, só formatação

4. **Erros:**
   - `Erro ao carregar dados: {erro}` → `dashboardLoadError(String error)`

---

## 7. RESUMO ESTATÍSTICO

| Categoria | Quantidade |
|-----------|------------|
| **Total de textos únicos** | ~61 |
| **Textos simples (sem variáveis)** | ~54 |
| **Textos com interpolação** | ~7 |
| **Textos específicos Admin** | ~14 |
| **Textos específicos Technician** | ~18 |
| **Textos específicos Manager** | ~5 |
| **Textos compartilhados** | ~24 |

---

## 8. NOTAS TÉCNICAS

### Formatação Especial
- **Moeda:** Usar `Intl.NumberFormat` com locale (€)
- **Porcentagem:** `{value}%` - valor calculado
- **Datas:** Dias da semana podem usar `DateFormat.E()` do Intl
- **Períodos:** `morning`, `afternoon`, `full_day` - mapeamento necessário

### Reutilização de Chaves
- `Concluídas` aparece em múltiplos contextos (Admin/Manager)
- `Total de Ordens` aparece em Admin e Manager
- Tipos de serviço (`Amassado`, `Granizo`, `Outros`) já existem nos ARB
- Status já existem nos ARB (`statusInProgress`, etc.)

### Prioridade de Tradução
1. ✅ **Alta:** Métricas, saudações, títulos de gráficos
2. ✅ **Média:** Subtítulos, tooltips
3. ✅ **Baixa:** Fallbacks, mensagens de debug

---

## 9. PRÓXIMAS ETAPAS

1. ✅ Auditoria completa concluída
2. ⏳ Definir chaves de tradução em camelCase
3. ⏳ Adicionar traduções em PT/DE/ES aos arquivos .arb
4. ⏳ Implementar substituições no código
5. ⏳ Validar em todos os idiomas

**Status:** Auditoria concluída - 61 textos hardcoded identificados
