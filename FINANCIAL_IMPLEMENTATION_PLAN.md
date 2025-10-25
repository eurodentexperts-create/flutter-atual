# Plano de Implementação: Paridade Completa do Módulo Financeiro

**Data**: 25 de outubro de 2025  
**Objetivo**: Alcançar 100% de paridade entre Web e Flutter no módulo Financeiro  
**Requisito Crítico**: BD é de PRODUÇÃO - não apagar nada!

---

## 🎯 OVERVIEW

### Status
- **Atual**: 10% de paridade (apenas visualização básica)
- **Objetivo**: 100% de paridade completa
- **Complexidade**: MUITO ALTA
- **Tempo Estimado**: 12-16 horas de desenvolvimento

### Módulos a Implementar
1. ✅ Financial Records (upgrade de básico para completo)
2. ❌ Payment Management (criar do zero)
3. ❌ Invoices (criar do zero, admin only)

---

## 📋 FASE 1: FUNDAÇÃO (Prioridade CRÍTICA)

### Objetivos
Corrigir bugs, estabelecer base de código, adicionar traduções, criar estrutura de navegação

### Tarefas

#### ✅ 1.1 Corrigir Endpoint Bugado
- **Arquivo**: `flutter_app/lib/screens/financial_screen.dart`
- **Mudança**: `/api/financial` → `/api/finances/records`
- **Status**: ✅ CONCLUÍDO

#### 1.2 Criar/Atualizar Modelos
**Criar**: `flutter_app/lib/models/payment_request.dart`
```dart
class PaymentRequest {
  final int id;
  final int technicianId;
  final String? technicianName;
  final String serviceOrderIds; // "123,456,789"
  final double totalAmount;
  final String status; // pending/approved/invoiced/paid/rejected
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;
}
```

**Verificar/Atualizar**: `flutter_app/lib/models/invoice.dart`
- Garantir que tenha todos os campos da web
- Adicionar validações ATCUD se necessário

#### 1.3 Adicionar Traduções (PT/DE/ES)
**Arquivo**: `flutter_app/lib/utils/app_localizations.dart`

**Traduções Necessárias** (~100 chaves):

**Navegação e Títulos**:
```dart
// PT
'financial_records_title': 'Registros Financeiros',
'payment_management_title': 'Gestão de Pagamentos',
'invoices_title': 'Faturação',
'financial_overview': 'Visão Geral',
'financial_list': 'Listagem',
'financial_charts': 'Gráficos',

// DE
'financial_records_title': 'Finanzunterlagen',
'payment_management_title': 'Zahlungsverwaltung',
'invoices_title': 'Rechnungsstellung',
// ... (mais)

// ES
'financial_records_title': 'Registros Financieros',
'payment_management_title': 'Gestión de Pagos',
'invoices_title': 'Facturación',
// ... (mais)
```

**Tipos e Categorias**:
```dart
// Income/Expense
'type_income': 'Receita' / 'Einkommen' / 'Ingreso',
'type_expense': 'Despesa' / 'Ausgabe' / 'Gasto',

// 21 Categorias (PT/DE/ES cada)
'category_bonus': 'Bônus' / 'Bonus' / 'Bonificación',
'category_salary': 'Salário' / 'Gehalt' / 'Salario',
'category_fuel': 'Combustível' / 'Kraftstoff' / 'Combustible',
// ... (mais 18 categorias)
```

**Estatísticas**:
```dart
'total_revenue': 'Receita Total' / 'Gesamteinnahmen' / 'Ingresos Totales',
'total_expenses': 'Despesas Totais' / 'Gesamtausgaben' / 'Gastos Totales',
'net_income': 'Lucro Líquido' / 'Nettogewinn' / 'Beneficio Neto',
'balance': 'Saldo' / 'Guthaben' / 'Saldo',
```

**Ações**:
```dart
'create_record': 'Criar Registro' / 'Datensatz erstellen' / 'Crear Registro',
'approve_payment': 'Aprovar' / 'Genehmigen' / 'Aprobar',
'reject_payment': 'Rejeitar' / 'Ablehnen' / 'Rechazar',
'issue_invoice': 'Emitir Fatura' / 'Rechnung ausstellen' / 'Emitir Factura',
'export_saft': 'Exportar SAF-T' / 'SAF-T exportieren' / 'Exportar SAF-T',
```

