# Checklist de Validação i18n por Módulo

Este documento fornece um checklist padronizado para validar a tradução de cada módulo do app Flutter GSA.

## Template de Checklist

Use este template para cada módulo:

---

### Módulo: [NOME DO MÓDULO]

**Data de início:** ___/___/___  
**Data de conclusão:** ___/___/___  
**Responsável:** ___________  
**Arquivos afetados:** 
- [ ] Lista de arquivos .dart modificados

---

#### Fase 1: Auditoria 📋

- [ ] **Inventário completo de textos**
  - [ ] Títulos de telas
  - [ ] Subtítulos e cabeçalhos
  - [ ] Labels de campos
  - [ ] Placeholders de input
  - [ ] Botões e CTAs
  - [ ] Mensagens de validação
  - [ ] Mensagens de erro
  - [ ] Mensagens de sucesso
  - [ ] Tooltips e hints
  - [ ] Estados vazios (empty states)
  - [ ] Textos de diálogos
  - [ ] Snackbars e toasts
  - [ ] Textos dinâmicos (com variáveis)

- [ ] **Categorização por tipo**
  - [ ] Textos estáticos identificados
  - [ ] Textos dinâmicos identificados
  - [ ] Textos específicos por role identificados
  - [ ] Textos reutilizáveis identificados

- [ ] **Total de chaves estimadas:** ____

---

#### Fase 2: Definição de Chaves 🔑

- [ ] **Nomenclatura seguindo convenção camelCase**
  - [ ] Padrão `moduleSectionLabel` aplicado
  - [ ] Chaves por role nomeadas corretamente (`moduleRoleSection`)
  - [ ] Chaves compartilhadas reutilizadas (sem prefixo comum)
  - [ ] Sem conflitos de nomes

- [ ] **Documentação completa de placeholders**
  - [ ] Variáveis identificadas (`{name}`, `{count}`, etc.)
  - [ ] Metadata `@` com placeholders definida para cada variável
  - [ ] Tipos especificados (String, int, double, DateTime)
  - [ ] Métodos parametrizados gerados automaticamente

- [ ] **Lista de chaves criada:** ___

---

#### Fase 3: Tradução 🌍

##### Português (PT_BR)
- [ ] Todas as chaves adicionadas em `app_pt_BR.arb`
- [ ] Traduções revisadas para qualidade
- [ ] Formatação apropriada (números, datas, moedas)
- [ ] Placeholders corretos

##### Alemão (DE_DE)
- [ ] Todas as chaves adicionadas em `app_de_DE.arb`
- [ ] Traduções revisadas para qualidade
- [ ] Formatação apropriada
- [ ] Placeholders corretos

##### Espanhol (ES_ES)
- [ ] Todas as chaves adicionadas em `app_es_ES.arb`
- [ ] Traduções revisadas para qualidade
- [ ] Formatação apropriada
- [ ] Placeholders corretos

---

#### Fase 4: Implementação 💻

- [ ] **Substituição de textos hardcoded**
  - [ ] Todos os `Text('...')` substituídos
  - [ ] Todos os `String` literals substituídos
  - [ ] Import de `AppLocalizations` adicionado
  - [ ] Null-safety com `!` aplicado corretamente

- [ ] **Interpolação implementada corretamente**
  - [ ] Métodos parametrizados gerados usados (ex: `l10n.greeting(name)`)
  - [ ] **NUNCA** usar `.replaceAll()` manual - bypassa métodos gerados
  - [ ] Formatadores Intl aplicados quando apropriado (números, datas, moedas)
  - [ ] Pluralização ICU MessageFormat usada quando necessário

- [ ] **Tratamento de roles**
  - [ ] Lógica condicional por role implementada
  - [ ] Textos específicos exibidos conforme perfil

- [ ] **Build sem erros**
  - [ ] `flutter gen-l10n` executado com sucesso
  - [ ] Nenhum erro de compilação
  - [ ] Nenhum warning relacionado a i18n

---

#### Fase 5: Validação ✅

##### Testes Funcionais

