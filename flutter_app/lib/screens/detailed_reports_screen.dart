import 'dart:io';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:excel/excel.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:path_provider/path_provider.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../services/api_service.dart';
import '../models/service_order.dart';
import '../models/financial_record.dart';
import '../models/client.dart';
import '../models/user.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../widgets/skeleton_loading.dart';

class DetailedReportsScreen extends StatefulWidget {
  const DetailedReportsScreen({Key? key}) : super(key: key);

  @override
  State<DetailedReportsScreen> createState() => _DetailedReportsScreenState();
}

class _DetailedReportsScreenState extends State<DetailedReportsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  
  bool _isLoading = false;
  bool _isExporting = false;
  String? _errorMessage;
  
  DateTime? _startDate;
  DateTime? _endDate;
  List<int> _selectedTechnicianIds = [];
  List<int> _selectedClientIds = [];
  List<String> _selectedServiceTypes = [];
  List<String> _selectedStatuses = [];
  double? _minValue;
  double? _maxValue;
  
  List<ServiceOrder> _serviceOrders = [];
  List<FinancialRecord> _financialRecords = [];
  List<Client> _clients = [];
  List<User> _technicians = [];
  
  Map<int, Client> _clientsMap = {};
  Map<int, int> _clientOrderCount = {};
  Map<int, double> _clientTotalValue = {};
  Map<int, DateTime?> _clientLastOrder = {};
  
  int _currentPage = 0;
  final int _itemsPerPage = 20;

  List<String> get _serviceTypes {
    final loc = AppLocalizations.of(context)!;
    return [loc.serviceTypeAmassado, loc.serviceTypeGranizo, loc.serviceTypeOutros];
  }

  List<String> get _statuses {
    final loc = AppLocalizations.of(context)!;
    return [
      loc.statusPending,
      loc.statusInProgress,
      loc.statusPendingApproval,
      loc.statusApproved,
      loc.statusCompleted,
      loc.statusCancelled,
      loc.statusInvoiced,
      loc.statusPaid,
    ];
  }

  String _mapLocalizedToPortugueseServiceType(String localizedType) {
    final loc = AppLocalizations.of(context)!;
    if (localizedType == loc.serviceTypeAmassado) return 'Amassado';
    if (localizedType == loc.serviceTypeGranizo) return 'Granizo';
    if (localizedType == loc.serviceTypeOutros) return 'Outros';
    return localizedType;
  }

  String _mapLocalizedToInternalStatus(String localizedStatus) {
    final loc = AppLocalizations.of(context)!;
    if (localizedStatus == loc.statusPending) return 'pending';
    if (localizedStatus == loc.statusInProgress) return 'in_progress';
    if (localizedStatus == loc.statusPendingApproval) return 'pending_approval';
    if (localizedStatus == loc.statusApproved) return 'approved';
    if (localizedStatus == loc.statusCompleted) return 'completed';
    if (localizedStatus == loc.statusCancelled) return 'cancelled';
    if (localizedStatus == loc.statusInvoiced) return 'invoiced';
    if (localizedStatus == loc.statusPaid) return 'paid';
    return localizedStatus;
  }

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _tabController.addListener(() {
      if (!_tabController.indexIsChanging) {
        setState(() {
          _currentPage = 0;
        });
      }
    });
    _loadInitialData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadInitialData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      await Future.wait([
        _loadClients(),
        _loadTechnicians(),
        _loadServiceOrders(),
        _loadFinancialRecords(),
      ]);
      _aggregateClientData();
    } catch (e) {
      setState(() {
        _errorMessage = e.toString();
      });
    } finally {
      setState(() {
        _isLoading = false;
      });
    }
  }

  Future<void> _loadClients() async {
    try {
      final response = await ApiService.get('/api/clients');
      final data = ApiService.handleResponse(response);
      final list = ApiService.extractList(data);
      
      setState(() {
        _clients = list.map((json) => Client.fromJson(json)).toList();
        _clientsMap = {for (var client in _clients) client.id: client};
      });
    } catch (e) {
      debugPrint('Error loading clients: $e');
    }
  }

  Future<void> _loadTechnicians() async {
    try {
      final response = await ApiService.get('/api/users');
      final data = ApiService.handleResponse(response);
      final list = ApiService.extractList(data);
      
      setState(() {
        _technicians = list
            .map((json) => User.fromJson(json))
            .where((user) => user.isTechnician || user.isManager)
            .toList();
      });
    } catch (e) {
      debugPrint('Error loading technicians: $e');
    }
  }

  Future<void> _loadServiceOrders() async {
    try {
      final response = await ApiService.get('/api/service-orders');
      final data = ApiService.handleResponse(response);
      final list = ApiService.extractList(data);
      
      setState(() {
        _serviceOrders = list.map((json) => ServiceOrder.fromJson(json)).toList();
      });
    } catch (e) {
      debugPrint('Error loading service orders: $e');
      rethrow;
    }
  }

  Future<void> _loadFinancialRecords() async {
    try {
      final response = await ApiService.get('/api/finances/records');
      final data = ApiService.handleResponse(response);
      final list = ApiService.extractList(data);
      
      setState(() {
        _financialRecords = list.map((json) => FinancialRecord.fromJson(json)).toList();
      });
    } catch (e) {
      debugPrint('Error loading financial records: $e');
    }
  }

  void _aggregateClientData() {
    _clientOrderCount.clear();
    _clientTotalValue.clear();
    _clientLastOrder.clear();

    for (var order in _serviceOrders) {
      _clientOrderCount[order.clientId] = (_clientOrderCount[order.clientId] ?? 0) + 1;
      _clientTotalValue[order.clientId] = (_clientTotalValue[order.clientId] ?? 0) + 
          (order.serviceValue ?? 0) + order.adminValue;
      
      final lastOrder = _clientLastOrder[order.clientId];
      if (lastOrder == null || order.date.isAfter(lastOrder)) {
        _clientLastOrder[order.clientId] = order.date;
      }
    }
  }

  List<ServiceOrder> get _filteredServiceOrders {
    return _serviceOrders.where((order) {
      if (_startDate != null && order.date.isBefore(_startDate!)) return false;
      if (_endDate != null && order.date.isAfter(_endDate!.add(const Duration(days: 1)))) return false;
      
      if (_selectedTechnicianIds.isNotEmpty && !_selectedTechnicianIds.contains(order.technicianId)) {
        return false;
      }
      
      if (_selectedClientIds.isNotEmpty && !_selectedClientIds.contains(order.clientId)) {
        return false;
      }
      
      if (_selectedServiceTypes.isNotEmpty) {
        final mappedServiceTypes = _selectedServiceTypes
            .map((t) => _mapLocalizedToPortugueseServiceType(t))
            .toList();
        if (!mappedServiceTypes.contains(order.serviceType)) return false;
      }
      
      if (_selectedStatuses.isNotEmpty) {
        final mappedStatuses = _selectedStatuses
            .map((s) => _mapLocalizedToInternalStatus(s))
            .toList();
        if (!mappedStatuses.contains(order.status)) return false;
      }
      
      final totalValue = (order.serviceValue ?? 0) + order.adminValue;
      if (_minValue != null && totalValue < _minValue!) return false;
      if (_maxValue != null && totalValue > _maxValue!) return false;
      
      return true;
    }).toList();
  }

  List<FinancialRecord> get _filteredFinancialRecords {
    return _financialRecords.where((record) {
      if (_startDate != null && record.date.isBefore(_startDate!)) return false;
      if (_endDate != null && record.date.isAfter(_endDate!.add(const Duration(days: 1)))) return false;
      
      if (_minValue != null && record.amount < _minValue!) return false;
      if (_maxValue != null && record.amount > _maxValue!) return false;
      
      return true;
    }).toList();
  }

  List<Client> get _filteredClients {
    final filteredOrders = _filteredServiceOrders;
    final clientIds = filteredOrders.map((o) => o.clientId).toSet();
    
    return _clients.where((client) {
      if (_selectedClientIds.isNotEmpty && !_selectedClientIds.contains(client.id)) {
        return false;
      }
      return clientIds.contains(client.id);
    }).toList();
  }

  void _applyFilters() {
    setState(() {
      _currentPage = 0;
    });
  }

  void _resetFilters() {
    setState(() {
      _startDate = null;
      _endDate = null;
      _selectedTechnicianIds.clear();
      _selectedClientIds.clear();
      _selectedServiceTypes.clear();
      _selectedStatuses.clear();
      _minValue = null;
      _maxValue = null;
      _currentPage = 0;
    });
  }

  void _showFiltersDialog() {
    final loc = AppLocalizations.of(context);
    
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => DraggableScrollableSheet(
        initialChildSize: 0.75,
        maxChildSize: 0.9,
        minChildSize: 0.5,
        expand: false,
        builder: (context, scrollController) => Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
          ),
          child: Column(
            children: [
              Container(
                padding: AppSpacing.paddingMd,
                decoration: BoxDecoration(
                  color: AppColors.primary.withOpacity(0.1),
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
                ),
                child: Row(
                  children: [
                    Icon(Icons.filter_list, color: AppColors.primary),
                    AppSpacing.hGapSm,
                    Text(
                      loc?.advancedFilters ?? 'Filtros Avançados',
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                    const Spacer(),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: AppSpacing.paddingMd,
                  children: [
                    _buildDateRangePicker(),
                    AppSpacing.vGapMd,
                    _buildTechniciansMultiSelect(),
                    AppSpacing.vGapMd,
                    _buildClientsMultiSelect(),
                    AppSpacing.vGapMd,
                    _buildServiceTypesMultiSelect(),
                    AppSpacing.vGapMd,
                    _buildStatusMultiSelect(),
                    AppSpacing.vGapMd,
                    _buildValueRangeInputs(),
                    AppSpacing.vGapLg,
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () {
                              _resetFilters();
                              Navigator.pop(context);
                            },
                            icon: const Icon(Icons.clear),
                            label: Text(loc?.resetFilters ?? 'Limpar'),
                            style: OutlinedButton.styleFrom(
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () {
                              Navigator.pop(context);
                              _applyFilters();
                            },
                            icon: const Icon(Icons.check),
                            label: Text(loc?.applyFilters ?? 'Aplicar'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _exportToExcel() async {
    setState(() {
      _isExporting = true;
    });

    try {
      final excel = Excel.createExcel();
      final sheetName = _getActiveTabName();
      excel.rename('Sheet1', sheetName);
      final sheet = excel[sheetName];

      if (_tabController.index == 0) {
        _exportServicesSheet(sheet);
      } else if (_tabController.index == 1) {
        _exportFinancialsSheet(sheet);
      } else {
        _exportClientsSheet(sheet);
      }

      final directory = await getApplicationDocumentsDirectory();
      final timestamp = DateFormat('yyyyMMdd_HHmmss').format(DateTime.now());
      final filePath = '${directory.path}/relatorio_${sheetName.toLowerCase()}_$timestamp.xlsx';
      
      final fileBytes = excel.save();
      if (fileBytes != null) {
        File(filePath)
          ..createSync(recursive: true)
          ..writeAsBytesSync(fileBytes);

        if (!mounted) return;
        Fluttertoast.showToast(
          msg: AppLocalizations.of(context)?.exportSuccess ?? 'Exportado com sucesso!',
          backgroundColor: AppColors.success,
          textColor: Colors.white,
        );
      }
    } catch (e) {
      if (!mounted) return;
      Fluttertoast.showToast(
        msg: AppLocalizations.of(context)?.exportError ?? 'Erro ao exportar',
        backgroundColor: AppColors.destructive,
        textColor: Colors.white,
      );
    } finally {
      if (mounted) {
        setState(() {
          _isExporting = false;
        });
      }
    }
  }

  Future<void> _exportToPdf() async {
    setState(() {
      _isExporting = true;
    });

    try {
      await Printing.layoutPdf(
        onLayout: (PdfPageFormat format) async {
          final pdf = pw.Document();
          final loc = AppLocalizations.of(context);

          pdf.addPage(
            pw.MultiPage(
              pageFormat: PdfPageFormat.a4,
              build: (pw.Context context) {
                if (_tabController.index == 0) {
                  return [_buildServicesPdfContent(loc)];
                } else if (_tabController.index == 1) {
                  return [_buildFinancialsPdfContent(loc)];
                } else {
                  return [_buildClientsPdfContent(loc)];
                }
              },
            ),
          );

          return pdf.save();
        },
        name: 'Relatorio_${_getActiveTabName()}_${DateFormat('yyyyMMdd_HHmmss').format(DateTime.now())}.pdf',
      );
    } catch (e) {
      if (!mounted) return;
      Fluttertoast.showToast(
        msg: AppLocalizations.of(context)?.exportError ?? 'Erro ao exportar',
        backgroundColor: AppColors.destructive,
        textColor: Colors.white,
      );
    } finally {
      if (mounted) {
        setState(() {
          _isExporting = false;
        });
      }
    }
  }

  pw.Widget _buildServicesPdfContent(AppLocalizations? loc) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          loc?.tabServices ?? 'Serviços',
          style: pw.TextStyle(fontSize: 24, fontWeight: pw.FontWeight.bold),
        ),
        pw.Divider(thickness: 2),
        pw.SizedBox(height: 10),
        pw.Table(
          border: pw.TableBorder.all(color: PdfColors.grey400),
          children: [
            pw.TableRow(
              decoration: const pw.BoxDecoration(color: PdfColors.grey300),
              children: [
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('ID', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Cliente', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Veículo', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Status', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Valor (€)', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
              ],
            ),
            ..._filteredServiceOrders.map((order) {
              final totalValue = (order.serviceValue ?? 0) + order.adminValue;
              return pw.TableRow(
                children: [
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text('#${order.id}', style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(order.clientName ?? 'N/D', style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(order.vehicle, style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(order.statusDisplayName, style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(totalValue.toStringAsFixed(2), style: const pw.TextStyle(fontSize: 9)),
                  ),
                ],
              );
            }),
          ],
        ),
      ],
    );
  }

  pw.Widget _buildFinancialsPdfContent(AppLocalizations? loc) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          loc?.tabFinancials ?? 'Financeiro',
          style: pw.TextStyle(fontSize: 24, fontWeight: pw.FontWeight.bold),
        ),
        pw.Divider(thickness: 2),
        pw.SizedBox(height: 10),
        pw.Table(
          border: pw.TableBorder.all(color: PdfColors.grey400),
          children: [
            pw.TableRow(
              decoration: const pw.BoxDecoration(color: PdfColors.grey300),
              children: [
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('ID', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Tipo', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Descrição', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Valor (€)', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Data', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
              ],
            ),
            ..._filteredFinancialRecords.map((record) {
              return pw.TableRow(
                children: [
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text('#${record.id}', style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(record.isIncome ? 'Receita' : 'Despesa', style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(record.description, style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(record.amount.toStringAsFixed(2), style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(DateFormat('dd/MM/yyyy').format(record.date), style: const pw.TextStyle(fontSize: 9)),
                  ),
                ],
              );
            }),
          ],
        ),
      ],
    );
  }

  pw.Widget _buildClientsPdfContent(AppLocalizations? loc) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          loc?.tabClientsReport ?? 'Clientes',
          style: pw.TextStyle(fontSize: 24, fontWeight: pw.FontWeight.bold),
        ),
        pw.Divider(thickness: 2),
        pw.SizedBox(height: 10),
        pw.Table(
          border: pw.TableBorder.all(color: PdfColors.grey400),
          children: [
            pw.TableRow(
              decoration: const pw.BoxDecoration(color: PdfColors.grey300),
              children: [
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Cliente', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Localização', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Ordens', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
                pw.Padding(
                  padding: const pw.EdgeInsets.all(4),
                  child: pw.Text('Valor Total (€)', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                ),
              ],
            ),
            ..._filteredClients.map((client) {
              final orderCount = _clientOrderCount[client.id] ?? 0;
              final totalValue = _clientTotalValue[client.id] ?? 0;
              return pw.TableRow(
                children: [
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(client.name, style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(client.location, style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(orderCount.toString(), style: const pw.TextStyle(fontSize: 9)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(4),
                    child: pw.Text(totalValue.toStringAsFixed(2), style: const pw.TextStyle(fontSize: 9)),
                  ),
                ],
              );
            }),
          ],
        ),
      ],
    );
  }

  void _exportServicesSheet(Sheet sheet) {
    sheet.appendRow([
      'ID',
      'Cliente',
      'Veículo',
      'Placa',
      'Status',
      'Tipo de Serviço',
      'Valor Total (€)',
      'Data',
      'Técnico',
    ]);

    for (var order in _filteredServiceOrders) {
      sheet.appendRow([
        order.id,
        order.clientName ?? 'N/D',
        order.vehicle,
        order.plate ?? 'N/D',
        order.statusDisplayName,
        order.serviceType,
        ((order.serviceValue ?? 0) + order.adminValue).toStringAsFixed(2),
        DateFormat('dd/MM/yyyy').format(order.date),
        order.technicianName ?? 'N/D',
      ]);
    }
  }

  void _exportFinancialsSheet(Sheet sheet) {
    sheet.appendRow([
      'ID',
      'Tipo',
      'Valor (€)',
      'Descrição',
      'Categoria',
      'Data',
      'Usuário',
    ]);

    for (var record in _filteredFinancialRecords) {
      sheet.appendRow([
        record.id,
        record.isIncome ? 'Receita' : 'Despesa',
        record.amount.toStringAsFixed(2),
        record.description,
        record.category ?? 'N/D',
        DateFormat('dd/MM/yyyy').format(record.date),
        record.userName ?? 'N/D',
      ]);
    }
  }

  void _exportClientsSheet(Sheet sheet) {
    sheet.appendRow([
      'ID',
      'Nome',
      'Localização',
      'Total de Ordens',
      'Valor Total (€)',
      'Ticket Médio (€)',
      'Última Ordem',
    ]);

    for (var client in _filteredClients) {
      final orderCount = _clientOrderCount[client.id] ?? 0;
      final totalValue = _clientTotalValue[client.id] ?? 0;
      final avgValue = orderCount > 0 ? totalValue / orderCount : 0;
      final lastOrder = _clientLastOrder[client.id];

      sheet.appendRow([
        client.id,
        client.name,
        client.location,
        orderCount,
        totalValue.toStringAsFixed(2),
        avgValue.toStringAsFixed(2),
        lastOrder != null ? DateFormat('dd/MM/yyyy').format(lastOrder) : 'N/D',
      ]);
    }
  }

  String _getActiveTabName() {
    switch (_tabController.index) {
      case 0:
        return 'Services';
      case 1:
        return 'Financials';
      case 2:
        return 'Clients';
      default:
        return 'Report';
    }
  }

  Widget _buildSummaryCards() {
    final loc = AppLocalizations.of(context);
    int totalItems = 0;
    double avgValue = 0;

    if (_tabController.index == 0) {
      totalItems = _filteredServiceOrders.length;
      if (totalItems > 0) {
        final total = _filteredServiceOrders.fold<double>(
          0, (sum, order) => sum + (order.serviceValue ?? 0) + order.adminValue
        );
        avgValue = total / totalItems;
      }
    } else if (_tabController.index == 1) {
      totalItems = _filteredFinancialRecords.length;
      if (totalItems > 0) {
        final total = _filteredFinancialRecords.fold<double>(0, (sum, rec) => sum + rec.amount);
        avgValue = total / totalItems;
      }
    } else {
      totalItems = _filteredClients.length;
      if (totalItems > 0) {
        final total = _filteredClients.fold<double>(
          0, (sum, client) => sum + (_clientTotalValue[client.id] ?? 0)
        );
        avgValue = totalItems > 0 ? total / totalItems : 0;
      }
    }

    String periodText = loc?.all ?? 'Todos';
    if (_startDate != null || _endDate != null) {
      final start = _startDate != null ? DateFormat('dd/MM/yy').format(_startDate!) : '...';
      final end = _endDate != null ? DateFormat('dd/MM/yy').format(_endDate!) : '...';
      periodText = '$start - $end';
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: Row(
        children: [
          Expanded(
            child: _buildSummaryCard(
              loc?.totalItems ?? 'Total de Itens',
              totalItems.toString(),
              AppColors.primary,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _buildSummaryCard(
              loc?.avgOrderValue ?? 'Valor Médio',
              '€${avgValue.toStringAsFixed(2)}',
              AppColors.success,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _buildSummaryCard(
              loc?.dateRange ?? 'Período',
              periodText,
              AppColors.chart3,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryCard(String label, String value, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              color: AppColors.mutedForeground,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            value,
            style: TextStyle(
              fontSize: 14,
              color: color,
              fontWeight: FontWeight.bold,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }

  Widget _buildDateRangePicker() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterPeriod ?? 'Período',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: InkWell(
                onTap: () async {
                  final picked = await showDatePicker(
                    context: context,
                    initialDate: _startDate ?? DateTime.now(),
                    firstDate: DateTime(2020),
                    lastDate: DateTime.now(),
                  );
                  if (picked != null) {
                    setState(() {
                      _startDate = picked;
                    });
                  }
                },
                child: InputDecorator(
                  decoration: InputDecoration(
                    labelText: loc?.filterDateFrom ?? 'Data De',
                    border: const OutlineInputBorder(),
                    suffixIcon: const Icon(Icons.calendar_today),
                  ),
                  child: Text(
                    _startDate != null 
                        ? DateFormat('dd/MM/yyyy').format(_startDate!)
                        : loc?.selectDate ?? 'Selecionar',
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: InkWell(
                onTap: () async {
                  final picked = await showDatePicker(
                    context: context,
                    initialDate: _endDate ?? DateTime.now(),
                    firstDate: DateTime(2020),
                    lastDate: DateTime.now(),
                  );
                  if (picked != null) {
                    setState(() {
                      _endDate = picked;
                    });
                  }
                },
                child: InputDecorator(
                  decoration: InputDecoration(
                    labelText: loc?.filterDateTo ?? 'Data Até',
                    border: const OutlineInputBorder(),
                    suffixIcon: const Icon(Icons.calendar_today),
                  ),
                  child: Text(
                    _endDate != null 
                        ? DateFormat('dd/MM/yyyy').format(_endDate!)
                        : loc?.selectDate ?? 'Selecionar',
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildTechniciansMultiSelect() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterTechnician ?? 'Técnicos',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _technicians.map((tech) {
            final isSelected = _selectedTechnicianIds.contains(tech.id);
            return FilterChip(
              label: Text(tech.name),
              selected: isSelected,
              onSelected: (selected) {
                setState(() {
                  if (selected) {
                    _selectedTechnicianIds.add(tech.id);
                  } else {
                    _selectedTechnicianIds.remove(tech.id);
                  }
                });
              },
              selectedColor: AppColors.primary.withOpacity(0.2),
              checkmarkColor: AppColors.primary,
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildClientsMultiSelect() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterClient ?? 'Clientes',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _clients.take(10).map((client) {
            final isSelected = _selectedClientIds.contains(client.id);
            return FilterChip(
              label: Text(client.name),
              selected: isSelected,
              onSelected: (selected) {
                setState(() {
                  if (selected) {
                    _selectedClientIds.add(client.id);
                  } else {
                    _selectedClientIds.remove(client.id);
                  }
                });
              },
              selectedColor: AppColors.success.withOpacity(0.2),
              checkmarkColor: AppColors.success,
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildServiceTypesMultiSelect() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterServiceType ?? 'Tipos de Serviço',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _serviceTypes.map((type) {
            final isSelected = _selectedServiceTypes.contains(type);
            return FilterChip(
              label: Text(type),
              selected: isSelected,
              onSelected: (selected) {
                setState(() {
                  if (selected) {
                    _selectedServiceTypes.add(type);
                  } else {
                    _selectedServiceTypes.remove(type);
                  }
                });
              },
              selectedColor: AppColors.chart3.withOpacity(0.2),
              checkmarkColor: AppColors.chart3,
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildStatusMultiSelect() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterStatus ?? 'Status',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _statuses.map((status) {
            final isSelected = _selectedStatuses.contains(status);
            return FilterChip(
              label: Text(status),
              selected: isSelected,
              onSelected: (selected) {
                setState(() {
                  if (selected) {
                    _selectedStatuses.add(status);
                  } else {
                    _selectedStatuses.remove(status);
                  }
                });
              },
              selectedColor: AppColors.chart4.withOpacity(0.2),
              checkmarkColor: AppColors.chart4,
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildValueRangeInputs() {
    final loc = AppLocalizations.of(context);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc?.filterValue ?? 'Faixa de Valor',
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: TextField(
                decoration: InputDecoration(
                  labelText: loc?.filterValueMin ?? 'Mín (€)',
                  border: const OutlineInputBorder(),
                ),
                keyboardType: TextInputType.number,
                onChanged: (value) {
                  _minValue = double.tryParse(value);
                },
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: TextField(
                decoration: InputDecoration(
                  labelText: loc?.filterValueMax ?? 'Máx (€)',
                  border: const OutlineInputBorder(),
                ),
                keyboardType: TextInputType.number,
                onChanged: (value) {
                  _maxValue = double.tryParse(value);
                },
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildServicesTab() {
    final paginatedOrders = _getPaginatedItems(_filteredServiceOrders);
    
    if (paginatedOrders.isEmpty) {
      return _buildEmptyState();
    }

    return RefreshIndicator(
      onRefresh: _loadInitialData,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
        itemCount: paginatedOrders.length + 1,
        itemBuilder: (context, index) {
          if (index == paginatedOrders.length) {
            return _buildPaginationControls(_filteredServiceOrders.length);
          }
          return _buildServiceOrderCard(paginatedOrders[index]);
        },
      ),
    );
  }

  Widget _buildServiceOrderCard(ServiceOrder order) {
    final totalValue = (order.serviceValue ?? 0) + order.adminValue;
    
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      elevation: 3,
      shadowColor: Colors.black.withOpacity(0.1),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: AppColors.border, width: 1),
      ),
      child: ExpansionTile(
        leading: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: AppColors.serviceAmassado.withOpacity(0.1),
            shape: BoxShape.circle,
          ),
          child: Icon(
            Icons.build_circle,
            color: AppColors.serviceAmassado,
            size: 24,
          ),
        ),
        title: Text(
          '${order.clientName ?? "Cliente"} - ${order.vehicle}',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
        ),
        subtitle: Text(
          '${order.plate ?? "N/D"} • ${DateFormat('dd/MM/yyyy').format(order.date)}',
          style: TextStyle(fontSize: 13, color: AppColors.mutedForeground),
        ),
        trailing: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: _getStatusColor(order.status),
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: _getStatusColor(order.status).withOpacity(0.3),
                blurRadius: 4,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Text(
            order.statusDisplayName,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        children: [
          Container(
            decoration: BoxDecoration(
              color: AppColors.muted.withOpacity(0.3),
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(12),
                bottomRight: Radius.circular(12),
              ),
            ),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildDetailRow('ID', '#${order.id}'),
                _buildDetailRow('Tipo de Serviço', order.serviceType),
                _buildDetailRowHighlight('Valor Total', '€${totalValue.toStringAsFixed(2)}'),
                _buildDetailRow('Técnico', order.technicianName ?? 'N/D'),
                if (order.notes != null && order.notes!.isNotEmpty)
                  _buildDetailRow('Observações', order.notes!),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFinancialsTab() {
    final paginatedRecords = _getPaginatedItems(_filteredFinancialRecords);
    
    if (paginatedRecords.isEmpty) {
      return _buildEmptyState();
    }

    return RefreshIndicator(
      onRefresh: _loadInitialData,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
        itemCount: paginatedRecords.length + 1,
        itemBuilder: (context, index) {
          if (index == paginatedRecords.length) {
            return _buildPaginationControls(_filteredFinancialRecords.length);
          }
          return _buildFinancialRecordCard(paginatedRecords[index]);
        },
      ),
    );
  }

  Widget _buildFinancialRecordCard(FinancialRecord record) {
    final iconData = record.isIncome ? Icons.arrow_circle_up : Icons.arrow_circle_down;
    final iconColor = record.isIncome ? AppColors.success : AppColors.destructive;
    
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      elevation: 3,
      shadowColor: Colors.black.withOpacity(0.1),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: AppColors.border, width: 1),
      ),
      child: ExpansionTile(
        leading: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: iconColor.withOpacity(0.1),
            shape: BoxShape.circle,
          ),
          child: Icon(
            iconData,
            color: iconColor,
            size: 24,
          ),
        ),
        title: Text(
          record.description,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
        ),
        subtitle: Row(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: iconColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                record.isIncome ? "Receita" : "Despesa",
                style: TextStyle(
                  fontSize: 11,
                  color: iconColor,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              DateFormat('dd/MM/yyyy').format(record.date),
              style: TextStyle(fontSize: 13, color: AppColors.mutedForeground),
            ),
          ],
        ),
        trailing: Text(
          '€${record.amount.toStringAsFixed(2)}',
          style: TextStyle(
            color: iconColor,
            fontWeight: FontWeight.bold,
            fontSize: 17,
          ),
        ),
        children: [
          Container(
            decoration: BoxDecoration(
              color: AppColors.muted.withOpacity(0.3),
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(12),
                bottomRight: Radius.circular(12),
              ),
            ),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildDetailRow('ID', '#${record.id}'),
                _buildDetailRow('Tipo', record.isIncome ? 'Receita' : 'Despesa'),
                _buildDetailRow('Categoria', record.category ?? 'N/D'),
                _buildDetailRow('Usuário', record.userName ?? 'N/D'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildClientsTab() {
    final paginatedClients = _getPaginatedItems(_filteredClients);
    
    if (paginatedClients.isEmpty) {
      return _buildEmptyState();
    }

    return RefreshIndicator(
      onRefresh: _loadInitialData,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
        itemCount: paginatedClients.length + 1,
        itemBuilder: (context, index) {
          if (index == paginatedClients.length) {
            return _buildPaginationControls(_filteredClients.length);
          }
          return _buildClientReportCard(paginatedClients[index]);
        },
      ),
    );
  }

  Widget _buildClientReportCard(Client client) {
    final orderCount = _clientOrderCount[client.id] ?? 0;
    final totalValue = _clientTotalValue[client.id] ?? 0;
    final avgTicket = orderCount > 0 ? totalValue / orderCount : 0;
    final lastOrder = _clientLastOrder[client.id];
    
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      elevation: 3,
      shadowColor: Colors.black.withOpacity(0.1),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: AppColors.border, width: 1),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withOpacity(0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.business,
                    color: AppColors.primary,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        client.name,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Icon(Icons.location_on, size: 14, color: AppColors.mutedForeground),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              client.location,
                              style: TextStyle(
                                color: AppColors.mutedForeground,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const Divider(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                _buildClientStat('Total de Ordens', orderCount.toString(), Icons.receipt_long),
                _buildClientStat('Valor Total', '€${totalValue.toStringAsFixed(2)}', Icons.euro, isHighlight: true),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                _buildClientStat('Ticket Médio', '€${avgTicket.toStringAsFixed(2)}', Icons.calculate),
                _buildClientStat(
                  'Última Ordem',
                  lastOrder != null ? DateFormat('dd/MM/yyyy').format(lastOrder) : 'N/D',
                  Icons.calendar_today,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildClientStat(String label, String value, IconData icon, {bool isHighlight = false}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, size: 14, color: AppColors.mutedForeground),
            const SizedBox(width: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                color: AppColors.mutedForeground,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            color: isHighlight ? AppColors.primary : null,
          ),
        ),
      ],
    );
  }

  Widget _buildDetailRowHighlight(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: TextStyle(
                color: AppColors.mutedForeground,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                color: AppColors.primary,
                fontSize: 15,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: TextStyle(
                color: AppColors.mutedForeground,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaginationControls(int totalItems) {
    final totalPages = (totalItems / _itemsPerPage).ceil();
    final canGoBack = _currentPage > 0;
    final canGoForward = _currentPage < totalPages - 1;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          IconButton(
            onPressed: canGoBack
                ? () {
                    setState(() {
                      _currentPage--;
                    });
                  }
                : null,
            icon: const Icon(Icons.chevron_left),
          ),
          const SizedBox(width: 16),
          Text(
            AppLocalizations.of(context)?.pageOf?.replaceAll('%s', '${_currentPage + 1}').replaceAll('%s', '$totalPages').replaceAll('%s', '$totalItems') 
                ?? 'Página ${_currentPage + 1} de $totalPages ($totalItems itens)',
            style: const TextStyle(fontWeight: FontWeight.w500),
          ),
          const SizedBox(width: 16),
          IconButton(
            onPressed: canGoForward
                ? () {
                    setState(() {
                      _currentPage++;
                    });
                  }
                : null,
            icon: const Icon(Icons.chevron_right),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    final loc = AppLocalizations.of(context);
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.inbox_outlined,
            size: 64,
            color: AppColors.mutedForeground,
          ),
          const SizedBox(height: 16),
          Text(
            loc?.reportNoData ?? 'Nenhum dado disponível',
            style: TextStyle(
              fontSize: 16,
              color: AppColors.mutedForeground,
            ),
          ),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'in_progress':
        return AppColors.statusInProgress;
      case 'completed':
        return AppColors.statusCompleted;
      case 'approved':
        return AppColors.statusApproved;
      case 'invoiced':
        return AppColors.statusInvoiced;
      case 'paid':
        return AppColors.statusPaid;
      default:
        return AppColors.mutedForeground;
    }
  }

  List<T> _getPaginatedItems<T>(List<T> items) {
    final startIndex = _currentPage * _itemsPerPage;
    final endIndex = (startIndex + _itemsPerPage).clamp(0, items.length);
    
    if (startIndex >= items.length) {
      return [];
    }
    
    return items.sublist(startIndex, endIndex);
  }


  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context);
    
    return Scaffold(
      backgroundColor: AppColors.background,
      body: _isLoading
          ? SkeletonLoading.list(itemCount: 5)
          : _errorMessage != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.error_outline,
                        size: 64,
                        color: AppColors.destructive,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        _errorMessage!,
                        style: TextStyle(color: AppColors.destructive),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadInitialData,
                        child: Text(loc?.tryAgain ?? 'Tentar Novamente'),
                      ),
                    ],
                  ),
                )
              : NestedScrollView(
                  headerSliverBuilder: (context, innerBoxIsScrolled) => [
                    SliverAppBar(
                      floating: true,
                      snap: true,
                      pinned: false,
                      expandedHeight: 0,
                      toolbarHeight: 48,
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      title: Text(
                        loc?.reportsDetailed ?? 'Relatórios Detalhados',
                        style: const TextStyle(fontSize: 16),
                      ),
                      actions: [
                        IconButton(
                          onPressed: _showFiltersDialog,
                          icon: const Icon(Icons.filter_list, size: 24),
                          tooltip: loc?.filters ?? 'Filtros',
                          iconSize: 24,
                          padding: const EdgeInsets.all(12),
                        ),
                        if (_isExporting)
                          const Padding(
                            padding: EdgeInsets.all(16),
                            child: SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                              ),
                            ),
                          )
                        else ...[
                          IconButton(
                            onPressed: _exportToPdf,
                            icon: const Icon(Icons.picture_as_pdf, size: 24),
                            tooltip: loc?.exportPdf ?? 'Exportar PDF',
                            iconSize: 24,
                            padding: const EdgeInsets.all(12),
                          ),
                          IconButton(
                            onPressed: _exportToExcel,
                            icon: const Icon(Icons.file_download, size: 24),
                            tooltip: loc?.exportExcel ?? 'Exportar Excel',
                            iconSize: 24,
                            padding: const EdgeInsets.all(12),
                          ),
                        ],
                      ],
                      bottom: TabBar(
                        controller: _tabController,
                        indicatorColor: Colors.white,
                        indicatorWeight: 3,
                        labelStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                        unselectedLabelStyle: const TextStyle(fontSize: 14),
                        tabs: [
                          Tab(
                            icon: const Icon(Icons.build, size: 20),
                            text: loc?.tabServices ?? 'Serviços',
                          ),
                          Tab(
                            icon: const Icon(Icons.euro, size: 20),
                            text: loc?.tabFinancials ?? 'Financeiro',
                          ),
                          Tab(
                            icon: const Icon(Icons.people, size: 20),
                            text: loc?.tabClientsReport ?? 'Clientes',
                          ),
                        ],
                      ),
                    ),
                    SliverToBoxAdapter(
                      child: _buildSummaryCards(),
                    ),
                  ],
                  body: TabBarView(
                    controller: _tabController,
                    children: [
                      _buildServicesTab(),
                      _buildFinancialsTab(),
                      _buildClientsTab(),
                    ],
                  ),
                ),
    );
  }
}