**Mensagens**:
```dart
'record_created_success': 'Registro criado com sucesso',
'payment_approved_success': 'Pagamento aprovado com sucesso',
'invoice_issued_success': 'Fatura emitida com sucesso',
'load_error': 'Erro ao carregar dados',
// ... (mais)
```

#### 1.4 Criar Estrutura de Navegação
**Arquivo**: `flutter_app/lib/screens/financial_module_screen.dart` (NOVO)

```dart
class FinancialModuleScreen extends StatefulWidget {
  @override
  State<FinancialModuleScreen> createState() => _FinancialModuleScreenState();
}

class _FinancialModuleScreenState extends State<FinancialModuleScreen> {
  int _selectedIndex = 0;
  final _user = // get from provider

  List<Widget> _screens = [
    FinancialRecordsScreen(),
    PaymentManagementScreen(),
    if (_user?.role == 'administrator') InvoicesScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _screens[_selectedIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: (index) => setState(() => _selectedIndex = index),
        items: [
          BottomNavigationBarItem(
            icon: Icon(Icons.account_balance_wallet),
            label: loc.translate('financial_records_title'),
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.payment),
            label: loc.translate('payment_management_title'),
          ),
          if (_user?.role == 'administrator')
            BottomNavigationBarItem(
              icon: Icon(Icons.receipt),
              label: loc.translate('invoices_title'),
            ),
        ],
      ),
    );
  }
}
```

**Atualizar**: `flutter_app/lib/screens/home_screen.dart`
- Mudar navegação do FinancialScreen para FinancialModuleScreen

---

## 📋 FASE 2: FINANCIAL RECORDS (Upgrade)

### Objetivos
Transformar a tela básica em um módulo completo com todas as funcionalidades do Web

### 2.1 Implementar Criação de Registro

**Arquivo**: `flutter_app/lib/screens/financial_records_screen.dart`

**Substituir FAB vazio**:
```dart
FloatingActionButton(
  onPressed: () => _showCreateRecordDialog(),
  child: const Icon(Icons.add),
)
```

**Dialog de Criação**:
```dart
Future<void> _showCreateRecordDialog() async {
  await showDialog(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(loc.translate('create_record')),
      content: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              // Type (Income/Expense)
              DropdownButtonFormField<String>(
                items: [
                  DropdownMenuItem(value: 'income', child: Text(loc.translate('type_income'))),
                  DropdownMenuItem(value: 'expense', child: Text(loc.translate('type_expense'))),
                ],
                onChanged: (value) => setState(() => _selectedType = value),
              ),
              
              // Amount
              TextFormField(
                decoration: InputDecoration(labelText: loc.translate('amount')),
                keyboardType: TextInputType.number,
                validator: (value) => value == null || double.tryParse(value) == null ? 'Invalid' : null,
              ),
              
              // Description
              TextFormField(
                decoration: InputDecoration(labelText: loc.translate('description')),
                maxLines: 3,
              ),
              
              // Category (21 categorias)
              DropdownButtonFormField<String>(
                decoration: InputDecoration(labelText: loc.translate('category')),
                items: _getCategoryItems(),
                onChanged: (value) => setState(() => _selectedCategory = value),
              ),
              
              // Date
              InkWell(
                onTap: () => _selectDate(),
                child: InputDecorator(
                  decoration: InputDecoration(labelText: loc.translate('date')),
                  child: Text(DateFormat('dd/MM/yyyy').format(_selectedDate)),
                ),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: Text(loc.translate('cancel'))),
        ElevatedButton(
          onPressed: _createRecord,
          child: Text(loc.translate('save')),
        ),
      ],
    ),
  );
}
```

**Mutation**:
```dart
Future<void> _createRecord() async {
  if (!_formKey.currentState!.validate()) return;
  
  try {
    final response = await ApiService.post('/api/finances/records', {
      'type': _selectedType,
      'amount': double.parse(_amountController.text),
      'description': _descriptionController.text,
      'category': _selectedCategory,
      'date': _selectedDate.toIso8601String(),
    });
    
    if (response.statusCode == 200) {
      Navigator.pop(context);
      _loadRecords(); // Refresh
      FlutterToast.showToast(msg: loc.translate('record_created_success'));
    }
  } catch (e) {
    FlutterToast.showToast(msg: loc.translate('create_error'));
  }
}
```

