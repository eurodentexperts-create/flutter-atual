import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../models/financial_record.dart';
import '../services/api_service.dart';
import '../utils/toast_utils.dart';
import '../widgets/skeleton_loading.dart';
import '../theme/app_spacing.dart';

class FinancialRecordsScreen extends StatefulWidget {
  const FinancialRecordsScreen({super.key});

  @override
  State<FinancialRecordsScreen> createState() => _FinancialRecordsScreenState();
}

class _FinancialRecordsScreenState extends State<FinancialRecordsScreen>
    with SingleTickerProviderStateMixin {
  List<FinancialRecord> _records = [];
  bool _isLoading = true;
  
  // Summary data from backend
  double _totalRevenue = 0.0;
  double _totalExpenses = 0.0;
  double _netIncome = 0.0;
  
  // Tab Controller
  TabController? _tabController;
  bool _privacyMode = false;
  
  // Pagination state
  int _currentPage = 1;
  final int _itemsPerPage = 20;
  bool _showFilters = false;
  
  // Filter state
  String _filterType = 'all';
  String _filterPeriod = 'all';
  String _filterCategory = 'all';
  String _searchText = '';
  double? _minValue;
  double? _maxValue;
  DateTime? _startDate;
  DateTime? _endDate;
  
  final _searchController = TextEditingController();
  
  // Form state
  bool _isCreating = false;
  final _formKey = GlobalKey<FormState>();
  
  // Form fields
  String _selectedType = 'income';
  double? _amount;
  String _description = '';
  String _selectedCategory = 'other';
  DateTime _selectedDate = DateTime.now();
  final _amountController = TextEditingController();
  final _descriptionController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _loadPrivacyMode();
    _loadRecords();
  }

  @override
  void dispose() {
    _tabController?.dispose();
    _amountController.dispose();
    _descriptionController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadPrivacyMode() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _privacyMode = prefs.getBool('financial_privacy_mode') ?? false;
    });
  }

  Future<void> _togglePrivacyMode() async {
    final prefs = await SharedPreferences.getInstance();
    
    setState(() {
      _privacyMode = !_privacyMode;
    });
    
    await prefs.setBool('financial_privacy_mode', _privacyMode);
    
    if (!mounted) return;
    
    final loc = AppLocalizations.of(context)!;
    
    ToastUtils.showSuccess(
      _privacyMode 
          ? loc.privacyModeEnabled
          : loc.privacyModeDisabled,
    );
  }

  String _formatCurrency(double value) {
    if (_privacyMode) {
      return '€ ****';
    }
    return '€ ${value.toStringAsFixed(2)}';
  }

  Future<void> _loadRecords() async {
    setState(() => _isLoading = true);

    try {
      // Fetch both records and summary in parallel
      final recordsResponse = await ApiService.get('/api/finances/records');
      final summaryResponse = await ApiService.get('/api/finances/summary');
      
      // FIX: Better error handling for HTTP errors (403, 404, etc.)
      if (recordsResponse.statusCode == 403) {
        throw Exception('Acesso negado. Você não tem permissão para visualizar registros financeiros.');
      }
      if (recordsResponse.statusCode == 404) {
        throw Exception('Endpoint de registros financeiros não encontrado. Verifique a configuração.');
      }
      if (summaryResponse.statusCode == 403) {
        throw Exception('Acesso negado. Você não tem permissão para visualizar o resumo financeiro.');
      }
      if (summaryResponse.statusCode == 404) {
        throw Exception('Endpoint de resumo financeiro não encontrado. Verifique a configuração.');
      }
      
      final recordsData = ApiService.handleResponse(recordsResponse) as List;
      final summaryData = ApiService.handleResponse(summaryResponse);
      
      setState(() {
        _records = recordsData.map((json) => FinancialRecord.fromJson(json)).toList();
        
        // Update summary from backend
        if (summaryData is Map) {
          _totalRevenue = (summaryData['totalRevenue'] ?? 0).toDouble();
          _totalExpenses = (summaryData['totalExpenses'] ?? 0).toDouble();
          _netIncome = (summaryData['netIncome'] ?? 0).toDouble();
        } else {
          // Fallback if summary data format is unexpected
          _totalRevenue = 0.0;
          _totalExpenses = 0.0;
          _netIncome = 0.0;
        }
        
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        // Show user-friendly error message
        String errorMessage = e.toString();
        if (errorMessage.startsWith('Exception: ')) {
          errorMessage = errorMessage.substring('Exception: '.length);
        }
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(errorMessage),
            backgroundColor: Colors.red,
            duration: const Duration(seconds: 5),
          ),
        );
      }
    }
  }

  // Use backend summary data instead of local calculation
  double get totalIncome => _totalRevenue;

  double get totalExpenses => _totalExpenses;

  double get balance => _netIncome;

  List<FinancialRecord> get _filteredRecords {
    var filtered = List<FinancialRecord>.from(_records);
    
    if (_filterType != 'all') {
      filtered = filtered.where((r) => r.type == _filterType).toList();
    }
    
    if (_filterPeriod != 'all') {
      final now = DateTime.now();
      DateTime? startDate;
      DateTime? endDate = now;
      
      switch (_filterPeriod) {
        case 'today':
          startDate = DateTime(now.year, now.month, now.day);
          endDate = DateTime(now.year, now.month, now.day, 23, 59, 59);
          break;
        case 'week':
          startDate = now.subtract(const Duration(days: 7));
          break;
        case 'month':
          startDate = DateTime(now.year, now.month, 1);
          endDate = DateTime(now.year, now.month + 1, 0, 23, 59, 59);
          break;
        case 'year':
          startDate = DateTime(now.year, 1, 1);
          endDate = DateTime(now.year, 12, 31, 23, 59, 59);
          break;
        case 'custom':
          startDate = _startDate;
          endDate = _endDate;
          break;
      }
      
      if (startDate != null) {
        filtered = filtered.where((r) {
          final recordDate = r.date;
          return recordDate.isAfter(startDate!) && 
                 (endDate == null || recordDate.isBefore(endDate));
        }).toList();
      }
    }
    
    if (_filterCategory != 'all' && _filterCategory.isNotEmpty) {
      filtered = filtered.where((r) => r.category == _filterCategory).toList();
    }
    
    if (_minValue != null) {
      filtered = filtered.where((r) => r.amount >= _minValue!).toList();
    }
    if (_maxValue != null) {
      filtered = filtered.where((r) => r.amount <= _maxValue!).toList();
    }
    
    if (_searchText.isNotEmpty) {
      final search = _searchText.toLowerCase();
      filtered = filtered.where((r) => 
        r.description.toLowerCase().contains(search)
      ).toList();
    }
    
    filtered.sort((a, b) => b.date.compareTo(a.date));
    
    return filtered;
  }

  int get _totalPages => (_filteredRecords.length / _itemsPerPage).ceil();

  List<FinancialRecord> get _paginatedRecords {
    final filtered = _filteredRecords;
    final start = (_currentPage - 1) * _itemsPerPage;
    final end = start + _itemsPerPage;
    
    return filtered.sublist(
      start,
      end > filtered.length ? filtered.length : end,
    );
  }

  void _goToPage(int page) {
    if (page >= 1 && page <= _totalPages) {
      setState(() {
        _currentPage = page;
      });
    }
  }

  void _resetPagination() {
    setState(() {
      _currentPage = 1;
    });
  }

  // Preparar dados para gráficos
  List<Map<String, dynamic>> _getLast6MonthsData() {
    final now = DateTime.now();
    final monthsData = <Map<String, dynamic>>[];
    
    for (int i = 5; i >= 0; i--) {
      final month = DateTime(now.year, now.month - i, 1);
      double revenue = 0;
      double expense = 0;
      
      for (var record in _filteredRecords) {
        if (record.date.year == month.year && record.date.month == month.month) {
          if (record.type == 'income') {
            revenue += record.amount;
          } else {
            expense += record.amount;
          }
        }
      }
      
      monthsData.add({
        'month': DateFormat('MMM').format(month),
        'revenue': revenue,
        'expense': expense,
        'profit': revenue - expense,
      });
    }
    
    return monthsData;
  }

  Map<String, double> _getCategoryTotals() {
    final categoryTotals = <String, double>{};
    
    for (var record in _filteredRecords) {
      if (record.type == 'income') {
        final categoryName = record.category ?? 'other';
        categoryTotals[categoryName] = (categoryTotals[categoryName] ?? 0) + record.amount;
      }
    }
    
    return categoryTotals;
  }

  List<DropdownMenuItem<String>> _getCategoryItems() {
    final loc = AppLocalizations.of(context)!;
    
    List<Map<String, String>> categories;
    
    if (_selectedType == 'income') {
      categories = [
        {'value': 'bonus', 'label': loc.categoryBonus},
        {'value': 'salary', 'label': loc.categorySalary},
        {'value': 'service_order', 'label': loc.categoryServiceOrder},
        {'value': 'other', 'label': loc.categoryOther},
      ];
    } else {
      categories = [
        {'value': 'fuel', 'label': loc.categoryFuel},
        {'value': 'travel', 'label': loc.categoryTravel},
        {'value': 'food', 'label': loc.categoryFood},
        {'value': 'transport', 'label': loc.categoryTransport},
        {'value': 'maintenance', 'label': loc.categoryMaintenance},
        {'value': 'rent', 'label': loc.categoryRent},
        {'value': 'taxes', 'label': loc.categoryTaxes},
        {'value': 'displacement', 'label': loc.categoryDisplacement},
        {'value': 'supplies', 'label': loc.categorySupplies},
        {'value': 'utilities', 'label': loc.categoryUtilities},
        {'value': 'insurance', 'label': loc.categoryInsurance},
        {'value': 'marketing', 'label': loc.categoryMarketing},
        {'value': 'equipment', 'label': loc.categoryEquipment},
        {'value': 'other', 'label': loc.categoryOther},
      ];
    }
    
    return categories
        .map((cat) => DropdownMenuItem<String>(
              value: cat['value'],
              child: Text(cat['label']!),
            ))
        .toList();
  }

  Future<void> _createRecord(BuildContext dialogContext) async {
    final loc = AppLocalizations.of(context)!;
    
    if (!_formKey.currentState!.validate()) {
      return;
    }
    
    setState(() => _isCreating = true);
    
    try {
      final response = await ApiService.post('/api/finances/records', {
        'type': _selectedType,
        'amount': _amount,
        'description': _description,
        'category': _selectedCategory,
        'date': _selectedDate.toIso8601String(),
      });
      
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (mounted) {
          Navigator.pop(dialogContext);
        }
        setState(() => _isCreating = false);
        
        _loadRecords();
        
        ToastUtils.showSuccess(loc.recordCreatedDesc);
      } else {
        throw Exception(loc.error);
      }
    } catch (e) {
      setState(() => _isCreating = false);
      
      ToastUtils.showError('${loc.error}: $e');
    }
  }

  Future<void> _showCreateRecordDialog() async {
    final loc = AppLocalizations.of(context)!;
    
    _selectedType = 'income';
    _selectedCategory = 'other';
    _selectedDate = DateTime.now();
    _amountController.clear();
    _descriptionController.clear();
    
    await showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: Text(loc.createRecord),
          content: SingleChildScrollView(
            child: Form(
              key: _formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DropdownButtonFormField<String>(
                    value: _selectedType,
                    decoration: InputDecoration(
                      labelText: loc.filterType,
                      border: const OutlineInputBorder(),
                    ),
                    items: [
                      DropdownMenuItem(
                        value: 'income',
                        child: Text(loc.typeIncome),
                      ),
                      DropdownMenuItem(
                        value: 'expense',
                        child: Text(loc.typeExpense),
                      ),
                    ],
                    onChanged: (value) {
                      setDialogState(() {
                        _selectedType = value!;
                        _selectedCategory = 'other';
                      });
                    },
                  ),
                  AppSpacing.vGapMd,
                  
                  TextFormField(
                    controller: _amountController,
                    decoration: InputDecoration(
                      labelText: loc.amount,
                      prefixText: '€ ',
                      border: const OutlineInputBorder(),
                    ),
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return loc.requiredField;
                      }
                      if (double.tryParse(value.replaceAll(',', '.')) == null) {
                        return loc.invalidValue;
                      }
                      return null;
                    },
                    onChanged: (value) {
                      _amount = double.tryParse(value.replaceAll(',', '.'));
                    },
                  ),
                  AppSpacing.vGapMd,
                  
                  TextFormField(
                    controller: _descriptionController,
                    decoration: InputDecoration(
                      labelText: loc.description,
                      border: const OutlineInputBorder(),
                    ),
                    maxLines: 3,
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return loc.requiredField;
                      }
                      return null;
                    },
                    onChanged: (value) => _description = value,
                  ),
                  AppSpacing.vGapMd,
                  
                  DropdownButtonFormField<String>(
                    value: _selectedCategory,
                    decoration: InputDecoration(
                      labelText: loc.category,
                      border: const OutlineInputBorder(),
                    ),
                    items: _getCategoryItems(),
                    onChanged: (value) {
                      setDialogState(() {
                        _selectedCategory = value!;
                      });
                    },
                  ),
                  AppSpacing.vGapMd,
                  
                  InkWell(
                    onTap: () async {
                      final picked = await showDatePicker(
                        context: context,
                        initialDate: _selectedDate,
                        firstDate: DateTime(2020),
                        lastDate: DateTime.now().add(const Duration(days: 365)),
                      );
                      if (picked != null) {
                        setDialogState(() {
                          _selectedDate = picked;
                        });
                      }
                    },
                    child: InputDecorator(
                      decoration: InputDecoration(
                        labelText: loc.date,
                        border: const OutlineInputBorder(),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(DateFormat('dd/MM/yyyy').format(_selectedDate)),
                          const Icon(Icons.calendar_today, size: 20),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(loc.cancel),
            ),
            ElevatedButton(
              onPressed: _isCreating ? null : () => _createRecord(context),
              child: _isCreating
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Text(loc.save),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Scaffold(
      body: NestedScrollView(
        headerSliverBuilder: (context, innerBoxIsScrolled) => [
          SliverAppBar(
            floating: true,
            snap: true,
            pinned: false,
            title: Text(loc.financialRecordsTitle),
            actions: [
              IconButton(
                icon: Icon(_privacyMode ? Icons.visibility_off : Icons.visibility),
                onPressed: _togglePrivacyMode,
                tooltip: _privacyMode 
                    ? loc.privacyModeHide
                    : loc.privacyModeShow,
              ),
              IconButton(
                icon: const Icon(Icons.refresh),
                onPressed: _loadRecords,
              ),
            ],
            bottom: TabBar(
              controller: _tabController,
              tabs: [
                Tab(
                  icon: const Icon(Icons.dashboard),
                  text: loc.financialOverview,
                ),
                Tab(
                  icon: const Icon(Icons.list),
                  text: loc.financialHistory,
                ),
                Tab(
                  icon: const Icon(Icons.bar_chart),
                  text: loc.financialAnalytics,
                ),
              ],
            ),
          ),
        ],
        body: _isLoading
            ? SkeletonLoading.list(itemCount: 5)
            : TabBarView(
                controller: _tabController,
                children: [
                  _buildOverviewTab(),
                  _buildListTab(),
                  _buildChartsTab(),
                ],
              ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateRecordDialog(),
        child: const Icon(Icons.add),
      ),
    );
  }

  // Tab 1: Overview
  Widget _buildOverviewTab() {
    final loc = AppLocalizations.of(context)!;
    
    return RefreshIndicator(
      onRefresh: _loadRecords,
      child: ListView(
        padding: AppSpacing.paddingMd,
        children: [
          _buildSummaryCards(),
          AppSpacing.vGapLg,
          
          Card(
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${loc.chartTrend} (${loc.last6Months})',
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  AppSpacing.vGapMd,
                  SizedBox(
                    height: 200,
                    child: _buildTrendLineChart(),
                  ),
                ],
              ),
            ),
          ),
          AppSpacing.vGapMd,
          
          Card(
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    loc.chartByCategory,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  AppSpacing.vGapMd,
                  SizedBox(
                    height: 200,
                    child: _buildCategoryPieChart(),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Tab 2: List
  Widget _buildListTab() {
    return RefreshIndicator(
      onRefresh: _loadRecords,
      child: Column(
        children: [
          _buildFiltersSection(),
          Expanded(
            child: _buildRecordsList(),
          ),
        ],
      ),
    );
  }

  // Tab 3: Charts
  Widget _buildChartsTab() {
    final loc = AppLocalizations.of(context)!;
    
    return RefreshIndicator(
      onRefresh: _loadRecords,
      child: ListView(
        padding: AppSpacing.paddingMd,
        children: [
          Card(
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    loc.revenueVsExpenses,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    loc.chartMonthlyComparison,
                    style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                  ),
                  AppSpacing.vGapMd,
                  SizedBox(
                    height: 300,
                    child: _buildRevenueExpenseLineChart(),
                  ),
                ],
              ),
            ),
          ),
          AppSpacing.vGapMd,
          
          Card(
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    loc.chartByCategory,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  AppSpacing.vGapMd,
                  SizedBox(
                    height: 300,
                    child: _buildCategoryBarChart(),
                  ),
                ],
              ),
            ),
          ),
          AppSpacing.vGapMd,
          
          Card(
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    loc.generalBalance,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  AppSpacing.vGapMd,
                  SizedBox(
                    height: 250,
                    child: _buildIncomeExpensePieChart(),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Gráficos
  Widget _buildRevenueExpenseLineChart() {
    final loc = AppLocalizations.of(context)!;
    final data = _getLast6MonthsData();
    
    if (data.isEmpty || data.every((d) => d['revenue'] == 0 && d['expense'] == 0)) {
      return Center(child: Text(loc.noDataAvailable));
    }
    
    final maxValue = data.fold<double>(0, (max, d) {
      final maxInData = d['revenue'] > d['expense'] ? d['revenue'] : d['expense'];
      return maxInData > max ? maxInData.toDouble() : max;
    });
    
    return LineChart(
      LineChartData(
        gridData: const FlGridData(show: true),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              getTitlesWidget: (value, meta) {
                if (value.toInt() >= 0 && value.toInt() < data.length) {
                  return Text(
                    data[value.toInt()]['month'],
                    style: const TextStyle(fontSize: 10),
                  );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 45,
              getTitlesWidget: (value, meta) {
                if (_privacyMode) {
                  return const Text('***', style: TextStyle(fontSize: 10));
                }
                return Text(
                  '€${(value / 1000).toStringAsFixed(0)}k',
                  style: const TextStyle(fontSize: 10),
                );
              },
            ),
          ),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        borderData: FlBorderData(show: true),
        minY: 0,
        maxY: maxValue * 1.2,
        lineBarsData: [
          LineChartBarData(
            spots: List.generate(
              data.length,
              (index) => FlSpot(index.toDouble(), data[index]['revenue'].toDouble()),
            ),
            isCurved: true,
            color: Colors.green,
            barWidth: 3,
            dotData: const FlDotData(show: true),
            belowBarData: BarAreaData(show: false),
          ),
          LineChartBarData(
            spots: List.generate(
              data.length,
              (index) => FlSpot(index.toDouble(), data[index]['expense'].toDouble()),
            ),
            isCurved: true,
            color: Colors.red,
            barWidth: 3,
            dotData: const FlDotData(show: true),
            belowBarData: BarAreaData(show: false),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryBarChart() {
    final loc = AppLocalizations.of(context)!;
    final categoryTotals = _getCategoryTotals();
    final categories = categoryTotals.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    
    if (categories.isEmpty) {
      return Center(child: Text(loc.noDataAvailable));
    }
    
    return BarChart(
      BarChartData(
        alignment: BarChartAlignment.spaceAround,
        maxY: categories.first.value * 1.2,
        barTouchData: BarTouchData(enabled: true),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              getTitlesWidget: (value, meta) {
                if (value.toInt() >= 0 && value.toInt() < categories.length) {
                  final name = categories[value.toInt()].key;
                  return Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      name.length > 8 ? '${name.substring(0, 8)}...' : name,
                      style: const TextStyle(fontSize: 9),
                      textAlign: TextAlign.center,
                    ),
                  );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 45,
              getTitlesWidget: (value, meta) {
                if (_privacyMode) {
                  return const Text('***', style: TextStyle(fontSize: 10));
                }
                return Text(
                  '€${(value / 1000).toStringAsFixed(0)}k',
                  style: const TextStyle(fontSize: 10),
                );
              },
            ),
          ),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        borderData: FlBorderData(show: true),
        barGroups: List.generate(
          categories.length,
          (index) => BarChartGroupData(
            x: index,
            barRods: [
              BarChartRodData(
                toY: categories[index].value,
                color: Colors.blue,
                width: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildIncomeExpensePieChart() {
    double totalIncome = 0;
    double totalExpense = 0;
    
    for (var record in _filteredRecords) {
      if (record.type == 'income') {
        totalIncome += record.amount;
      } else {
        totalExpense += record.amount;
      }
    }
    
    if (totalIncome == 0 && totalExpense == 0) {
      final loc = AppLocalizations.of(context)!;
      return Center(child: Text(loc.noDataAvailable));
    }
    
    return PieChart(
      PieChartData(
        sections: [
          PieChartSectionData(
            value: totalIncome,
            title: _privacyMode ? '****' : '€${totalIncome.toStringAsFixed(0)}',
            color: Colors.green,
            radius: 80,
            titleStyle: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          PieChartSectionData(
            value: totalExpense,
            title: _privacyMode ? '****' : '€${totalExpense.toStringAsFixed(0)}',
            color: Colors.red,
            radius: 80,
            titleStyle: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
        ],
        sectionsSpace: 2,
        centerSpaceRadius: 40,
      ),
    );
  }

  Widget _buildTrendLineChart() {
    return _buildRevenueExpenseLineChart();
  }

  Widget _buildCategoryPieChart() {
    final loc = AppLocalizations.of(context)!;
    final categoryTotals = _getCategoryTotals();
    
    if (categoryTotals.isEmpty) {
      return Center(child: Text(loc.noDataAvailable));
    }
    
    final colors = [
      Colors.blue, Colors.green, Colors.orange, Colors.purple, Colors.teal,
    ];
    
    final total = categoryTotals.values.fold(0.0, (sum, value) => sum + value);
    
    return PieChart(
      PieChartData(
        sections: categoryTotals.entries.take(5).toList().asMap().entries.map((entry) {
          final index = entry.key;
          final data = entry.value;
          final percentage = (data.value / total) * 100;
          
          return PieChartSectionData(
            value: data.value,
            title: _privacyMode ? '***' : '${percentage.toStringAsFixed(0)}%',
            color: colors[index % colors.length],
            radius: 60,
            titleStyle: const TextStyle(fontSize: 12, color: Colors.white),
          );
        }).toList(),
        sectionsSpace: 2,
        centerSpaceRadius: 30,
      ),
    );
  }

  Widget _buildSummaryCards() {
    final loc = AppLocalizations.of(context)!;
    
    return Container(
      margin: AppSpacing.paddingMd,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Theme.of(context).colorScheme.primary,
            Theme.of(context).colorScheme.primaryContainer,
          ],
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildSummaryItem(
                loc.totalRevenue,
                totalIncome,
                Colors.green,
                Icons.arrow_upward,
              ),
              _buildSummaryItem(
                loc.totalExpenses,
                totalExpenses,
                Colors.red,
                Icons.arrow_downward,
              ),
            ],
          ),
          const Divider(height: 32, color: Colors.white54),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                '${loc.balance}: ',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.9),
                  fontSize: 16,
                ),
              ),
              Text(
                _formatCurrency(balance),
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryItem(String label, double value, Color color, IconData icon) {
    return Column(
      children: [
        Icon(icon, color: Colors.white, size: 32),
        const SizedBox(height: 8),
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.9),
            fontSize: 14,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          _formatCurrency(value),
          style: const TextStyle(
            color: Colors.white,
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),
      ],
    );
  }

  Widget _buildFiltersSection() {
    final loc = AppLocalizations.of(context)!;
    
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        children: [
          InkWell(
            onTap: () => setState(() => _showFilters = !_showFilters),
            child: Padding(
              padding: AppSpacing.paddingMd,
              child: Row(
                children: [
                  const Icon(Icons.filter_list, size: 20),
                  const SizedBox(width: 8),
                  Text(
                    loc.filters,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const Spacer(),
                  Icon(
                    _showFilters ? Icons.expand_less : Icons.expand_more,
                  ),
                ],
              ),
            ),
          ),
          
          if (_showFilters) ...[
            const Divider(height: 1),
            Padding(
              padding: AppSpacing.paddingMd,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      labelText: loc.filterSearch,
                      prefixIcon: const Icon(Icons.search),
                      border: const OutlineInputBorder(),
                      suffixIcon: _searchText.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear),
                              onPressed: () {
                                _searchController.clear();
                                setState(() {
                                  _searchText = '';
                                  _resetPagination();
                                });
                              },
                            )
                          : null,
                    ),
                    onChanged: (value) {
                      setState(() {
                        _searchText = value;
                        _resetPagination();
                      });
                    },
                  ),
                  AppSpacing.vGapMd,
                  
                  Text(loc.filterType, style: const TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      FilterChip(
                        label: Text(loc.periodAll),
                        selected: _filterType == 'all',
                        onSelected: (selected) {
                          setState(() {
                            _filterType = 'all';
                            _resetPagination();
                          });
                        },
                      ),
                      FilterChip(
                        label: Text(loc.typeIncome),
                        selected: _filterType == 'income',
                        onSelected: (selected) {
                          setState(() {
                            _filterType = 'income';
                            _resetPagination();
                          });
                        },
                      ),
                      FilterChip(
                        label: Text(loc.typeExpense),
                        selected: _filterType == 'expense',
                        onSelected: (selected) {
                          setState(() {
                            _filterType = 'expense';
                            _resetPagination();
                          });
                        },
                      ),
                    ],
                  ),
                  AppSpacing.vGapMd,
                  
                  Text(
                    loc.filterValue,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: loc.minValue,
                            prefixText: '€ ',
                            border: const OutlineInputBorder(),
                          ),
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          onChanged: (value) {
                            setState(() {
                              _minValue = value.isEmpty ? null : double.tryParse(value.replaceAll(',', '.'));
                              _resetPagination();
                            });
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Text('-'),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: loc.maxValue,
                            prefixText: '€ ',
                            border: const OutlineInputBorder(),
                          ),
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          onChanged: (value) {
                            setState(() {
                              _maxValue = value.isEmpty ? null : double.tryParse(value.replaceAll(',', '.'));
                              _resetPagination();
                            });
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildRecordsList() {
    final loc = AppLocalizations.of(context)!;
    
    if (_paginatedRecords.isEmpty) {
      return Center(
        child: Text(loc.noRecordsFound),
      );
    }

    return Column(
      children: [
        Expanded(
          child: ListView.builder(
            itemCount: _paginatedRecords.length,
            itemBuilder: (context, index) {
              final record = _paginatedRecords[index];
              
              return Card(
                margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: record.isIncome ? Colors.green.withOpacity(0.1) : Colors.red.withOpacity(0.1),
                    child: Icon(
                      record.isIncome ? Icons.arrow_upward : Icons.arrow_downward,
                      color: record.isIncome ? Colors.green : Colors.red,
                    ),
                  ),
                  title: Text(record.description),
                  subtitle: Text(
                    '${DateFormat('dd/MM/yyyy').format(record.date)} • ${record.category}',
                    style: const TextStyle(fontSize: 12),
                  ),
                  trailing: Text(
                    _formatCurrency(record.amount),
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      color: record.isIncome ? Colors.green : Colors.red,
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        
        if (_totalPages > 1)
          Padding(
            padding: AppSpacing.paddingMd,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton(
                  icon: const Icon(Icons.chevron_left),
                  onPressed: _currentPage > 1 ? () => _goToPage(_currentPage - 1) : null,
                ),
                Text('$_currentPage / $_totalPages'),
                IconButton(
                  icon: const Icon(Icons.chevron_right),
                  onPressed: _currentPage < _totalPages ? () => _goToPage(_currentPage + 1) : null,
                ),
              ],
            ),
          ),
      ],
    );
  }
}
