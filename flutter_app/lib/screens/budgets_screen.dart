import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/budget_provider.dart';
import '../providers/client_provider.dart';
import '../providers/auth_provider.dart';
import '../models/budget.dart';
import '../models/client.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../utils/budget_utils.dart';
import '../utils/toast_utils.dart';
import '../utils/budget_pdf_generator.dart';
import '../widgets/budget_filters.dart';
import '../widgets/skeleton_loading.dart';
import '../widgets/empty_state.dart';
import 'budget_details_screen.dart';
import 'add_budget_screen.dart';

class BudgetsScreen extends StatefulWidget {
  const BudgetsScreen({super.key});

  @override
  State<BudgetsScreen> createState() => _BudgetsScreenState();
}

class _BudgetsScreenState extends State<BudgetsScreen> {
  // Filter states
  String _searchQuery = '';
  String _statusFilter = 'all';
  String _clientFilter = 'all';
  String _dateFrom = '';
  String _dateTo = '';
  String _valueFrom = '';
  String _valueTo = '';

  // Sorting states
  String _sortField = 'date';
  String _sortDirection = 'desc';

  // Pagination
  final int _itemsPerPage = 20;
  int _currentPage = 1;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<BudgetProvider>().fetchBudgets();
      context.read<ClientProvider>().fetchClients();
    });
  }

  void _clearFilters() {
    setState(() {
      _searchQuery = '';
      _statusFilter = 'all';
      _clientFilter = 'all';
      _dateFrom = '';
      _dateTo = '';
      _valueFrom = '';
      _valueTo = '';
      _currentPage = 1;
    });
  }

  List<Budget> _getFilteredAndSortedBudgets(List<Budget> budgets, List<Client> clients) {
    // Apply filters
    var filtered = budgets.where((budget) {
      // Search filter
      if (_searchQuery.isNotEmpty) {
        final searchLower = _searchQuery.toLowerCase();
        final searchableText = [
          budget.clientName ?? '',
          budget.vehicle,
          budget.plate ?? '',
          budget.chassis ?? '',
        ].join(' ').toLowerCase();

        if (!searchableText.contains(searchLower)) return false;
      }

      // Status filter
      if (_statusFilter != 'all' && budget.status != _statusFilter) return false;

      // Client filter
      if (_clientFilter != 'all' && budget.clientId.toString() != _clientFilter) return false;

      // Date from filter
      if (_dateFrom.isNotEmpty) {
        final fromDate = DateTime.parse(_dateFrom);
        if (budget.date.isBefore(fromDate)) return false;
      }

      // Date to filter
      if (_dateTo.isNotEmpty) {
        final toDate = DateTime.parse(_dateTo);
        if (budget.date.isAfter(toDate)) return false;
      }

      // Value from filter
      if (_valueFrom.isNotEmpty) {
        final minValue = double.tryParse(_valueFrom) ?? 0;
        final budgetValue = budget.totalValue ?? 0;
        if (budgetValue < minValue) return false;
      }

      // Value to filter
      if (_valueTo.isNotEmpty) {
        final maxValue = double.tryParse(_valueTo) ?? double.infinity;
        final budgetValue = budget.totalValue ?? 0;
        if (budgetValue > maxValue) return false;
      }

      return true;
    }).toList();

    // Apply sorting
    filtered.sort((a, b) {
      dynamic aValue, bValue;

      switch (_sortField) {
        case 'date':
          aValue = a.date;
          bValue = b.date;
          break;
        case 'client':
          aValue = (a.clientName ?? '').toLowerCase();
          bValue = (b.clientName ?? '').toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'value':
          aValue = a.totalValue ?? 0;
          bValue = b.totalValue ?? 0;
          break;
        case 'vehicle':
          aValue = a.vehicle.toLowerCase();
          bValue = b.vehicle.toLowerCase();
          break;
        default:
          return 0;
      }

      if (aValue is Comparable && bValue is Comparable) {
        final comparison = aValue.compareTo(bValue);
        return _sortDirection == 'asc' ? comparison : -comparison;
      }
      return 0;
    });

    return filtered;
  }

  Future<void> _handleDownloadPDF(BuildContext context, Budget budget) async {
    final l10n = AppLocalizations.of(context)!;
    try {
      ToastUtils.showInfo(l10n.budgetGeneratingPdf);
      
      // Capture providers before async operations
      final budgetProvider = context.read<BudgetProvider>();
      final clientProvider = context.read<ClientProvider>();
      
      // Load complete budget details (including vehicleDamage and vehicleImage)
      final completebudget = await budgetProvider.getBudgetById(budget.id);
      
      final clients = clientProvider.clients;
      
      final client = clients.firstWhere(
        (c) => c.id == completebudget.clientId,
        orElse: () => throw Exception(l10n.budgetClientNotFound),
      );
      
      final pdfFile = await BudgetPdfGenerator.generatePdf(completebudget, client);
      
      await BudgetPdfGenerator.savePdf(pdfFile);
      
      if (context.mounted) {
        ToastUtils.showSuccess(l10n.budgetPdfSuccess);
      }
    } catch (e) {
      if (context.mounted) {
        ToastUtils.showError('${l10n.budgetPdfError}: $e');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authProvider = context.watch<AuthProvider>();
    final user = authProvider.user;
    final isManager = user?.role == 'manager';

    return Consumer2<BudgetProvider, ClientProvider>(
      builder: (context, budgetProvider, clientProvider, child) {
        final allBudgets = budgetProvider.budgets;
        final clients = clientProvider.clients;

        // Apply filters and sorting
        final filteredBudgets = _getFilteredAndSortedBudgets(allBudgets, clients);

        // Apply pagination with page clamping
        final totalPages = filteredBudgets.isEmpty ? 1 : (filteredBudgets.length / _itemsPerPage).ceil();

        // Clamp current page to valid range
        if (_currentPage > totalPages && totalPages > 0) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted && _currentPage > totalPages) {
              setState(() {
                _currentPage = totalPages;
              });
            }
          });
        }

        final startIndex = (_currentPage - 1) * _itemsPerPage;
        final endIndex = (startIndex + _itemsPerPage).clamp(0, filteredBudgets.length);
        final paginatedBudgets = filteredBudgets.sublist(startIndex, endIndex);

        return Stack(
          children: [
            Column(
              children: [
                // Search bar and filters
                Padding(
                  padding: AppSpacing.paddingMd,
                  child: BudgetFiltersWidget(
                    searchQuery: _searchQuery,
                    statusFilter: _statusFilter,
                    clientFilter: _clientFilter,
                    dateFrom: _dateFrom,
                    dateTo: _dateTo,
                    valueFrom: _valueFrom,
                    valueTo: _valueTo,
                    clients: clients,
                    onClearFilters: _clearFilters,
                    onSearchChanged: (value) {
                      setState(() {
                        _searchQuery = value;
                        _currentPage = 1;
                      });
                    },
                    onStatusFilterChanged: (value) {
                      setState(() {
                        _statusFilter = value;
                        _currentPage = 1;
                      });
                    },
                    onClientFilterChanged: (value) {
                      setState(() {
                        _clientFilter = value;
                        _currentPage = 1;
                      });
                    },
                    onDateFromChanged: (value) {
                      setState(() {
                        _dateFrom = value;
                        _currentPage = 1;
                      });
                    },
                    onDateToChanged: (value) {
                      setState(() {
                        _dateTo = value;
                        _currentPage = 1;
                      });
                    },
                    onValueFromChanged: (value) {
                      setState(() {
                        _valueFrom = value;
                        _currentPage = 1;
                      });
                    },
                    onValueToChanged: (value) {
                      setState(() {
                        _valueTo = value;
                        _currentPage = 1;
                      });
                    },
                  ),
                ),

                // Budget list
                Expanded(
                  child: budgetProvider.isLoading
                      ? SkeletonLoading.list(itemCount: 5)
                      : filteredBudgets.isEmpty
                          ? EmptyState(
                              icon: Icons.description_outlined,
                              message: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? l10n.budgetNoBudgetsFiltered
                                  : l10n.budgetNoBudgets,
                              description: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? l10n.budgetClearFiltersDesc
                                  : null,
                              actionLabel: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? l10n.budgetClearFilters
                                  : null,
                              onAction: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? _clearFilters
                                  : null,
                            )
                          : Column(
                              children: [
                                Expanded(
                                  child: RefreshIndicator(
                                    onRefresh: () => budgetProvider.fetchBudgets(),
                                    child: ListView.builder(
                                      padding: const EdgeInsets.symmetric(horizontal: 16),
                                      itemCount: paginatedBudgets.length,
                                      itemBuilder: (context, index) {
                                        final budget = paginatedBudgets[index];
                                        return _buildBudgetCard(budget, isManager);
                                      },
                                    ),
                                  ),
                                ),

                                // Pagination controls
                                if (totalPages > 1)
                                  Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          l10n.budgetPageInfo(_currentPage, totalPages, filteredBudgets.length),
                                          style: const TextStyle(fontSize: 12),
                                        ),
                                        Row(
                                          children: [
                                            IconButton(
                                              onPressed: _currentPage > 1
                                                  ? () => setState(() => _currentPage--)
                                                  : null,
                                              icon: const Icon(Icons.chevron_left, size: 24),
                                              padding: const EdgeInsets.all(12),
                                            ),
                                            Text('$_currentPage'),
                                            IconButton(
                                              onPressed: _currentPage < totalPages
                                                  ? () => setState(() => _currentPage++)
                                                  : null,
                                              icon: const Icon(Icons.chevron_right, size: 24),
                                              padding: const EdgeInsets.all(12),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                ),
              ],
            ),

            // FAB
            if (!isManager)
              Positioned(
                right: 16,
                bottom: 80,
                child: FloatingActionButton(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (context) => const AddBudgetScreen(),
                      ),
                    ).then((result) {
                      if (result == true) {
                        budgetProvider.fetchBudgets();
                      }
                    });
                  },
                  child: const Icon(Icons.add),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildSortChip(String label, String field) {
    final isSelected = _sortField == field;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(label),
            if (isSelected)
              Icon(
                _sortDirection == 'asc' ? Icons.arrow_upward : Icons.arrow_downward,
                size: 16,
              ),
          ],
        ),
        selected: isSelected,
        onSelected: (selected) {
          setState(() {
            if (_sortField == field) {
              _sortDirection = _sortDirection == 'asc' ? 'desc' : 'asc';
            } else {
              _sortField = field;
              _sortDirection = 'desc';
            }
            _currentPage = 1;
          });
        },
      ),
    );
  }

  Widget _buildBudgetCard(Budget budget, bool isManager) {
    final l10n = AppLocalizations.of(context)!;
    final statusColor = BudgetUtils.getStatusColor(budget.status);
    final statusName = BudgetUtils.getStatusName(context, budget.status);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header row
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                // Left: Budget number + status badge
                Expanded(
                  flex: 3,
                  child: Row(
                    children: [
                      Text(
                        '#ORC-${budget.id.toString().padLeft(3, '0')}',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: statusColor.withOpacity(0.15),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: statusColor.withOpacity(0.3)),
                          ),
                          child: Text(
                            statusName,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: statusColor,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),

                // Right: Value
                if (budget.totalValue != null && !isManager)
                  Expanded(
                    flex: 2,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Row(
                            children: [
                              const Icon(Icons.euro, size: 14, color: AppColors.success),
                              const SizedBox(width: 2),
                              Text(
                                budget.totalValue!.toStringAsFixed(2),
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                  color: AppColors.success,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),

            // Client name
            Text(
              budget.clientName ?? l10n.budgetClientNotFound,
              style: const TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 15,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),

            // Vehicle + plate
            Text(
              '${budget.vehicle}${budget.plate != null ? ' - ${budget.plate}' : ''}',
              style: TextStyle(
                fontSize: 13,
                color: Colors.grey[600],
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            
            // Chassis if available
            if (budget.chassis != null && budget.chassis!.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  '${l10n.budgetChassisLabel}: ${budget.chassis}',
                  style: TextStyle(
                    fontSize: 11,
                    color: Colors.grey[500],
                    fontFamily: 'monospace',
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            
            const SizedBox(height: 8),

            // Bottom row: date + created date
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(Icons.calendar_today, size: 12, color: Colors.grey),
                    const SizedBox(width: 4),
                    Text(
                      DateFormat('dd/MM/yyyy').format(budget.date),
                      style: const TextStyle(fontSize: 11, color: Colors.grey),
                    ),
                  ],
                ),
                Text(
                  '${l10n.budgetCreatedLabel}: ${DateFormat('dd/MM/yyyy').format(budget.createdAt)}',
                  style: const TextStyle(fontSize: 10, color: Colors.grey),
                ),
              ],
            ),
            
            const SizedBox(height: 12),

            // Action buttons
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => BudgetDetailsScreen(budgetId: budget.id),
                        ),
                      ).then((result) {
                        if (result == true) {
                          context.read<BudgetProvider>().fetchBudgets();
                        }
                      });
                    },
                    icon: const Icon(Icons.visibility, size: 24),
                    label: Text(l10n.budgetViewDetails),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.primary,
                      minimumSize: const Size(48, 48),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _handleDownloadPDF(context, budget),
                    icon: const Icon(Icons.picture_as_pdf, size: 24),
                    label: Text(l10n.budgetDownloadPdf),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.destructive,
                      minimumSize: const Size(48, 48),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