### 2.2 Adicionar Filtros Avançados

**Estado de Filtros**:
```dart
class FilterState {
  String type; // all/income/expense
  String period; // all/today/week/month/year/custom
  String category; // all ou categoria específica
  String technician; // all ou ID
  String client; // all ou ID
  double? minValue;
  double? maxValue;
  String searchText;
  DateTime? startDate;
  DateTime? endDate;
}
```

**UI de Filtros** (Sheet/Dialog expansível):
```dart
void _showFilters() {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (context) => DraggableScrollableSheet(
      expand: false,
      builder: (context, scrollController) => ListView(
        controller: scrollController,
        children: [
          // Type chips
          Wrap(
            children: [
              FilterChip(label: Text(loc.translate('all')), selected: _filters.type == 'all', onSelected: ...),
              FilterChip(label: Text(loc.translate('type_income')), selected: _filters.type == 'income', onSelected: ...),
              FilterChip(label: Text(loc.translate('type_expense')), selected: _filters.type == 'expense', onSelected: ...),
            ],
          ),
          
          // Period
          DropdownButtonFormField<String>(
            value: _filters.period,
            items: [
              DropdownMenuItem(value: 'all', child: Text(loc.translate('period_all'))),
              DropdownMenuItem(value: 'today', child: Text(loc.translate('period_today'))),
              DropdownMenuItem(value: 'week', child: Text(loc.translate('period_week'))),
              DropdownMenuItem(value: 'month', child: Text(loc.translate('period_month'))),
              DropdownMenuItem(value: 'year', child: Text(loc.translate('period_year'))),
              DropdownMenuItem(value: 'custom', child: Text(loc.translate('period_custom'))),
            ],
            onChanged: (value) => setState(() => _filters.period = value!),
          ),
          
          // Category dropdown
          // Technician dropdown (admin only)
          // Client dropdown
          // Value range sliders
          // Date range pickers (if custom period)
        ],
      ),
    ),
  );
}
```

**Aplicar Filtros** (client-side):
```dart
List<FinancialRecord> get _filteredRecords {
  var records = _allRecords;
  
  // Type
  if (_filters.type != 'all') {
    records = records.where((r) => r.type == _filters.type).toList();
  }
  
  // Period
  if (_filters.period == 'today') {
    final today = DateTime.now();
    records = records.where((r) => 
      r.date.year == today.year && r.date.month == today.month && r.date.day == today.day
    ).toList();
  }
  // ... (outros períodos)
  
  // Category
  if (_filters.category != 'all') {
    records = records.where((r) => r.category == _filters.category).toList();
  }
  
  // Value range
  if (_filters.minValue != null) {
    records = records.where((r) => r.amount >= _filters.minValue!).toList();
  }
  
  // Search text
  if (_filters.searchText.isNotEmpty) {
    records = records.where((r) => 
      r.description.toLowerCase().contains(_filters.searchText.toLowerCase())
    ).toList();
  }
  
  return records;
}
```

### 2.3 Implementar Gráficos

**Package**: Adicionar `fl_chart: ^0.66.0` ao `pubspec.yaml`

**Tabs**:
```dart
TabBar(
  tabs: [
    Tab(text: loc.translate('financial_overview')),
    Tab(text: loc.translate('financial_list')),
    Tab(text: loc.translate('financial_charts')),
  ],
)
```

**Overview Tab**:
- Card de resumo (receitas, despesas, saldo)
- Mini gráficos inline

**Charts Tab**:
```dart
// Line Chart - Evolução temporal
LineChart(
  LineChartData(
    lineBarsData: [
      LineChartBarData(
        spots: _getTimeSeriesData('income'),
        isCurved: true,
        color: Colors.green,
      ),
      LineChartBarData(
        spots: _getTimeSeriesData('expense'),
        isCurved: true,
        color: Colors.red,
      ),
    ],
  ),
),

// Bar Chart - Por categoria
BarChart(
  BarChartData(
    barGroups: _getCategoryData(),
  ),
),

// Pie Chart - Distribuição
PieChart(
  PieChartData(
    sections: [
      PieChartSectionData(
        value: totalIncome,
        title: loc.translate('type_income'),
        color: Colors.green,
      ),
      PieChartSectionData(
        value: totalExpenses,
        title: loc.translate('type_expense'),
        color: Colors.red,
      ),
    ],
  ),
),
```

