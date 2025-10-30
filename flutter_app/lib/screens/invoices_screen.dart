import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/invoice_provider.dart';
import '../models/invoice.dart';
import '../theme/app_spacing.dart';
import '../utils/toast_utils.dart';
import '../widgets/skeleton_loading.dart';

class InvoicesScreen extends StatefulWidget {
  const InvoicesScreen({super.key});

  @override
  State<InvoicesScreen> createState() => _InvoicesScreenState();
}

class _InvoicesScreenState extends State<InvoicesScreen> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<InvoiceProvider>().fetchInvoices();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _handleRefresh() async {
    await context.read<InvoiceProvider>().fetchInvoices();
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(loc.translate('invoices_title')),
            Text(
              loc.translate('invoices_subtitle'),
              style: const TextStyle(fontSize: 12),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.download, size: 24),
            tooltip: loc.translate('export_saft_action'),
            onPressed: () => _showExportSaftDialog(context),
            padding: const EdgeInsets.all(12),
          ),
          IconButton(
            icon: const Icon(Icons.refresh, size: 24),
            tooltip: loc.translate('refreshing'),
            onPressed: _handleRefresh,
            padding: const EdgeInsets.all(12),
          ),
        ],
      ),
      body: Column(
        children: [
          _buildSearchBar(context, loc),
          _buildStatusFilters(context, loc),
          Expanded(
            child: Consumer<InvoiceProvider>(
              builder: (context, provider, child) {
                if (provider.isLoading) {
                  return SkeletonLoading.list(itemCount: 5);
                }

                final invoices = provider.paginatedInvoices;

                if (invoices.isEmpty) {
                  return _buildEmptyState(context, loc);
                }

                return RefreshIndicator(
                  onRefresh: _handleRefresh,
                  child: Column(
                    children: [
                      Expanded(
                        child: ListView.builder(
                          padding: AppSpacing.horizontalMd,
                          itemCount: invoices.length,
                          itemBuilder: (context, index) {
                            return _buildInvoiceCard(context, invoices[index], loc);
                          },
                        ),
                      ),
                      _buildPaginationControls(context, provider, loc),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showCreateInvoiceDialog(context),
        icon: const Icon(Icons.add),
        label: Text(loc.translate('create_invoice')),
      ),
    );
  }

  Widget _buildSearchBar(BuildContext context, AppLocalizations loc) {
    return Padding(
      padding: AppSpacing.paddingMd,
      child: TextField(
        controller: _searchController,
        decoration: InputDecoration(
          hintText: loc.translate('filter_by_search'),
          prefixIcon: const Icon(Icons.search),
          border: OutlineInputBorder(
            borderRadius: AppSpacing.borderRadiusMd,
          ),
          suffixIcon: _searchController.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.clear, size: 24),
                  onPressed: () {
                    _searchController.clear();
                    context.read<InvoiceProvider>().setSearchText('');
                  },
                  padding: const EdgeInsets.all(12),
                )
              : null,
        ),
        onChanged: (value) {
          context.read<InvoiceProvider>().setSearchText(value);
        },
      ),
    );
  }

  Widget _buildStatusFilters(BuildContext context, AppLocalizations loc) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: AppSpacing.horizontalMd,
      child: Row(
        children: [
          _buildFilterChip(context, loc, 'all', loc.translate('all_invoices')),
          AppSpacing.hGapSm,
          _buildFilterChip(context, loc, 'draft', loc.translate('invoice_status_draft')),
          AppSpacing.hGapSm,
          _buildFilterChip(context, loc, 'issued', loc.translate('invoice_status_issued')),
          AppSpacing.hGapSm,
          _buildFilterChip(context, loc, 'paid', loc.translate('invoice_status_paid')),
          AppSpacing.hGapSm,
          _buildFilterChip(context, loc, 'cancelled', loc.translate('invoice_status_cancelled')),
        ],
      ),
    );
  }

  Widget _buildFilterChip(BuildContext context, AppLocalizations loc, String status, String label) {
    final provider = context.watch<InvoiceProvider>();
    final isSelected = provider.statusFilter == status;

    return FilterChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (selected) {
        context.read<InvoiceProvider>().setStatusFilter(status);
      },
      selectedColor: Theme.of(context).colorScheme.primaryContainer,
    );
  }

  Widget _buildEmptyState(BuildContext context, AppLocalizations loc) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.receipt_long_outlined,
            size: 80,
            color: Colors.grey[400],
          ),
          const SizedBox(height: 16),
          Text(
            loc.translate('no_invoices_found'),
            style: TextStyle(
              fontSize: 18,
              color: Colors.grey[600],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInvoiceCard(BuildContext context, Invoice invoice, AppLocalizations loc) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ExpansionTile(
        leading: Icon(
          invoice.getStatusIcon(),
          color: invoice.getStatusColor(),
          size: 32,
        ),
        title: Text(
          invoice.invoiceNumber,
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(invoice.managerFiscalName),
            Text(
              DateFormat('dd/MM/yyyy').format(invoice.issueDate),
              style: const TextStyle(fontSize: 12),
            ),
            Text(
              '${loc.translate('invoice_total')}: € ${invoice.total.toStringAsFixed(2)}',
              style: const TextStyle(
                fontWeight: FontWeight.w500,
                fontSize: 13,
              ),
            ),
          ],
        ),
        trailing: Chip(
          label: Text(
            invoice.statusDisplayName,
            style: const TextStyle(fontSize: 11),
          ),
          backgroundColor: invoice.getStatusColor().withOpacity(0.2),
        ),
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildInfoRow(loc, loc.translate('invoice_serie'), invoice.serie),
                _buildInfoRow(loc, loc.translate('manager_nif'), invoice.managerNif),
                _buildInfoRow(loc, loc.translate('invoice_subtotal'), '€ ${invoice.subtotal.toStringAsFixed(2)}'),
                _buildInfoRow(loc, loc.translate('invoice_vat'), '€ ${invoice.vatAmount.toStringAsFixed(2)}'),
                if (invoice.notes != null && invoice.notes!.isNotEmpty)
                  _buildInfoRow(loc, loc.translate('invoice_notes'), invoice.notes!),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    if (invoice.canEdit)
                      ElevatedButton.icon(
                        onPressed: () => _showEditInvoiceDialog(context, invoice),
                        icon: const Icon(Icons.edit, size: 24),
                        label: Text(loc.translate('edit')),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.blue,
                          foregroundColor: Colors.white,
                          minimumSize: const Size(48, 48),
                        ),
                      ),
                    ElevatedButton.icon(
                      onPressed: () => _handleDownloadPdf(context, invoice),
                      icon: const Icon(Icons.download, size: 24),
                      label: Text(loc.translate('download_pdf_action')),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green,
                        foregroundColor: Colors.white,
                        minimumSize: const Size(48, 48),
                      ),
                    ),
                    if (invoice.canCancel)
                      ElevatedButton.icon(
                        onPressed: () => _handleCancelInvoice(context, invoice),
                        icon: const Icon(Icons.cancel, size: 24),
                        label: Text(loc.translate('cancel_invoice_action')),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.red,
                          foregroundColor: Colors.white,
                          minimumSize: const Size(48, 48),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(AppLocalizations loc, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              '$label:',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
          Expanded(
            child: Text(value),
          ),
        ],
      ),
    );
  }

  Widget _buildPaginationControls(BuildContext context, InvoiceProvider provider, AppLocalizations loc) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 4,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          IconButton(
            onPressed: provider.currentPage > 1
                ? () => provider.setCurrentPage(provider.currentPage - 1)
                : null,
            icon: const Icon(Icons.chevron_left, size: 24),
            padding: const EdgeInsets.all(12),
          ),
          Text(
            '${loc.translate('page')} ${provider.currentPage} / ${provider.totalPages}',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          IconButton(
            onPressed: provider.currentPage < provider.totalPages
                ? () => provider.setCurrentPage(provider.currentPage + 1)
                : null,
            icon: const Icon(Icons.chevron_right, size: 24),
            padding: const EdgeInsets.all(12),
          ),
        ],
      ),
    );
  }

  Future<void> _handleDownloadPdf(BuildContext context, Invoice invoice) async {
    final loc = AppLocalizations.of(context)!;
    final provider = context.read<InvoiceProvider>();
    
    try {
      final filePath = await provider.downloadInvoicePdf(invoice.id, 'pt');
      if (context.mounted) {
        final fileName = filePath.split('/').last;
        ToastUtils.showSuccess('${loc.translate('pdf_download_success')}: $fileName');
      }
    } catch (e) {
      if (context.mounted) {
        ToastUtils.showError('${loc.translate('error_loading')}: $e');
      }
    }
  }

  Future<void> _handleCancelInvoice(BuildContext context, Invoice invoice) async {
    final loc = AppLocalizations.of(context)!;
    
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(loc.translate('confirm_cancel_invoice')),
        content: Text(loc.translate('cancel_invoice_warning')),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(loc.translate('cancel')),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: Text(loc.translate('cancel_invoice_action')),
          ),
        ],
      ),
    );

    if (confirmed == true && context.mounted) {
      try {
        await context.read<InvoiceProvider>().cancelInvoice(invoice.id);
        if (context.mounted) {
          ToastUtils.showSuccess(loc.translate('invoice_cancelled_success'));
        }
      } catch (e) {
        if (context.mounted) {
          ToastUtils.showError(loc.translate('error_updating'));
        }
      }
    }
  }

  void _showCreateInvoiceDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => const _CreateInvoiceDialog(),
    );
  }

  void _showEditInvoiceDialog(BuildContext context, Invoice invoice) {
    showDialog(
      context: context,
      builder: (context) => _EditInvoiceDialog(invoice: invoice),
    );
  }

  void _showExportSaftDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => const _ExportSaftDialog(),
    );
  }
}

