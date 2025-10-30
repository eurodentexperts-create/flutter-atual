import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../theme/app_colors.dart';
import '../models/client.dart';

class ServiceOrderFilters extends StatefulWidget {
  final String searchQuery;
  final String statusFilter;
  final String clientFilter;
  final String technicianFilter;
  final String serviceTypeFilter;
  final String dateFrom;
  final String dateTo;
  final String valueFrom;
  final String valueTo;
  final String sortField;
  final String sortDirection;
  final List<Client> clients;
  final List<Map<String, dynamic>> technicians;
  final Function(String) onSearchChanged;
  final Function(String) onStatusFilterChanged;
  final Function(String) onClientFilterChanged;
  final Function(String) onTechnicianFilterChanged;
  final Function(String) onServiceTypeFilterChanged;
  final Function(String) onDateFromChanged;
  final Function(String) onDateToChanged;
  final Function(String) onValueFromChanged;
  final Function(String) onValueToChanged;
  final Function(String) onSortFieldChanged;
  final Function(String) onSortDirectionChanged;
  final VoidCallback onClearFilters;

  const ServiceOrderFilters({
    super.key,
    required this.searchQuery,
    required this.statusFilter,
    required this.clientFilter,
    required this.technicianFilter,
    required this.serviceTypeFilter,
    required this.dateFrom,
    required this.dateTo,
    required this.valueFrom,
    required this.valueTo,
    required this.sortField,
    required this.sortDirection,
    required this.clients,
    required this.technicians,
    required this.onSearchChanged,
    required this.onStatusFilterChanged,
    required this.onClientFilterChanged,
    required this.onTechnicianFilterChanged,
    required this.onServiceTypeFilterChanged,
    required this.onDateFromChanged,
    required this.onDateToChanged,
    required this.onValueFromChanged,
    required this.onValueToChanged,
    required this.onSortFieldChanged,
    required this.onSortDirectionChanged,
    required this.onClearFilters,
  });

  @override
  State<ServiceOrderFilters> createState() => _ServiceOrderFiltersState();
}

class _ServiceOrderFiltersState extends State<ServiceOrderFilters> {
  bool _isExpanded = false;