### 2.4 Modo Privacidade e Paginação

**Modo Privacidade**:
```dart
bool _privacyMode = false;

String formatValue(double value) {
  if (_privacyMode) return '€ ****';
  return '€ ${value.toStringAsFixed(2)}';
}

// Toggle button no AppBar
IconButton(
  icon: Icon(_privacyMode ? Icons.visibility_off : Icons.visibility),
  onPressed: () => setState(() => _privacyMode = !_privacyMode),
)
```

**Paginação**:
```dart
int _currentPage = 0;
final int _itemsPerPage = 20;

List<FinancialRecord> get _paginatedRecords {
  final start = _currentPage * _itemsPerPage;
  final end = start + _itemsPerPage;
  return _filteredRecords.sublist(
    start,
    end > _filteredRecords.length ? _filteredRecords.length : end,
  );
}

// Footer com controles de paginação
Row(
  mainAxisAlignment: MainAxisAlignment.center,
  children: [
    IconButton(
      icon: Icon(Icons.chevron_left),
      onPressed: _currentPage > 0 ? () => setState(() => _currentPage--) : null,
    ),
    Text('${_currentPage + 1} / ${(_filteredRecords.length / _itemsPerPage).ceil()}'),
    IconButton(
      icon: Icon(Icons.chevron_right),
      onPressed: (_currentPage + 1) * _itemsPerPage < _filteredRecords.length
        ? () => setState(() => _currentPage++)
        : null,
    ),
  ],
)
```

---

## 📋 FASE 3: PAYMENT MANAGEMENT (Novo)

### Objetivos
Criar módulo completo de gestão de solicitações de pagamento

### Estrutura
**Arquivo**: `flutter_app/lib/screens/payment_management_screen.dart` (NOVO)

### Funcionalidades

#### 3.1 Lista de Solicitações
```dart
class PaymentManagementScreen extends StatefulWidget {
  @override
  State<PaymentManagementScreen> createState() => _PaymentManagementScreenState();
}

class _PaymentManagementScreenState extends State<PaymentManagementScreen> {
  List<PaymentRequest> _requests = [];
  String _statusFilter = 'all';
  
  @override
  void initState() {
    super.initState();
    _loadRequests();
  }
  
  Future<void> _loadRequests() async {
    final response = await ApiService.get('/api/payment-requests');
    final data = ApiService.handleResponse(response) as List;
    setState(() {
      _requests = data.map((json) => PaymentRequest.fromJson(json)).toList();
    });
  }
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(loc.translate('payment_management_title')),
        actions: [
          // Filtros
          PopupMenuButton<String>(
            onSelected: (value) => setState(() => _statusFilter = value),
            itemBuilder: (context) => [
              PopupMenuItem(value: 'all', child: Text(loc.translate('status_all'))),
              PopupMenuItem(value: 'pending', child: Text(loc.translate('status_pending'))),
              PopupMenuItem(value: 'approved', child: Text(loc.translate('status_approved'))),
              PopupMenuItem(value: 'invoiced', child: Text(loc.translate('status_invoiced'))),
              PopupMenuItem(value: 'paid', child: Text(loc.translate('status_paid'))),
              PopupMenuItem(value: 'rejected', child: Text(loc.translate('status_rejected'))),
            ],
          ),
        ],
      ),
      body: Column(
        children: [
          // Estatísticas
          _buildStatsCards(),
          
          // Lista
          Expanded(child: _buildRequestsList()),
        ],
      ),
      floatingActionButton: _user?.role == 'technician' 
        ? FloatingActionButton(
            onPressed: _showCreateRequestDialog,
            child: Icon(Icons.add),
          )
        : null,
    );
  }
}
```