// Create Invoice Dialog
class _CreateInvoiceDialog extends StatefulWidget {
  const _CreateInvoiceDialog();

  @override
  State<_CreateInvoiceDialog> createState() => _CreateInvoiceDialogState();
}

class _CreateInvoiceDialogState extends State<_CreateInvoiceDialog> {
  String _documentType = 'FT';
  final Set<int> _selectedServiceOrders = {};
  final TextEditingController _notesController = TextEditingController();
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<InvoiceProvider>().fetchApprovedServiceOrders();
    });
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  double _calculateTotal() {
    final provider = context.read<InvoiceProvider>();
    final selectedOrders = provider.approvedServiceOrders
        .where((so) => _selectedServiceOrders.contains(so.id));
    
    return selectedOrders.fold(0.0, (sum, order) => sum + order.adminValue);
  }

  int? _getManagerId() {
    if (_selectedServiceOrders.isEmpty) return null;
    
    final provider = context.read<InvoiceProvider>();
    final selectedOrders = provider.approvedServiceOrders
        .where((so) => _selectedServiceOrders.contains(so.id))
        .toList();
    
    if (selectedOrders.isEmpty) return null;
    
    // Assuming ServiceOrder has managerId or we can get it from the first selected order
    // Check if ServiceOrder model has managerId field
    return selectedOrders.first.managerId;
  }

  bool _validateSameManager() {
    if (_selectedServiceOrders.isEmpty) return true;
    
    final managerId = _getManagerId();
    if (managerId == null) return true;
    
    final provider = context.read<InvoiceProvider>();
    return provider.approvedServiceOrders
        .where((so) => _selectedServiceOrders.contains(so.id))
        .every((so) => so.managerId == managerId);
  }

  Future<void> _handleCreate(String status) async {
    final loc = AppLocalizations.of(context)!;
    
    if (_selectedServiceOrders.isEmpty) {
      ToastUtils.showError(loc.translate('select_at_least_one_order_invoice'));
      return;
    }

    if (!_validateSameManager()) {
      ToastUtils.showError(loc.translate('same_manager_required'));
      return;
    }

    setState(() => _isLoading = true);

    try {
      final managerId = _getManagerId();
      if (managerId == null) {
        throw Exception('Manager ID not found');
      }

      await context.read<InvoiceProvider>().createInvoice({
        'serviceOrderIds': _selectedServiceOrders.toList(),
        'managerId': managerId,
        'status': status,
        'serie': _documentType,
        'notes': _notesController.text.isNotEmpty ? _notesController.text : null,
      });

      if (mounted) {
        Navigator.of(context).pop();
        ToastUtils.showSuccess(
          status == 'draft'
              ? loc.translate('draft_saved_success')
              : loc.translate('invoice_created_success')
        );
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(loc.translate('error_create'));
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Dialog(
      child: Container(
        width: MediaQuery.of(context).size.width * 0.9,
        constraints: const BoxConstraints(maxHeight: 600),
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              loc.translate('create_invoice_dialog_title'),
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _documentType,
              decoration: InputDecoration(
                labelText: loc.translate('document_type'),
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'FT', child: Text(loc.translate('document_type_ft'))),
                DropdownMenuItem(value: 'FR', child: Text(loc.translate('document_type_fr'))),
                DropdownMenuItem(value: 'NC', child: Text(loc.translate('document_type_nc'))),
                DropdownMenuItem(value: 'ND', child: Text(loc.translate('document_type_nd'))),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() => _documentType = value);
                }
              },
            ),
            const SizedBox(height: 16),
            Text(
              loc.translate('select_service_orders_action'),
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: Consumer<InvoiceProvider>(
                builder: (context, provider, child) {
                  if (provider.approvedServiceOrders.isEmpty) {
                    return Center(
                      child: Text(loc.translate('no_service_orders_available')),
                    );
                  }

                  return ListView.builder(
                    itemCount: provider.approvedServiceOrders.length,
                    itemBuilder: (context, index) {
                      final so = provider.approvedServiceOrders[index];
                      final isSelected = _selectedServiceOrders.contains(so.id);
                      
                      return CheckboxListTile(
                        value: isSelected,
                        onChanged: (value) {
                          setState(() {
                            if (value == true) {
                              _selectedServiceOrders.add(so.id);
                            } else {
                              _selectedServiceOrders.remove(so.id);
                            }
                          });
                        },
                        title: Text('${so.vehicle} - ${so.plate ?? "N/A"}'),
                        subtitle: Text(
                          '${so.clientName} - € ${so.adminValue.toStringAsFixed(2)}',
                        ),
                        secondary: so.managerName != null
                            ? Chip(
                                label: Text(
                                  so.managerName!,
                                  style: const TextStyle(fontSize: 10),
                                ),
                              )
                            : null,
                      );
                    },
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _notesController,
              decoration: InputDecoration(
                labelText: loc.translate('invoice_notes'),
                border: const OutlineInputBorder(),
                hintText: loc.translate('notes_optional'),
              ),
              maxLines: 2,
            ),
            const SizedBox(height: 8),
            Text(
              '${loc.translate('invoice_total')}: € ${_calculateTotal().toStringAsFixed(2)}',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
                  child: Text(loc.translate('cancel')),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : () => _handleCreate('draft'),
                  child: Text(loc.translate('create_draft')),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : () => _handleCreate('issued'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green,
                    foregroundColor: Colors.white,
                  ),
                  child: Text(loc.translate('issue_invoice_action')),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// Edit Invoice Dialog
class _EditInvoiceDialog extends StatefulWidget {
  final Invoice invoice;

  const _EditInvoiceDialog({required this.invoice});

  @override
  State<_EditInvoiceDialog> createState() => _EditInvoiceDialogState();
}

class _EditInvoiceDialogState extends State<_EditInvoiceDialog> {
  late TextEditingController _notesController;
  late String _status;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _notesController = TextEditingController(text: widget.invoice.notes);
    _status = widget.invoice.status;
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _handleUpdate() async {
    final loc = AppLocalizations.of(context)!;
    
    setState(() => _isLoading = true);

    try {
      await context.read<InvoiceProvider>().updateInvoice(
        widget.invoice.id,
        {
          'notes': _notesController.text.isNotEmpty ? _notesController.text : null,
          'status': _status,
        },
      );

      if (mounted) {
        Navigator.of(context).pop();
        ToastUtils.showSuccess(loc.translate('invoice_updated_success'));
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(loc.translate('error_updating'));
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Dialog(
      child: Container(
        width: MediaQuery.of(context).size.width * 0.9,
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              loc.translate('edit_invoice_dialog_title'),
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            Text(
              '${loc.translate('invoice_number')}: ${widget.invoice.invoiceNumber}',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _status,
              decoration: InputDecoration(
                labelText: loc.translate('filter_status'),
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'draft', child: Text(loc.translate('invoice_status_draft'))),
                DropdownMenuItem(value: 'issued', child: Text(loc.translate('invoice_status_issued'))),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() => _status = value);
                }
              },
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _notesController,
              decoration: InputDecoration(
                labelText: loc.translate('invoice_notes'),
                border: const OutlineInputBorder(),
              ),
              maxLines: 3,
            ),
            const SizedBox(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
                  child: Text(loc.translate('cancel')),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : _handleUpdate,
                  child: Text(loc.translate('save')),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// Export SAF-T Dialog
class _ExportSaftDialog extends StatefulWidget {
  const _ExportSaftDialog();

  @override
  State<_ExportSaftDialog> createState() => _ExportSaftDialogState();
}

class _ExportSaftDialogState extends State<_ExportSaftDialog> {
  DateTime? _startDate;
  DateTime? _endDate;
  String _status = 'issued';
  int? _managerId;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<InvoiceProvider>().fetchManagers();
    });
  }

  Future<void> _selectDate(BuildContext context, bool isStartDate) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime(2020),
      lastDate: DateTime.now(),
    );

    if (picked != null) {
      setState(() {
        if (isStartDate) {
          _startDate = picked;
        } else {
          _endDate = picked;
        }
      });
    }
  }

  Future<void> _handleExport() async {
    final loc = AppLocalizations.of(context)!;
    
    if (_startDate == null || _endDate == null) {
      ToastUtils.showError('${loc.translate('saft_start_date')} and ${loc.translate('saft_end_date')} are required');
      return;
    }

    setState(() => _isLoading = true);

    try {
      final params = {
        'startDate': DateFormat('yyyy-MM-dd').format(_startDate!),
        'endDate': DateFormat('yyyy-MM-dd').format(_endDate!),
        'status': _status,
        if (_managerId != null) 'managerId': _managerId.toString(),
      };

      final filePath = await context.read<InvoiceProvider>().exportSaft(params);

      if (mounted) {
        Navigator.of(context).pop();
        final fileName = filePath.split('/').last;
        ToastUtils.showSuccess('${loc.translate('saft_exported_success')}: $fileName');
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError('${loc.translate('error_loading')}: $e');
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Dialog(
      child: Container(
        width: MediaQuery.of(context).size.width * 0.9,
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              loc.translate('export_saft_dialog_title'),
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            ListTile(
              title: Text(loc.translate('saft_start_date')),
              subtitle: Text(
                _startDate != null
                    ? DateFormat('dd/MM/yyyy').format(_startDate!)
                    : loc.translate('select_date'),
              ),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _selectDate(context, true),
            ),
            ListTile(
              title: Text(loc.translate('saft_end_date')),
              subtitle: Text(
                _endDate != null
                    ? DateFormat('dd/MM/yyyy').format(_endDate!)
                    : loc.translate('select_date'),
              ),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _selectDate(context, false),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _status,
              decoration: InputDecoration(
                labelText: loc.translate('saft_select_status'),
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'all', child: Text(loc.translate('all'))),
                DropdownMenuItem(value: 'draft', child: Text(loc.translate('invoice_status_draft'))),
                DropdownMenuItem(value: 'issued', child: Text(loc.translate('invoice_status_issued'))),
                DropdownMenuItem(value: 'paid', child: Text(loc.translate('invoice_status_paid'))),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() => _status = value);
                }
              },
            ),
            const SizedBox(height: 16),
            Consumer<InvoiceProvider>(
              builder: (context, provider, child) {
                return DropdownButtonFormField<int>(
                  value: _managerId,
                  decoration: InputDecoration(
                    labelText: loc.translate('saft_select_manager'),
                    border: const OutlineInputBorder(),
                  ),
                  items: [
                    DropdownMenuItem<int>(
                      value: null,
                      child: Text(loc.translate('all')),
                    ),
                    ...provider.managers.map((manager) {
                      return DropdownMenuItem<int>(
                        value: manager.id,
                        child: Text(manager.fiscalName ?? manager.name),
                      );
                    }),
                  ],
                  onChanged: (value) {
                    setState(() => _managerId = value);
                  },
                );
              },
            ),
            const SizedBox(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
                  child: Text(loc.translate('cancel')),
                ),
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: _isLoading ? null : _handleExport,
                  icon: const Icon(Icons.download),
                  label: Text(loc.translate('saft_export_button')),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
