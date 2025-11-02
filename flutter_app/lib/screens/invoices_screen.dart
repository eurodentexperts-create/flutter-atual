import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/invoice_provider.dart';
import '../models/invoice.dart';
import '../theme/app_spacing.dart';
import '../utils/toast_utils.dart';
import '../widgets/skeleton_loading.dart';
import '../widgets/financial/collapsible_filter_tray.dart';

class InvoicesScreen extends StatefulWidget {
  const InvoicesScreen({super.key});

  @override
  State<InvoicesScreen> createState() => _InvoicesScreenState();
}

class _InvoicesScreenState extends State<InvoicesScreen> {
  final TextEditingController _searchController = TextEditingController();
  bool _isFiltersExpanded = false;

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
        title: Text(loc.invoicesTitle),
        actions: [
          IconButton(
            icon: const Icon(Icons.download, size: 22),
            tooltip: loc.exportSaftAction,
            onPressed: () => _showExportSaftDialog(context),
          ),
          IconButton(
            icon: const Icon(Icons.refresh, size: 22),
            tooltip: loc.refreshing,
            onPressed: _handleRefresh,
          ),
        ],
      ),
      body: Consumer<InvoiceProvider>(
        builder: (context, provider, child) {
          return Column(
            children: [
              _buildSummarySection(context, provider, loc),
              _buildFiltersSection(context, loc),
              Expanded(
                child: provider.isLoading
                    ? SkeletonLoading.list(itemCount: 5)
                    : provider.paginatedInvoices.isEmpty
                        ? _buildEmptyState(context, loc)
                        : RefreshIndicator(
                            onRefresh: _handleRefresh,
                            child: Column(
                              children: [
                                Expanded(
                                  child: ListView.builder(
                                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                    itemCount: provider.paginatedInvoices.length,
                                    itemBuilder: (context, index) {
                                      return _buildInvoiceCard(context, provider.paginatedInvoices[index], loc);
                                    },
                                  ),
                                ),
                                _buildPaginationControls(context, provider, loc),
                              ],
                            ),
                          ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showCreateInvoiceDialog(context),
        icon: const Icon(Icons.add),
        label: Text(loc.createInvoice),
      ),
    );
  }

  Widget _buildSummarySection(BuildContext context, InvoiceProvider provider, AppLocalizations loc) {
    final allInvoices = provider.allInvoices;
    final draftCount = allInvoices.where((i) => i.status == 'draft').length;
    final issuedCount = allInvoices.where((i) => i.status == 'issued').length;
    final paidCount = allInvoices.where((i) => i.status == 'paid').length;
    final totalCount = allInvoices.length;
    
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[300]!),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: [
          _buildCompactStat(
            icon: Icons.receipt_long,
            label: loc.allInvoices,
            value: '$totalCount',
            color: Colors.blue,
          ),
          Container(width: 1, height: 30, color: Colors.grey[300]),
          _buildCompactStat(
            icon: Icons.edit_note,
            label: loc.invoiceStatusDraft,
            value: '$draftCount',
            color: Colors.orange,
          ),
          Container(width: 1, height: 30, color: Colors.grey[300]),
          _buildCompactStat(
            icon: Icons.check_circle,
            label: loc.invoiceStatusPaid,
            value: '$paidCount',
            color: Colors.green,
          ),
        ],
      ),
    );
  }
  
  Widget _buildCompactStat({
    required IconData icon,
    required String label,
    required String value,
    required Color color,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: color, size: 16),
            const SizedBox(width: 4),
            Text(
              value,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 16,
                color: color,
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: TextStyle(
            fontSize: 10,
            color: Colors.grey[600],
          ),
        ),
      ],
    );
  }
  
  Widget _buildFiltersSection(BuildContext context, AppLocalizations loc) {
    return CollapsibleFilterTray(
      title: '${loc.search} & ${loc.filters}',
      isExpanded: _isFiltersExpanded,
      onToggle: () {
        setState(() {
          _isFiltersExpanded = !_isFiltersExpanded;
        });
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _searchController,
            decoration: InputDecoration(
              hintText: loc.filterBySearch,
              prefixIcon: const Icon(Icons.search, size: 20),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              isDense: true,
              suffixIcon: _searchController.text.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.clear, size: 20),
                      onPressed: () {
                        _searchController.clear();
                        context.read<InvoiceProvider>().setSearchText('');
                      },
                    )
                  : null,
            ),
            onChanged: (value) {
              context.read<InvoiceProvider>().setSearchText(value);
            },
          ),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildFilterChip(context, loc, 'all', loc.allInvoices),
                const SizedBox(width: 8),
                _buildFilterChip(context, loc, 'draft', loc.invoiceStatusDraft),
                const SizedBox(width: 8),
                _buildFilterChip(context, loc, 'issued', loc.invoiceStatusIssued),
                const SizedBox(width: 8),
                _buildFilterChip(context, loc, 'paid', loc.invoiceStatusPaid),
                const SizedBox(width: 8),
                _buildFilterChip(context, loc, 'cancelled', loc.invoiceStatusCancelled),
              ],
            ),
          ),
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
            loc.noInvoicesFound,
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
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: invoice.getStatusColor().withOpacity(0.3),
          width: 1,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => _showInvoiceDetailsModal(context, invoice),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header: Invoice number + Status badge
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: invoice.getStatusColor().withOpacity(0.1),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Icon(
                            invoice.getStatusIcon(),
                            color: invoice.getStatusColor(),
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                invoice.invoiceNumber,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                invoice.serie,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey[600],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: invoice.getStatusColor(),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      invoice.statusDisplayName,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
              
              const SizedBox(height: 12),
              Divider(color: Colors.grey[300], height: 1),
              const SizedBox(height: 12),
              
              // Manager and date
              Row(
                children: [
                  Icon(Icons.person, size: 16, color: Colors.grey[600]),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      invoice.managerFiscalName,
                      style: const TextStyle(fontSize: 14),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
              
              const SizedBox(height: 8),
              
              Row(
                children: [
                  Icon(Icons.calendar_today, size: 16, color: Colors.grey[600]),
                  const SizedBox(width: 6),
                  Text(
                    DateFormat('dd/MM/yyyy').format(invoice.issueDate),
                    style: TextStyle(fontSize: 13, color: Colors.grey[700]),
                  ),
                ],
              ),
              
              const SizedBox(height: 12),
              Divider(color: Colors.grey[300], height: 1),
              const SizedBox(height: 12),
              
              // Total amount (highlight)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    loc.invoiceTotal,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    '€ ${invoice.total.toStringAsFixed(2)}',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF2563EB),
                    ),
                  ),
                ],
              ),
              
              const SizedBox(height: 12),
              
              // Quick action button
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () => _showInvoiceDetailsModal(context, invoice),
                  icon: const Icon(Icons.visibility, size: 18),
                  label: const Text('Ver Detalhes'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showInvoiceDetailsModal(BuildContext context, Invoice invoice) {
    final loc = AppLocalizations.of(context)!;
    
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _InvoiceDetailsModal(
        invoice: invoice,
        onEdit: () {
          Navigator.pop(context);
          _showEditInvoiceDialog(context, invoice);
        },
        onDownload: () async {
          await _handleDownloadPdf(context, invoice);
        },
        onCancel: () {
          Navigator.pop(context);
          _handleCancelInvoice(context, invoice);
        },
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
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 80),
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
            '${loc.page} ${provider.currentPage} / ${provider.totalPages}',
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
        ToastUtils.showSuccess('${loc.pdfDownloadSuccess}: $fileName');
      }
    } catch (e) {
      if (context.mounted) {
        ToastUtils.showError('${loc.errorLoading}: $e');
      }
    }
  }

  Future<void> _handleCancelInvoice(BuildContext context, Invoice invoice) async {
    final loc = AppLocalizations.of(context)!;
    
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(loc.confirmCancelInvoice),
        content: Text(loc.cancelInvoiceWarning),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(loc.cancel),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: Text(loc.cancelInvoiceAction),
          ),
        ],
      ),
    );

    if (confirmed == true && context.mounted) {
      try {
        await context.read<InvoiceProvider>().cancelInvoice(invoice.id);
        if (context.mounted) {
          ToastUtils.showSuccess(loc.invoiceCancelledSuccess);
        }
      } catch (e) {
        if (context.mounted) {
          ToastUtils.showError(loc.errorUpdating);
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
      ToastUtils.showError(loc.selectAtLeastOneOrderInvoice);
      return;
    }

    if (!_validateSameManager()) {
      ToastUtils.showError(loc.sameManagerRequired);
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
              ? loc.draftSavedSuccess
              : loc.invoiceCreatedSuccess
        );
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(loc.errorCreate);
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
              loc.createInvoiceDialogTitle,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _documentType,
              decoration: InputDecoration(
                labelText: loc.documentType,
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'FT', child: Text(loc.documentTypeFt)),
                DropdownMenuItem(value: 'FR', child: Text(loc.documentTypeFr)),
                DropdownMenuItem(value: 'NC', child: Text(loc.documentTypeNc)),
                DropdownMenuItem(value: 'ND', child: Text(loc.documentTypeNd)),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() => _documentType = value);
                }
              },
            ),
            const SizedBox(height: 16),
            Text(
              loc.selectServiceOrdersAction,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: Consumer<InvoiceProvider>(
                builder: (context, provider, child) {
                  if (provider.approvedServiceOrders.isEmpty) {
                    return Center(
                      child: Text(loc.noServiceOrdersAvailable),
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
                labelText: loc.invoiceNotes,
                border: const OutlineInputBorder(),
                hintText: loc.notesOptional,
              ),
              maxLines: 2,
            ),
            const SizedBox(height: 8),
            Text(
              '${loc.invoiceTotal}: € ${_calculateTotal().toStringAsFixed(2)}',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
                  child: Text(loc.cancel),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : () => _handleCreate('draft'),
                  child: Text(loc.createDraft),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : () => _handleCreate('issued'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green,
                    foregroundColor: Colors.white,
                  ),
                  child: Text(loc.issueInvoiceAction),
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
        ToastUtils.showSuccess(loc.invoiceUpdatedSuccess);
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(loc.errorUpdating);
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
              loc.editInvoiceDialogTitle,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            Text(
              '${loc.invoiceNumber}: ${widget.invoice.invoiceNumber}',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _status,
              decoration: InputDecoration(
                labelText: loc.filterStatus,
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'draft', child: Text(loc.invoiceStatusDraft)),
                DropdownMenuItem(value: 'issued', child: Text(loc.invoiceStatusIssued)),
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
                labelText: loc.invoiceNotes,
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
                  child: Text(loc.cancel),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: _isLoading ? null : _handleUpdate,
                  child: Text(loc.save),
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
      ToastUtils.showError('${loc.saftStartDate} and ${loc.saftEndDate} are required');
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
        ToastUtils.showSuccess('${loc.saftExportedSuccess}: $fileName');
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError('${loc.errorLoading}: $e');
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
              loc.exportSaftDialogTitle,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            ListTile(
              title: Text(loc.saftStartDate),
              subtitle: Text(
                _startDate != null
                    ? DateFormat('dd/MM/yyyy').format(_startDate!)
                    : loc.selectDate,
              ),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _selectDate(context, true),
            ),
            ListTile(
              title: Text(loc.saftEndDate),
              subtitle: Text(
                _endDate != null
                    ? DateFormat('dd/MM/yyyy').format(_endDate!)
                    : loc.selectDate,
              ),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _selectDate(context, false),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _status,
              decoration: InputDecoration(
                labelText: loc.saftSelectStatus,
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(value: 'all', child: Text(loc.all)),
                DropdownMenuItem(value: 'draft', child: Text(loc.invoiceStatusDraft)),
                DropdownMenuItem(value: 'issued', child: Text(loc.invoiceStatusIssued)),
                DropdownMenuItem(value: 'paid', child: Text(loc.invoiceStatusPaid)),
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
                    labelText: loc.saftSelectManager,
                    border: const OutlineInputBorder(),
                  ),
                  items: [
                    DropdownMenuItem<int>(
                      value: null,
                      child: Text(loc.all),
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
                  child: Text(loc.cancel),
                ),
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: _isLoading ? null : _handleExport,
                  icon: const Icon(Icons.download),
                  label: Text(loc.saftExportButton),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}


class _InvoiceDetailsModal extends StatelessWidget {
  final Invoice invoice;
  final VoidCallback onEdit;
  final VoidCallback onDownload;
  final VoidCallback onCancel;

  const _InvoiceDetailsModal({
    required this.invoice,
    required this.onEdit,
    required this.onDownload,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(20),
          topRight: Radius.circular(20),
        ),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.75,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (context, scrollController) {
          return Column(
            children: [
              // Handle bar
              Container(
                margin: const EdgeInsets.symmetric(vertical: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey[300],
                  borderRadius: BorderRadius.circular(2),
                ),
              ),

              // Header
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: invoice.getStatusColor().withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        invoice.getStatusIcon(),
                        color: invoice.getStatusColor(),
                        size: 32,
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            invoice.invoiceNumber,
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Container(
                            margin: const EdgeInsets.only(top: 4),
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: invoice.getStatusColor(),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              invoice.statusDisplayName,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 8),
              const Divider(),

              // Content
              Expanded(
                child: SingleChildScrollView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Total amount highlight
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFF2563EB), Color(0xFF3B82F6)],
                          ),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Column(
                          children: [
                            Text(
                              loc.invoiceTotal,
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 14,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              "€ \${invoice.total.toStringAsFixed(2)}",
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 36,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 24),

                      // Information sections
                      _buildSectionTitle("Detalhes"),
                      const SizedBox(height: 12),
                      
                      _buildDetailRow(
                        icon: Icons.description,
                        label: loc.invoiceSerie,
                        value: invoice.serie,
                      ),
                      
                      _buildDetailRow(
                        icon: Icons.calendar_today,
                        label: "Data de Emissão",
                        value: DateFormat("dd/MM/yyyy").format(invoice.issueDate),
                      ),

                      const SizedBox(height: 24),
                      _buildSectionTitle("Informações do Gestor"),
                      const SizedBox(height: 12),
                      
                      _buildDetailRow(
                        icon: Icons.person,
                        label: "Nome",
                        value: invoice.managerFiscalName,
                      ),
                      
                      _buildDetailRow(
                        icon: Icons.badge,
                        label: loc.managerNif,
                        value: invoice.managerNif,
                      ),

                      const SizedBox(height: 24),
                      _buildSectionTitle("Detalhamento"),
                      const SizedBox(height: 12),
                      
                      _buildDetailRow(
                        icon: Icons.attach_money,
                        label: loc.invoiceSubtotal,
                        value: "€ \${invoice.subtotal.toStringAsFixed(2)}",
                      ),
                      
                      _buildDetailRow(
                        icon: Icons.receipt,
                        label: loc.invoiceVat,
                        value: "€ \${invoice.vatAmount.toStringAsFixed(2)}",
                      ),

                      if (invoice.notes != null && invoice.notes!.isNotEmpty) ...[
                        const SizedBox(height: 24),
                        _buildSectionTitle(loc.invoiceNotes),
                        const SizedBox(height: 12),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: Colors.grey[100],
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            invoice.notes!,
                            style: const TextStyle(fontSize: 14),
                          ),
                        ),
                      ],

                      const SizedBox(height: 32),
                    ],
                  ),
                ),
              ),

              // Action buttons
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.grey[50],
                  border: Border(
                    top: BorderSide(color: Colors.grey[300]!),
                  ),
                ),
                child: Column(
                  children: [
                    // Download button
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: onDownload,
                        icon: const Icon(Icons.download),
                        label: Text(loc.downloadPdfAction),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.green,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                      ),
                    ),
                    
                    const SizedBox(height: 12),
                    
                    // Edit and Cancel buttons
                    Row(
                      children: [
                        if (invoice.canCancel)
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: onCancel,
                              icon: const Icon(Icons.cancel, color: Colors.red),
                              label: Text(
                                loc.cancelInvoiceAction,
                                style: const TextStyle(color: Colors.red),
                              ),
                              style: OutlinedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 16),
                                side: const BorderSide(color: Colors.red),
                              ),
                            ),
                          ),
                        if (invoice.canEdit && invoice.canCancel)
                          const SizedBox(width: 12),
                        if (invoice.canEdit)
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: onEdit,
                              icon: const Icon(Icons.edit),
                              label: Text(loc.edit),
                              style: ElevatedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 16),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: const TextStyle(
        fontSize: 16,
        fontWeight: FontWeight.bold,
        color: Color(0xFF1F2937),
      ),
    );
  }

  Widget _buildDetailRow({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: const Color(0xFF2563EB).withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 18, color: const Color(0xFF2563EB)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.grey[600],
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF1F2937),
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