#### 3.2 Criar Solicitação (Técnicos)
```dart
Future<void> _showCreateRequestDialog() async {
  // Buscar OSs aprovadas
  final response = await ApiService.get('/api/service-orders?status=approved&technicianId=${_user!.id}');
  final serviceOrders = ApiService.handleResponse(response) as List;
  
  List<int> selectedIds = [];
  
  await showDialog(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(loc.translate('create_payment_request')),
      content: SingleChildScrollView(
        child: Column(
          children: [
            Text(loc.translate('select_service_orders')),
            ...serviceOrders.map((so) => CheckboxListTile(
              title: Text('OS #${so['id']} - €${so['adminValue']}'),
              subtitle: Text(so['client']['name']),
              value: selectedIds.contains(so['id']),
              onChanged: (checked) {
                setState(() {
                  if (checked!) selectedIds.add(so['id']);
                  else selectedIds.remove(so['id']);
                });
              },
            )),
            
            // Total
            Text('Total: €${_calculateTotal(selectedIds, serviceOrders)}'),
            
            // Notes
            TextFormField(
              decoration: InputDecoration(labelText: loc.translate('notes_optional')),
              maxLines: 3,
            ),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: Text(loc.translate('cancel'))),
        ElevatedButton(onPressed: () => _createRequest(selectedIds), child: Text(loc.translate('create'))),
      ],
    ),
  );
}

Future<void> _createRequest(List<int> orderIds) async {
  final response = await ApiService.post('/api/payment-requests', {
    'serviceOrderIds': orderIds.join(','),
    'notes': _notesController.text,
  });
  
  if (response.statusCode == 200) {
    Navigator.pop(context);
    _loadRequests();
    FlutterToast.showToast(msg: loc.translate('request_created_success'));
  }
}
```

#### 3.3 Ações de Admin (Aprovar/Rejeitar/Faturar/Pagar)
```dart
Widget _buildRequestCard(PaymentRequest request) {
  return Card(
    child: ListTile(
      title: Text('${request.technicianName} - €${request.totalAmount.toStringAsFixed(2)}'),
      subtitle: Text(loc.translate('status_${request.status}')),
      trailing: _user?.role == 'administrator' 
        ? PopupMenuButton(
            itemBuilder: (context) => [
              if (request.status == 'pending')
                PopupMenuItem(
                  child: Text(loc.translate('approve_payment')),
                  onTap: () => _approveRequest(request.id),
                ),
              if (request.status == 'pending')
                PopupMenuItem(
                  child: Text(loc.translate('reject_payment')),
                  onTap: () => _rejectRequest(request.id),
                ),
              if (request.status == 'approved')
                PopupMenuItem(
                  child: Text(loc.translate('invoice_payment')),
                  onTap: () => _invoiceRequest(request.id),
                ),
              if (request.status == 'invoiced')
                PopupMenuItem(
                  child: Text(loc.translate('mark_as_paid')),
                  onTap: () => _payRequest(request.id),
                ),
            ],
          )
        : null,
      onTap: () => _showRequestDetails(request),
    ),
  );
}

Future<void> _approveRequest(int id) async {
  final response = await ApiService.put('/api/payment-requests/$id/approve', {});
  if (response.statusCode == 200) {
    _loadRequests();
    FlutterToast.showToast(msg: loc.translate('payment_approved_success'));
  }
}
```

---

## 📋 FASE 4: INVOICES (Novo, Admin Only)

### Objetivos
Criar módulo completo de gestão de faturas

### Estrutura
**Arquivo**: `flutter_app/lib/screens/invoices_screen.dart` (NOVO ou usar existente)

### Funcionalidades

#### 4.1 Lista de Faturas
```dart
class InvoicesScreen extends StatefulWidget {
  @override
  State<InvoicesScreen> createState() => _InvoicesScreenState();
}

class _InvoicesScreenState extends State<InvoicesScreen> {
  List<Invoice> _invoices = [];
  String _statusFilter = 'all';
  
  Future<void> _loadInvoices() async {
    final response = await ApiService.get('/api/invoices');
    final data = ApiService.handleResponse(response) as List;
    setState(() {
      _invoices = data.map((json) => Invoice.fromJson(json)).toList();
    });
  }
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(loc.translate('invoices_title')),
        actions: [
          // Export SAF-T
          IconButton(
            icon: Icon(Icons.download),
            onPressed: _exportSAFT,
          ),
        ],
      ),
      body: ListView.builder(
        itemCount: _filteredInvoices.length,
        itemBuilder: (context, index) => _buildInvoiceCard(_filteredInvoices[index]),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _showCreateInvoiceDialog,
        child: Icon(Icons.add),
      ),
    );
  }
}
```

