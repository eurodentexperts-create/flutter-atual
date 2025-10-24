import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../utils/budget_utils.dart';
import '../models/client.dart';

class BudgetFiltersWidget extends StatefulWidget {
  final String statusFilter;
  final String clientFilter;
  final String dateFrom;
  final String dateTo;
  final String valueFrom;
  final String valueTo;
  final List<Client> clients;
  final VoidCallback onClearFilters;
  final Function(String) onStatusFilterChanged;
  final Function(String) onClientFilterChanged;
  final Function(String) onDateFromChanged;
  final Function(String) onDateToChanged;
  final Function(String) onValueFromChanged;
  final Function(String) onValueToChanged;

  const BudgetFiltersWidget({
    super.key,
    required this.statusFilter,
    required this.clientFilter,
    required this.dateFrom,
    required this.dateTo,
    required this.valueFrom,
    required this.valueTo,
    required this.clients,
    required this.onClearFilters,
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

  int _getActiveFiltersCount() {
    int count = 0;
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
    final activeCount = _getActiveFiltersCount();

    return Card(
      elevation: 2,
      child: Column(
        children: [
          ListTile(
            leading: const Icon(Icons.filter_list, color: AppColors.primary),
            title: const Text(
              'Filtros Avançados',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (activeCount > 0)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '$activeCount',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                const SizedBox(width: 8),
                Icon(_isExpanded ? Icons.expand_less : Icons.expand_more),
              ],
            ),
            onTap: () {
              setState(() {
                _isExpanded = !_isExpanded;
              });
            },
          ),
          if (_isExpanded)
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Status filter
                  DropdownButtonFormField<String>(
                    value: widget.statusFilter,
                    decoration: const InputDecoration(
                      labelText: 'Status',
                      border: OutlineInputBorder(),
                      prefixIcon: Icon(Icons.check_circle_outline),
                    ),
                    items: [
                      const DropdownMenuItem(value: 'all', child: Text('Todos os status')),
                      ...BudgetUtils.getAllStatuses().map((status) {
                        return DropdownMenuItem(
                          value: status,
                          child: Text(BudgetUtils.getStatusName(status)),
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
                    decoration: const InputDecoration(
                      labelText: 'Cliente',
                      border: OutlineInputBorder(),
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    items: [
                      const DropdownMenuItem(value: 'all', child: Text('Todos os clientes')),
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
                  const Text(
                    'Período',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          decoration: const InputDecoration(
                            labelText: 'De',
                            border: OutlineInputBorder(),
                            prefixIcon: Icon(Icons.calendar_today),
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
                          decoration: const InputDecoration(
                            labelText: 'Até',
                            border: OutlineInputBorder(),
                            prefixIcon: Icon(Icons.calendar_today),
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
                  const Text(
                    'Valor (€)',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          decoration: const InputDecoration(
                            labelText: 'Mínimo',
                            border: OutlineInputBorder(),
                            prefixIcon: Icon(Icons.euro),
                          ),
                          keyboardType: TextInputType.number,
                          onChanged: widget.onValueFromChanged,
                          controller: TextEditingController(text: widget.valueFrom),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextFormField(
                          decoration: const InputDecoration(
                            labelText: 'Máximo',
                            border: OutlineInputBorder(),
                            prefixIcon: Icon(Icons.euro),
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
                  if (activeCount > 0)
                    OutlinedButton.icon(
                      onPressed: widget.onClearFilters,
                      icon: const Icon(Icons.clear),
                      label: const Text('Limpar Filtros'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.destructive,
                      ),
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