  int get _activeFiltersCount {
    int count = 0;
    if (widget.searchQuery.isNotEmpty) count++;
    if (widget.statusFilter != 'all') count++;
    if (widget.clientFilter != 'all') count++;
    if (widget.technicianFilter != 'all') count++;
    if (widget.serviceTypeFilter != 'all') count++;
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
                decoration: InputDecoration(
                  hintText: l10n.soSearchPlaceholder,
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
                  Text(l10n.soFilters),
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
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              ),
            ),
            if (_activeFiltersCount > 0) ...[
              const SizedBox(width: 8),
              IconButton(
                onPressed: widget.onClearFilters,
                icon: const Icon(Icons.clear, size: 20),
                tooltip: l10n.soClearFilters,
                color: Colors.red,
              ),
            ],
          ],
        ),

        // Expanded filters panel
        if (_isExpanded) ...[
          const SizedBox(height: 16),
          Card(
            elevation: 2,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    l10n.soAdvancedFilters,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 16),

                  // Row 1: Status, Client, Technician
                  Row(
                    children: [
                      Expanded(
                        child: _buildDropdown(
                          context: context,
                          label: l10n.soFilterStatus,
                          value: widget.statusFilter,
                          items: [
                            {'value': 'all', 'label': l10n.soStatusAll},
                            {'value': 'in_progress', 'label': l10n.soStatusInProgress},
                            {'value': 'completed', 'label': l10n.soStatusCompleted},
                            {'value': 'pending_approval', 'label': l10n.soStatusPendingApproval},
                            {'value': 'approved', 'label': l10n.soStatusApproved},
                            {'value': 'invoiced', 'label': l10n.soStatusInvoiced},
                            {'value': 'paid', 'label': l10n.soStatusPaid},
                          ],
                          onChanged: widget.onStatusFilterChanged,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildDropdown(
                          context: context,
                          label: l10n.soFilterClient,
                          value: widget.clientFilter,
                          items: [
                            {'value': 'all', 'label': l10n.soStatusAll},
                            ...widget.clients.map((c) => {
                                  'value': c.id.toString(),
                                  'label': c.name,
                                }),
                          ],
                          onChanged: widget.onClientFilterChanged,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildDropdown(
                          context: context,
                          label: l10n.soFilterTechnician,
                          value: widget.technicianFilter,
                          items: [
                            {'value': 'all', 'label': l10n.soStatusAll},
                            ...widget.technicians.map((t) => {
                                  'value': t['id'].toString(),
                                  'label': t['name'],
                                }),
                          ],
                          onChanged: widget.onTechnicianFilterChanged,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Row 2: Service Type, Date Range
                  Row(
                    children: [
                      Expanded(
                        child: _buildDropdown(
                          context: context,
                          label: l10n.soFilterServiceType,
                          value: widget.serviceTypeFilter,
                          items: [
                            {'value': 'all', 'label': l10n.soStatusAll},
                            {'value': 'amassado', 'label': l10n.soTypeAmassado},
                            {'value': 'granizo', 'label': l10n.soTypeGranizo},
                            {'value': 'outros', 'label': l10n.soTypeOutros},
                          ],
                          onChanged: widget.onServiceTypeFilterChanged,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildDateField(
                          context: context,
                          label: l10n.soFilterDateFrom,
                          value: widget.dateFrom,
                          onChanged: widget.onDateFromChanged,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildDateField(
                          context: context,
                          label: l10n.soFilterDateTo,
                          value: widget.dateTo,
                          onChanged: widget.onDateToChanged,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Row 3: Value Range
                  Row(
                    children: [
                      Expanded(
                        child: _buildTextField(
                          label: l10n.soFilterValueMin,
                          value: widget.valueFrom,
                          onChanged: widget.onValueFromChanged,
                          keyboardType: TextInputType.number,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildTextField(
                          label: l10n.soFilterValueMax,
                          value: widget.valueTo,
                          onChanged: widget.onValueToChanged,
                          keyboardType: TextInputType.number,
                        ),
                      ),
                      const Expanded(child: SizedBox()),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Sorting section
                  const Divider(),
                  const SizedBox(height: 12),
                  Text(
                    l10n.soSorting,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildSortChip(l10n.soSortDate, 'date'),
                      _buildSortChip(l10n.soSortClient, 'client'),
                      _buildSortChip(l10n.soSortTechnician, 'technician'),
                      _buildSortChip(l10n.soSortStatus, 'status'),
                      _buildSortChip(l10n.soSortValue, 'value'),
                      _buildSortChip(l10n.soSortVehicle, 'vehicle'),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildDropdown({
    required BuildContext context,
    required String label,
    required String value,
    required List<Map<String, String>> items,
    required Function(String) onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 4),
        DropdownButtonFormField<String>(
          value: value,
          decoration: InputDecoration(
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            isDense: true,
          ),
          items: items.map((item) {
            return DropdownMenuItem<String>(
              value: item['value'],
              child: Text(
                item['label']!,
                style: const TextStyle(fontSize: 13),
                overflow: TextOverflow.ellipsis,
              ),
            );
          }).toList(),
          onChanged: (val) => onChanged(val ?? 'all'),
        ),
      ],
    );
  }

  Widget _buildDateField({
    required BuildContext context,
    required String label,
    required String value,
    required Function(String) onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 4),
        TextField(
          decoration: InputDecoration(
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            isDense: true,
            suffixIcon: const Icon(Icons.calendar_today, size: 16),
          ),
          readOnly: true,
          onTap: () async {
            final DateTime? picked = await showDatePicker(
              context: context,
              initialDate: value.isNotEmpty ? DateTime.parse(value) : DateTime.now(),
              firstDate: DateTime(2020),
              lastDate: DateTime(2030),
            );
            if (picked != null) {
              onChanged(picked.toIso8601String().split('T')[0]);
            }
          },
          controller: TextEditingController(text: value),
        ),
      ],
    );
  }

  Widget _buildTextField({
    required String label,
    required String value,
    required Function(String) onChanged,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 4),
        TextField(
          decoration: InputDecoration(
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            isDense: true,
          ),
          keyboardType: keyboardType,
          onChanged: onChanged,
          controller: TextEditingController(text: value),
        ),
      ],
    );
  }

  Widget _buildSortChip(String label, String field) {
    final bool isActive = widget.sortField == field;
    return FilterChip(
      label: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label),
          if (isActive) ...[
            const SizedBox(width: 4),
            Icon(
              widget.sortDirection == 'asc' ? Icons.arrow_upward : Icons.arrow_downward,
              size: 14,
            ),
          ],
        ],
      ),
      selected: isActive,
      onSelected: (_) {
        if (isActive) {
          // Toggle direction
          widget.onSortDirectionChanged(
            widget.sortDirection == 'asc' ? 'desc' : 'asc',
          );
        } else {
          // Change field
          widget.onSortFieldChanged(field);
        }
      },
      selectedColor: AppColors.primary.withOpacity(0.2),
    );
  }
}