#### 4.2 Criar Fatura
```dart
Future<void> _showCreateInvoiceDialog() async {
  // Buscar OSs aprovadas
  final response = await ApiService.get('/api/invoices/service-orders/approved');
  final serviceOrders = ApiService.handleResponse(response) as List;
  
  // Dialog similar ao Payment Request
  // Selecionar OSs, gestor, série, calcular IVA, etc
  
  final invoiceResponse = await ApiService.post('/api/invoices/create-from-service-orders', {
    'serviceOrderIds': selectedIds,
    'managerId': selectedManager,
    'serie': selectedSerie,
    'vatRate': vatRate,
    'notes': notes,
  });
  
  if (invoiceResponse.statusCode == 200) {
    _loadInvoices();
    FlutterToast.showToast(msg: loc.translate('invoice_created_success'));
  }
}
```

#### 4.3 Ações (Editar/Emitir/Pagar/Cancelar)
```dart
Widget _buildInvoiceCard(Invoice invoice) {
  return Card(
    child: ListTile(
      title: Text(invoice.invoiceNumber),
      subtitle: Text('€${invoice.total.toStringAsFixed(2)} - ${loc.translate('status_${invoice.status}')}'),
      trailing: PopupMenuButton(
        itemBuilder: (context) => [
          if (invoice.status == 'draft')
            PopupMenuItem(child: Text(loc.translate('edit_invoice')), onTap: () => _editInvoice(invoice)),
          if (invoice.status == 'draft')
            PopupMenuItem(child: Text(loc.translate('issue_invoice')), onTap: () => _issueInvoice(invoice.id)),
          if (invoice.status == 'issued')
            PopupMenuItem(child: Text(loc.translate('mark_as_paid')), onTap: () => _payInvoice(invoice.id)),
          PopupMenuItem(child: Text(loc.translate('download_pdf')), onTap: () => _downloadPDF(invoice.id)),
          if (invoice.status != 'cancelled')
            PopupMenuItem(child: Text(loc.translate('cancel_invoice')), onTap: () => _cancelInvoice(invoice.id)),
        ],
      ),
      onTap: () => _showInvoiceDetails(invoice),
    ),
  );
}
```

#### 4.4 Gerar PDF
```dart
Future<void> _downloadPDF(int id) async {
  try {
    final response = await ApiService.get('/api/invoices/$id/pdf');
    
    // Salvar PDF
    final bytes = response.bodyBytes;
    final dir = await getApplicationDocumentsDirectory();
    final file = File('${dir.path}/invoice_$id.pdf');
    await file.writeAsBytes(bytes);
    
    // Abrir PDF
    OpenFile.open(file.path);
    
    FlutterToast.showToast(msg: loc.translate('pdf_downloaded'));
  } catch (e) {
    FlutterToast.showToast(msg: loc.translate('download_error'));
  }
}
```

#### 4.5 Exportar SAF-T
```dart
Future<void> _exportSAFT() async {
  final response = await ApiService.get('/api/invoices/export/saft');
  
  final bytes = response.bodyBytes;
  final dir = await getApplicationDocumentsDirectory();
  final file = File('${dir.path}/saft_${DateTime.now().millisecondsSinceEpoch}.xml');
  await file.writeAsBytes(bytes);
  
  Share.shareFiles([file.path], text: 'SAF-T Export');
  
  FlutterToast.showToast(msg: loc.translate('saft_exported'));
}
```

---

## 📋 FASE 5: QA E VALIDAÇÃO

### Checklist de Paridade

#### Financial Records
- [ ] Resumo (receitas, despesas, saldo) ✅
- [ ] Criar registro ✅
- [ ] Editar/deletar registro
- [ ] Filtros avançados (10 tipos)
- [ ] Gráficos (Line/Bar/Pie)
- [ ] Tabs (Overview/List/Charts)
- [ ] Modo privacidade
- [ ] Paginação
- [ ] i18n PT/DE/ES
- [ ] Pull-to-refresh

#### Payment Management
- [ ] Lista de solicitações
- [ ] Criar solicitação (técnico)
- [ ] Aprovar (admin)
- [ ] Rejeitar (admin)
- [ ] Faturar (admin)
- [ ] Marcar como pago (admin)
- [ ] Estatísticas
- [ ] Filtros
- [ ] i18n PT/DE/ES