**Português (PT_BR)**
- [ ] App iniciado em PT
- [ ] Todas as telas do módulo visitadas
- [ ] Todos os textos aparecem em português
- [ ] Nenhuma chave exposta (ex: "dashboardTitle" deve mostrar "Dashboard")
- [ ] Métodos parametrizados funcionando com variáveis
- [ ] Formatação de números/datas correta
- [ ] Layouts não quebram

**Alemão (DE_DE)**
- [ ] Idioma trocado para DE
- [ ] Todas as telas do módulo visitadas
- [ ] Todos os textos aparecem em alemão
- [ ] Nenhuma chave exposta
- [ ] Textos dinâmicos funcionando
- [ ] Formatação de números/datas correta
- [ ] Layouts não quebram (textos alemães são mais longos)

**Espanhol (ES_ES)**
- [ ] Idioma trocado para ES
- [ ] Todas as telas do módulo visitadas
- [ ] Todos os textos aparecem em espanhol
- [ ] Nenhuma chave exposta
- [ ] Textos dinâmicos funcionando
- [ ] Formatação de números/datas correta
- [ ] Layouts não quebram

##### Testes por Role

Se aplicável:

- [ ] **Administrator**
  - [ ] Textos específicos corretos
  - [ ] Funcionalidades exclusivas traduzidas

- [ ] **Technician**
  - [ ] Textos específicos corretos
  - [ ] Funcionalidades exclusivas traduzidas

- [ ] **Manager**
  - [ ] Textos específicos corretos
  - [ ] Funcionalidades exclusivas traduzidas

##### Testes de Edge Cases

- [ ] Textos muito longos não quebram layout
- [ ] Textos vazios tratados corretamente
- [ ] Fallbacks funcionando
- [ ] Pluralização (se aplicável) correta

---

#### Fase 6: Documentação 📝

- [ ] **Registro de chaves adicionadas**
  - [ ] Total de chaves: ___
  - [ ] Chaves novas listadas
  - [ ] Chaves reutilizadas listadas

- [ ] **Notas técnicas**
  - [ ] Decisões de design documentadas
  - [ ] Problemas encontrados e soluções registradas
  - [ ] Melhorias futuras anotadas

- [ ] **Atualização de documentação**
  - [ ] README atualizado se necessário
  - [ ] Convenções seguidas e documentadas

---

#### Aprovação Final ✓

- [ ] **Código revisado**
  - [ ] Nenhum texto hardcoded permanece
  - [ ] Código limpo e organizado
  - [ ] Comentários apropriados

- [ ] **Testes completos**
  - [ ] Todos os checkboxes de validação marcados
  - [ ] Screenshots/evidências coletadas (opcional)

- [ ] **Build production**
  - [ ] Build release testado
  - [ ] Nenhum erro em modo release
  - [ ] Performance aceitável

- [ ] **Módulo aprovado para produção:** ☐ SIM ☐ NÃO

**Observações finais:**
```
[Espaço para anotações]
```

---

## Status dos Módulos

### Sprint 0 - Preparação
- [x] Arquivo app_es_ES.arb criado
- [x] Convenções documentadas
- [x] Checklist criado

### Módulo 1: Dashboard
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 2: Login & Splash
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 3: Home/Navegação
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 4: Clientes
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 5: Ordens de Serviço
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 6: Orçamentos
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 7: Financeiro
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 8: Agendamento
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 9: Relatórios
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 10: Configurações
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Módulo 11: Componentes Compartilhados
- [ ] Auditoria
- [ ] Definição de chaves
- [ ] Tradução PT/DE/ES
- [ ] Implementação
- [ ] Validação
- [ ] Documentação
- [ ] **Status:** Pendente

### Validação Final
- [ ] Testes completos em PT/DE/ES
- [ ] Consistência verificada
- [ ] Performance validada
- [ ] Documentação completa
- [ ] **Status:** Pendente

---

## Métricas Gerais

| Métrica | Valor |
|---------|-------|
| Módulos totais | 11 |
| Módulos completados | 0 |
| Chaves totais estimadas | ~220 |
| Chaves adicionadas | 123 (existentes) |
| Chaves restantes | ~97 |
| Progresso geral | 0% |

**Última atualização:** [DATA]
