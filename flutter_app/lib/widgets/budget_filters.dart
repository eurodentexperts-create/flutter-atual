import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../theme/app_colors.dart';
import '../utils/budget_utils.dart';
import '../models/client.dart';

class BudgetFiltersWidget extends StatefulWidget {
  final String searchQuery;
  final String statusFilter;
  final String clientFilter;
  final String dateFrom;
  final String dateTo;
  final String valueFrom;
  final String valueTo;
  final List<Client> clients;
  final VoidCallback onClearFilters;
  final Function(String) onSearchChanged;
  final Function(String) onStatusFilterChanged;
  final Function(String) onClientFilterChanged;
  final Function(String) onDateFromChanged;
  final Function(String) onDateToChanged;
  final Function(String) onValueFromChanged;
  final Function(String) onValueToChanged;

  const BudgetFiltersWidget({
    super.key,
    required this.searchQuery,
    required this.statusFilter,
    required this.clientFilter,
    required this.dateFrom,
    required this.dateTo,
    required this.valueFrom,
    required this.valueTo,
    required this.clients,
    required this.onClearFilters,
    required this.onSearchChanged,
    required this.onStatusFilterChanged,
    required this.onClientFilterChanged,
    required this.onDateFromChanged,
    required this.onDateToChanged,
    required this.onValueFromChanged,
    required this.onValueToChanged,
  });

  @override
  State<BudgetFiltersWidget> createState() => _BudgetFiltersWidgetState();
}

class _BudgetFiltersWidgetState extends State<BudgetFiltersWidget> {
  bool _isExpanded = false;
  late TextEditingController _searchController;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController(text: widget.searchQuery);
  }

  @override
  void didUpdateWidget(BudgetFiltersWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.searchQuery != oldWidget.searchQuery) {
      _searchController.text = widget.searchQuery;
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  int get _activeFiltersCount {
    int count = 0;
    if (widget.searchQuery.isNotEmpty) count++;
    if (widget.statusFilter != 'all') count++;
    if (widget.clientFilter != 'all') count++;
    if (widget.dateFrom.isNotEmpty) count++;
    if (widget.dateTo.isNotEmpty) count++;
    if (widget.valueFrom.isNotEmpty) count++;
    if (widget.valueTo.isNotEmpty) count++;
    return count;
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    
    return Column(
      children: [
        // Search bar and filter button
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: l10n.budgetFilterSearchHint,
                  prefixIcon: const Icon(Icons.search, size: 20),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                ),
                onChanged: widget.onSearchChanged,
              ),
            ),
            const SizedBox(width: 8),
            // Filter button
            ElevatedButton.icon(
              onPressed: () {
                setState(() {
                  _isExpanded = !_isExpanded;
                });
              },
              icon: const Icon(Icons.filter_list, size: 18),
              label: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(l10n.filters),
                  if (_activeFiltersCount > 0) ...[
                    const SizedBox(width: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primary,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        '$_activeFiltersCount',
                        style: const TextStyle(fontSize: 11, color: Colors.white),
                      ),
                    ),
                  ],
                ],
              ),
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              ),
            ),
          ],
        ),
        if (_isExpanded) ...[
          const SizedBox(height: 12),
          Card(
            elevation: 2,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Status filter
                  DropdownButtonFormField<String>(
                    value: widget.statusFilter,
                    decoration: InputDecoration(
                      labelText: l10n.budgetFilterStatus,
                      border: const OutlineInputBorder(),
                      prefixIcon: const Icon(Icons.check_circle_outline),
                    ),
                    items: [
                      DropdownMenuItem(value: 'all', child: Text(l10n.budgetFilterAllStatuses)),
                      ...BudgetUtils.getAllStatuses().map((status) {
                        return DropdownMenuItem(
                          value: status,
                          child: Text(BudgetUtils.getStatusName(context, status)),
                        );
                      }),
                    ],
                    onChanged: (value) {
                      if (value != null) widget.onStatusFilterChanged(value);
                    },
                  ),
                  const SizedBox(height: 12),

                  // Client filter
                  DropdownButtonFormField<String>(
                    value: widget.clientFilter,
                    decoration: InputDecoration(
                      labelText: l10n.budgetFilterClient,
                      border: const OutlineInputBorder(),
                      prefixIcon: const Icon(Icons.person_outline),
                    ),
                    items: [
                      DropdownMenuItem(value: 'all', child: Text(l10n.budgetFilterAllClients)),
                      ...widget.clients.map((client) {
                        return DropdownMenuItem(
                          value: client.id.toString(),
                          child: Text(client.name),
                        );
                      }),
                    ],
                    onChanged: (value) {
                      if (value != null) widget.onClientFilterChanged(value);
                    },
                  ),
                  const SizedBox(height: 12),

                  // Date range
                  Text(
                    l10n.budgetFilterPeriod,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: l10n.budgetFilterFrom,
                            border: const OutlineInputBorder(),
                            prefixIcon: const Icon(Icons.calendar_today),
                          ),
                          readOnly: true,
                          onTap: () async {
                            final date = await showDatePicker(
                              context: context,
                              initialDate: widget.dateFrom.isNotEmpty
                                  ? DateTime.parse(widget.dateFrom)
                                  : DateTime.now(),
                              firstDate: DateTime(2020),
                              lastDate: DateTime(2100),
                            );
                            if (date != null) {
                              widget.onDateFromChanged(date.toIso8601String().split('T')[0]);
                            }
                          },
                          controller: TextEditingController(
                            text: widget.dateFrom.isNotEmpty
                                ? widget.dateFrom.split('T')[0]
                                : '',
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: l10n.budgetFilterTo,
                            border: const OutlineInputBorder(),
                            prefixIcon: const Icon(Icons.calendar_today),
                          ),
                          readOnly: true,
                          onTap: () async {
                            final date = await showDatePicker(
                              context: context,
                              initialDate: widget.dateTo.isNotEmpty
                                  ? DateTime.parse(widget.dateTo)
                                  : DateTime.now(),
                              firstDate: DateTime(2020),
                              lastDate: DateTime(2100),
                            );
                            if (date != null) {
                              widget.onDateToChanged(date.toIso8601String().split('T')[0]);
                            }
                          },
                          controller: TextEditingController(
                            text: widget.dateTo.isNotEmpty
                                ? widget.dateTo.split('T')[0]
                                : '',
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Value range
                  Text(
                    l10n.budgetFilterValue,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: l10n.budgetFilterMinimum,
                            border: const OutlineInputBorder(),
                            prefixIcon: const Icon(Icons.euro),
                          ),
                          keyboardType: TextInputType.number,
                          onChanged: widget.onValueFromChanged,
                          controller: TextEditingController(text: widget.valueFrom),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextFormField(
                          decoration: InputDecoration(
                            labelText: l10n.budgetFilterMaximum,
                            border: const OutlineInputBorder(),
                            prefixIcon: const Icon(Icons.euro),
                          ),
                          keyboardType: TextInputType.number,
                          onChanged: widget.onValueToChanged,
                          controller: TextEditingController(text: widget.valueTo),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Clear filters button
                  if (_activeFiltersCount > 0)
                    OutlinedButton.icon(
                      onPressed: widget.onClearFilters,
                      icon: const Icon(Icons.clear),
                      label: Text(l10n.budgetFilterClearFilters),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.destructive,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}