#### Invoices
- [ ] Lista de faturas
- [ ] Criar fatura
- [ ] Editar fatura (draft)
- [ ] Emitir fatura
- [ ] Marcar como pago
- [ ] Cancelar fatura
- [ ] Criar nota de crédito
- [ ] Gerar PDF
- [ ] Exportar SAF-T
- [ ] Filtros
- [ ] Validações ATCUD
- [ ] i18n PT/DE/ES

### Testes

#### Fumaça (Smoke Tests)
1. ✅ Abrir módulo financeiro
2. ✅ Navegar entre 3 tabs
3. ✅ Criar registro financeiro
4. ✅ Aplicar filtros
5. ✅ Visualizar gráficos
6. ✅ Criar solicitação de pagamento (técnico)
7. ✅ Aprovar solicitação (admin)
8. ✅ Criar fatura (admin)
9. ✅ Gerar PDF de fatura
10. ✅ Exportar SAF-T

#### i18n
1. ✅ Mudar idioma para DE - verificar todas as telas
2. ✅ Mudar idioma para ES - verificar todas as telas
3. ✅ Mudar idioma para PT - verificar todas as telas

#### Performance
1. ✅ Lista com 1000+ registros - paginação funciona?
2. ✅ Filtros em 1000+ registros - performance aceitável?
3. ✅ Gráficos com muitos dados - renderiza suavemente?

---

## ⚠️ RISCOS E MITIGAÇÕES

### Risco 1: BD de Produção
**Mitigação**: 
- Testar TODAS as queries em ambiente local primeiro
- Usar APENAS SELECT para inspeção
- Validar payloads antes de POST/PUT/DELETE
- Implementar confirmações para ações destrutivas

### Risco 2: Endpoints Diferentes
**Mitigação**:
- Documentar todos os endpoints usados
- Testar cada endpoint antes de implementar UI
- Criar mapeamento Web↔Flutter

### Risco 3: Complexidade de Gráficos
**Mitigação**:
- Usar package `fl_chart` (bem documentado)
- Começar com gráficos simples
- Otimizar dados antes de renderizar

### Risco 4: PDF/SAF-T em Mobile
**Mitigação**:
- Usar packages: `open_file`, `path_provider`, `share_plus`
- Testar download e abertura de PDFs
- Validar formato SAF-T antes de exportar

### Risco 5: Traduções Incompletas
**Mitigação**:
- Criar checklist de todas as chaves
- Validar cada idioma antes de finalizar
- Usar fallbacks para chaves faltantes

---

## 📦 DEPENDÊNCIAS NECESSÁRIAS

### Packages a Adicionar
```yaml
dependencies:
  fl_chart: ^0.66.0  # Gráficos
  open_file: ^3.3.2  # Abrir PDFs
  path_provider: ^2.1.1  # Diretórios do sistema
  share_plus: ^7.2.1  # Compartilhar arquivos
```

---

## 🎯 ORDEM DE EXECUÇÃO RECOMENDADA

1. ✅ FASE 1.1: Corrigir endpoint (CONCLUÍDO)
2. ⏳ FASE 1.2: Modelos
3. ⏳ FASE 1.3: Traduções (pode rodar em paralelo)
4. ⏳ FASE 1.4: Navegação
5. ⏳ FASE 2.1-2.4: Financial Records completo
6. ⏳ FASE 3: Payment Management
7. ⏳ FASE 4: Invoices
8. ⏳ FASE 5: QA e validação

---

## ⏱️ ESTIMATIVAS DE TEMPO

| Fase | Tempo |
|------|-------|
| FASE 1 (Fundação) | 2-3h |
| FASE 2 (Financial Records) | 4-5h |
| FASE 3 (Payment Management) | 3-4h |
| FASE 4 (Invoices) | 4-5h |
| FASE 5 (QA) | 1-2h |
| **TOTAL** | **14-19h** |

---

## ✅ CONCLUSÃO

Este plano cobre 100% da paridade necessária entre Web e Flutter para o módulo Financeiro. A implementação é complexa mas factível, seguindo a mesma estratégia usada para Scheduling.

**Próximo Passo**: Executar FASE 1 completa antes de avançar.
