import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../models/payment_request.dart';
import '../models/service_order.dart';
import '../models/user.dart';
import '../services/api_service.dart';
import '../utils/toast_utils.dart';
import '../widgets/skeleton_loading.dart';
import 'dart:io';
import 'package:image_picker/image_picker.dart';

class PaymentManagementScreen extends StatefulWidget {
  const PaymentManagementScreen({super.key});

  @override
  State<PaymentManagementScreen> createState() => _PaymentManagementScreenState();
}

class _PaymentManagementScreenState extends State<PaymentManagementScreen>
    with SingleTickerProviderStateMixin {
  
  bool _isLoading = true;
  List<PaymentRequest> _paymentRequests = [];
  List<ServiceOrder> _serviceOrders = [];
  List<User> _technicians = [];
  User? _currentUser;
  
  String _filterStatus = 'all';
  String _filterTechnician = 'all';
  String _filterPeriod = 'all';
  String _searchText = '';
  final _searchController = TextEditingController();
  
  bool _isFiltersExpanded = false;
  bool _isSearchVisible = false;
  
  int _currentPage = 1;
  final int _itemsPerPage = 10;
  
  TabController? _tabController;
  void Function()? _tabListener;
  
  bool _isCreateRequestOpen = false;
  List<int> _selectedServiceOrders = [];
  String _selectedClientFilter = 'all';
  
  PaymentRequest? _selectedPaymentRequest;
  bool _isDetailDialogOpen = false;
  
  String _rejectNotes = '';
  final _rejectNotesController = TextEditingController();
  
  bool _isPaymentModalOpen = false;
  int? _payingRequestId;
  DateTime _paymentDate = DateTime.now();
  String _paymentMethod = 'transfer';
  String? _paymentProof;
  String _paymentNotes = '';
  final _paymentNotesController = TextEditingController();
  bool _uploadingProof = false;
  File? _proofImageFile;
  
  String? _errorMessage;
  bool _hasUserLoadError = false;
  
  @override
  void initState() {
    super.initState();
    _loadCurrentUser();
  }
  
  @override
  void dispose() {
    if (_tabListener != null) {
      _tabController?.removeListener(_tabListener!);
    }
    _tabController?.dispose();
    _searchController.dispose();
    _rejectNotesController.dispose();
    _paymentNotesController.dispose();
    super.dispose();
  }
  
  Future<void> _loadCurrentUser() async {
    setState(() {
      _hasUserLoadError = false;
      _errorMessage = null;
    });
    
    try {
      final response = await ApiService.get('/api/user');
      
      if (response.statusCode == 200) {
        final userData = ApiService.extractData(response);
        setState(() {
          _currentUser = User.fromJson(userData);
          _hasUserLoadError = false;
          _errorMessage = null;
        });
        
        _tabController = TabController(
          length: _currentUser?.role == 'technician' ? 1 : 5,
          vsync: this,
        );
        
        if (_currentUser?.role == 'administrator') {
          _tabListener = () {
            setState(() {
              _currentPage = 1;
            });
          };
          _tabController?.addListener(_tabListener!);
        }
        
        _loadData();
      } else {
        setState(() {
          _hasUserLoadError = true;
          _errorMessage = 'Erro ao carregar usuário: ${response.statusCode}';
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() {
        _hasUserLoadError = true;
        _errorMessage = 'Erro de conexão: $e';
        _isLoading = false;
      });
    }
  }
  
  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    
    try {
      final requestsResponse = await ApiService.get('/api/payment-requests');
      final requestsData = ApiService.handleResponse(requestsResponse);
      final requestsList = ApiService.extractList(requestsData);
      
      final ordersResponse = await ApiService.get('/api/finances/service-orders');
      final ordersData = ApiService.handleResponse(ordersResponse);
      final ordersList = ApiService.extractList(ordersData);
      
      List<User> technicians = [];
      if (_currentUser?.role == 'administrator') {
        final techResponse = await ApiService.get('/api/users');
        final techData = ApiService.handleResponse(techResponse);
        final techList = ApiService.extractList(techData);
        technicians = techList
            .map((json) => User.fromJson(json))
            .where((user) => user.role == 'technician')
            .toList();
      }
      
      setState(() {
        _paymentRequests = requestsList.map((json) => PaymentRequest.fromJson(json)).toList();
        _serviceOrders = ordersList.map((json) => ServiceOrder.fromJson(json)).toList();
        _technicians = technicians;
        _isLoading = false;
        _errorMessage = null;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = '${AppLocalizations.of(context)!.errorLoading}: $e';
      });
      if (mounted) {
        ToastUtils.showError('${AppLocalizations.of(context)!.errorLoading}: $e');
      }
    }
  }
  
  String _getStatusLabel(String status) {
    final loc = AppLocalizations.of(context)!;
    switch (status) {
      case 'pending':
        return loc.statusPending;
      case 'approved':
        return loc.statusApproved;
      case 'invoiced':
        return loc.statusInvoiced;
      case 'paid':
        return loc.statusPaid;
      case 'rejected':
        return loc.statusRejected;
      default:
        return status;
    }
  }
  
  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'approved':
        return Colors.blue;
      case 'invoiced':
        return Colors.purple;
      case 'paid':
        return Colors.green;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
  
  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'pending':
        return Icons.schedule;
      case 'approved':
        return Icons.check_circle;
      case 'invoiced':
        return Icons.receipt;
      case 'paid':
        return Icons.payments;
      case 'rejected':
        return Icons.cancel;
      default:
        return Icons.help_outline;
    }
  }
  
  List<PaymentRequest> get _filteredRequests {
    var filtered = List<PaymentRequest>.from(_paymentRequests);
    
    if (_currentUser?.role == 'technician') {
      filtered = filtered.where((r) => r.technicianId == _currentUser!.id).toList();
    }
    
    if (_filterStatus != 'all') {
      filtered = filtered.where((r) => r.status == _filterStatus).toList();
    }
    
    if (_filterTechnician != 'all' && _currentUser?.role == 'administrator') {
      filtered = filtered.where((r) => r.technicianId.toString() == _filterTechnician).toList();
    }
    
    if (_filterPeriod != 'all') {
      final now = DateTime.now();
      DateTime? startDate;
      
      switch (_filterPeriod) {
        case 'today':
          startDate = DateTime(now.year, now.month, now.day);
          break;
        case 'week':
          startDate = now.subtract(const Duration(days: 7));
          break;
        case 'month':
          startDate = now.subtract(const Duration(days: 30));
          break;
      }
      
      if (startDate != null) {
        filtered = filtered.where((r) => r.createdAt.isAfter(startDate!)).toList();
      }
    }
    
    if (_searchText.isNotEmpty) {
      final search = _searchText.toLowerCase();
      filtered = filtered.where((r) =>
        r.id.toString().contains(search) ||
        (r.technicianName?.toLowerCase().contains(search) ?? false) ||
        (r.notes?.toLowerCase().contains(search) ?? false)
      ).toList();
    }
    
    return filtered;
  }
  
  int _getTotalPages(List<PaymentRequest> requests) {
    return (requests.length / _itemsPerPage).ceil();
  }
  
  List<PaymentRequest> _getPaginatedRequests(List<PaymentRequest> requests) {
    if (requests.isEmpty) return [];
    
    final totalPages = _getTotalPages(requests);
    if (_currentPage > totalPages) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        setState(() {
          _currentPage = 1;
        });
      });
      return requests.sublist(0, _itemsPerPage.clamp(0, requests.length));
    }
    
    final start = (_currentPage - 1) * _itemsPerPage;
    final end = (start + _itemsPerPage).clamp(0, requests.length);
    
    return requests.sublist(start, end);
  }
  
  Map<String, dynamic> get _statistics {
    final filtered = _filteredRequests;
    
    return {
      'total': filtered.length,
      'pending': filtered.where((r) => r.status == 'pending').length,
      'approved': filtered.where((r) => r.status == 'approved').length,
      'invoiced': filtered.where((r) => r.status == 'invoiced').length,
      'paid': filtered.where((r) => r.status == 'paid').length,
      'rejected': filtered.where((r) => r.status == 'rejected').length,
      'totalValue': filtered.fold<double>(0, (sum, r) => sum + r.totalAmount),
      'pendingValue': filtered.where((r) => r.status == 'pending').fold<double>(0, (sum, r) => sum + r.totalAmount),
      'paidValue': filtered.where((r) => r.status == 'paid').fold<double>(0, (sum, r) => sum + r.totalAmount),
    };
  }
  
  List<ServiceOrder> _getServiceOrdersForRequest(String serviceOrderIds) {
    try {
      final idsString = serviceOrderIds.trim();
      List<dynamic> ids = [];
      
      if (idsString.startsWith('[')) {
        final parsed = ApiService.parseJson(idsString);
        if (parsed is List) {
          ids = parsed;
        }
      } else {
        final parsedInt = int.tryParse(idsString);
        if (parsedInt != null) {
          ids = [parsedInt];
        }
      }
      
      return _serviceOrders.where((order) => ids.contains(order.id)).toList();
    } catch (e) {
      return [];
    }
  }
  
  List<ServiceOrder> get _completedOrders {
    return _serviceOrders.where((order) =>
      order.status == 'completed' &&
      order.technicianId == _currentUser?.id &&
      (_selectedClientFilter == 'all' || order.clientId.toString() == _selectedClientFilter)
    ).toList();
  }
  
  double get _selectedOrdersTotal {
    return _serviceOrders
        .where((order) => _selectedServiceOrders.contains(order.id))
        .fold<double>(0, (sum, order) => sum + (order.serviceValue ?? 0));
  }
  
  List<Map<String, dynamic>> _getAvailableClients() {
    final technicianOrders = _serviceOrders.where((order) => 
      order.status == 'completed' && order.technicianId == _currentUser?.id
    );
    
    final clientMap = <int, Map<String, dynamic>>{};
    for (var order in technicianOrders) {
      if (order.clientName != null) {
        clientMap[order.clientId] = {
          'id': order.clientId,
          'name': order.clientName,
        };
      }
    }
    
    return clientMap.values.toList();
  }
  
  void _handleSelectAll(bool checked) {
    setState(() {
      if (checked) {
        _selectedServiceOrders = _completedOrders.map((order) => order.id).toList();
      } else {
        _selectedServiceOrders.clear();
      }
    });
  }
  
  bool _isAllSelected() {
    return _completedOrders.isNotEmpty &&
        _completedOrders.every((order) => _selectedServiceOrders.contains(order.id));
  }
  
  Future<void> _createPaymentRequest() async {
    final loc = AppLocalizations.of(context)!;
    
    if (_selectedServiceOrders.isEmpty) {
      ToastUtils.showError(loc.selectAtLeastOneOrder);
      return;
    }
    
    try {
      final response = await ApiService.post('/api/payment-requests', {
        'serviceOrderIds': _selectedServiceOrders.toString(),
        'totalAmount': _selectedOrdersTotal,
      });
      
      if (response.statusCode == 200 || response.statusCode == 201) {
        ToastUtils.showSuccess(loc.requestCreatedSuccess);
        setState(() {
          _isCreateRequestOpen = false;
          _selectedServiceOrders.clear();
          _selectedClientFilter = 'all';
        });
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.createError}: $e');
    }
  }
  
  Future<void> _approveRequest(int requestId) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/approve', {});
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.requestApprovedSuccess);
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.error}: $e');
    }
  }
  
  Future<void> _rejectRequest(int requestId, String notes) async {
    final loc = AppLocalizations.of(context)!;
    
    if (notes.trim().isEmpty) {
      ToastUtils.showError(loc.provideRejectionReason);
      return;
    }
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/reject', {
        'notes': notes,
      });
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.requestRejectedSuccess);
        setState(() {
          _rejectNotes = '';
          _rejectNotesController.clear();
        });
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.error}: $e');
    }
  }
  
  Future<void> _invoiceRequest(int requestId) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/invoice', {});
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.requestInvoicedSuccess);
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.error}: $e');
    }
  }
  
  void _showPaymentModal(int requestId) {
    setState(() {
      _payingRequestId = requestId;
      _paymentDate = DateTime.now();
      _paymentMethod = 'transfer';
      _paymentProof = null;
      _paymentNotes = '';
      _paymentNotesController.clear();
      _proofImageFile = null;
      _uploadingProof = false;
    });
    
    showDialog(
      context: context,
      builder: (context) => _buildPaymentDialog(),
    );
  }

  Future<void> _payRequest(int requestId, {
    required DateTime paymentDate,
    required String paymentMethod,
    String? paymentProof,
    String? paymentNotes,
  }) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put(
        '/api/payment-requests/$requestId/pay',
        {
          'paymentDate': paymentDate.toIso8601String(),
          'paymentMethod': paymentMethod,
          'paymentProof': paymentProof,
          'paymentNotes': paymentNotes,
        },
      );
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.requestPaidSuccess);
        Navigator.of(context).pop();
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.error}: $e');
    }
  }

  Future<void> _pickAndUploadProof() async {
    setState(() => _uploadingProof = true);
    
    try {
      final ImagePicker picker = ImagePicker();
      final XFile? image = await picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1920,
        maxHeight: 1080,
        imageQuality: 85,
      );
      
      if (image == null) {
        setState(() => _uploadingProof = false);
        return;
      }
      
      File imageFile = File(image.path);
      
      final response = await ApiService.uploadImage(
        imageFile,
        folder: 'gsa_payment_proofs',
      );
      
      if (response.statusCode == 200) {
        final data = ApiService.extractData(response);
        final String url = data['url'];
        
        setState(() {
          _paymentProof = url;
          _proofImageFile = imageFile;
          _uploadingProof = false;
        });
        
        if (mounted) {
          ToastUtils.showSuccess('Comprovante anexado com sucesso');
        }
      } else {
        throw Exception('Erro ao fazer upload do comprovante');
      }
    } catch (e) {
      setState(() => _uploadingProof = false);
      if (mounted) {
        ToastUtils.showError('Erro ao anexar comprovante: $e');
      }
    }
  }

  Widget _buildPaymentDialog() {
    final loc = AppLocalizations.of(context)!;
    
    return AlertDialog(
      title: Text(loc.processPayment),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(loc.paymentDate, style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            ListTile(
              title: Text(DateFormat('dd/MM/yyyy').format(_paymentDate)),
              leading: const Icon(Icons.calendar_today),
              onTap: () async {
                final DateTime? picked = await showDatePicker(
                  context: context,
                  initialDate: _paymentDate,
                  firstDate: DateTime(2020),
                  lastDate: DateTime.now(),
                );
                if (picked != null) {
                  setState(() => _paymentDate = picked);
                }
              },
            ),
            const SizedBox(height: 16),
            
            Text(loc.paymentMethod, style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              value: _paymentMethod,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
              items: [
                DropdownMenuItem(value: 'transfer', child: Text(loc.paymentMethodTransfer)),
                DropdownMenuItem(value: 'pix', child: Text(loc.paymentMethodPix)),
                DropdownMenuItem(value: 'cash', child: Text(loc.paymentMethodCash)),
                DropdownMenuItem(value: 'check', child: Text(loc.paymentMethodCheck)),
                DropdownMenuItem(value: 'other', child: Text(loc.paymentMethodOther)),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() => _paymentMethod = value);
                }
              },
            ),
            const SizedBox(height: 16),
            
            Text(loc.paymentProof, style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            ElevatedButton.icon(
              onPressed: _uploadingProof ? null : _pickAndUploadProof,
              icon: _uploadingProof 
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.attach_file),
              label: Text(_paymentProof != null ? loc.proofAttached : loc.attachProof),
            ),
            if (_proofImageFile != null) ...[
              const SizedBox(height: 8),
              Container(
                height: 100,
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Image.file(_proofImageFile!, fit: BoxFit.cover),
              ),
            ],
            const SizedBox(height: 16),
            
            Text('${loc.paymentNotes} (${loc.optional})', style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            TextField(
              controller: _paymentNotesController,
              maxLines: 3,
              decoration: InputDecoration(
                border: const OutlineInputBorder(),
                hintText: loc.paymentNotesPlaceholder,
              ),
              onChanged: (value) => _paymentNotes = value,
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(loc.cancel),
        ),
        ElevatedButton.icon(
          onPressed: () {
            if (_payingRequestId != null) {
              _payRequest(
                _payingRequestId!,
                paymentDate: _paymentDate,
                paymentMethod: _paymentMethod,
                paymentProof: _paymentProof,
                paymentNotes: _paymentNotes.isEmpty ? null : _paymentNotes,
              );
            }
          },
          icon: const Icon(Icons.check),
          label: Text(loc.confirmPayment),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.blue,
            foregroundColor: Colors.white,
          ),
        ),
      ],
    );
  }
  
  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    
    if (_hasUserLoadError) {
      return Scaffold(
        appBar: AppBar(
          title: Text(loc.paymentManagement),
        ),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(
                  Icons.error_outline,
                  size: 80,
                  color: Colors.red,
                ),
                const SizedBox(height: 24),
                Text(
                  loc.errorLoading,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                if (_errorMessage != null)
                  Text(
                    _errorMessage!,
                    style: TextStyle(color: Colors.grey[600]),
                    textAlign: TextAlign.center,
                  ),
                const SizedBox(height: 32),
                ElevatedButton.icon(
                  onPressed: () {
                    setState(() => _isLoading = true);
                    _loadCurrentUser();
                  },
                  icon: const Icon(Icons.refresh),
                  label: Text(loc.tryAgain),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 32,
                      vertical: 16,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }
    
    if (_isLoading || _currentUser == null || _tabController == null) {
      return Scaffold(
        appBar: AppBar(
          title: Text(loc.paymentManagement),
        ),
        body: SkeletonLoading.list(itemCount: 5),
      );
    }
    
    return Scaffold(
      appBar: AppBar(
        title: _isSearchVisible
            ? TextField(
                controller: _searchController,
                autofocus: true,
                decoration: InputDecoration(
                  hintText: loc.search,
                  border: InputBorder.none,
                  hintStyle: TextStyle(color: Colors.grey[400]),
                ),
                style: const TextStyle(color: Colors.white),
                onChanged: (value) {
                  setState(() {
                    _searchText = value;
                    _currentPage = 1;
                  });
                },
              )
            : Text(loc.paymentManagement),
        actions: [
          IconButton(
            icon: Icon(_isSearchVisible ? Icons.close : Icons.search),
            onPressed: () {
              setState(() {
                _isSearchVisible = !_isSearchVisible;
                if (!_isSearchVisible) {
                  _searchController.clear();
                  _searchText = '';
                  _currentPage = 1;
                }
              });
            },
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadData,
          ),
        ],
        bottom: _currentUser?.role == 'technician'
            ? null
            : TabBar(
                controller: _tabController,
                isScrollable: true,
                tabs: [
                  Tab(text: loc.pendingRequests),
                  Tab(text: loc.approvedRequests),
                  Tab(text: loc.invoicedRequests),
                  Tab(text: loc.paidRequests),
                  Tab(text: loc.rejectedRequests),
                ],
              ),
      ),
      body: Stack(
        children: [
          _currentUser?.role == 'technician'
              ? _buildTechnicianView()
              : TabBarView(
                  controller: _tabController,
                  children: [
                    _buildTabContent('pending'),
                    _buildTabContent('approved'),
                    _buildTabContent('invoiced'),
                    _buildTabContent('paid'),
                    _buildTabContent('rejected'),
                  ],
                ),
          if (_isCreateRequestOpen) _buildCreateRequestDialog(),
          if (_isDetailDialogOpen && _selectedPaymentRequest != null) _buildDetailDialog(),
        ],
      ),
      floatingActionButton: _currentUser?.role == 'technician'
          ? FloatingActionButton.extended(
              onPressed: () => setState(() => _isCreateRequestOpen = true),
              icon: const Icon(Icons.add),
              label: Text(loc.createPaymentRequest),
            )
          : null,
    );
  }
  
  Widget _buildTabContent(String status) {
    final requests = _filteredRequests.where((r) => r.status == status).toList();
    
    return RefreshIndicator(
      onRefresh: _loadData,
      child: Column(
        children: [
          _buildFiltersSection(),
          _buildStatisticsCards(),
          Expanded(
            child: requests.isEmpty
                ? _buildEmptyState()
                : _buildRequestsList(requests),
          ),
        ],
      ),
    );
  }
  
  Widget _buildTechnicianView() {
    return RefreshIndicator(
      onRefresh: _loadData,
      child: Column(
        children: [
          _buildFiltersSection(),
          _buildStatisticsCards(),
          Expanded(
            child: _filteredRequests.isEmpty
                ? _buildEmptyState()
                : _buildRequestsList(_filteredRequests),
          ),
        ],
      ),
    );
  }
  
  Widget _buildFiltersSection() {
    final loc = AppLocalizations.of(context)!;
    
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        children: [
          InkWell(
            onTap: () {
              setState(() {
                _isFiltersExpanded = !_isFiltersExpanded;
              });
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.blue[200]!),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(Icons.filter_list, color: Colors.blue[700], size: 20),
                      const SizedBox(width: 8),
                      Text(
                        loc.filters,
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: Colors.blue[700],
                        ),
                      ),
                    ],
                  ),
                  Icon(
                    _isFiltersExpanded ? Icons.expand_less : Icons.expand_more,
                    color: Colors.blue[700],
                  ),
                ],
              ),
            ),
          ),
          if (_isFiltersExpanded)
            Card(
              margin: const EdgeInsets.only(top: 8),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _filterPeriod,
                        decoration: InputDecoration(
                          labelText: loc.filterPeriod,
                          border: const OutlineInputBorder(),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        items: [
                          DropdownMenuItem(value: 'all', child: Text(loc.periodAll)),
                          DropdownMenuItem(value: 'today', child: Text(loc.periodToday)),
                          DropdownMenuItem(value: 'week', child: Text(loc.periodWeek)),
                          DropdownMenuItem(value: 'month', child: Text(loc.periodMonth)),
                        ],
                        onChanged: (value) {
                          setState(() {
                            _filterPeriod = value!;
                            _currentPage = 1;
                          });
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    if (_currentUser?.role == 'administrator')
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _filterTechnician,
                          decoration: InputDecoration(
                            labelText: loc.technician,
                            border: const OutlineInputBorder(),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: [
                            DropdownMenuItem(value: 'all', child: Text(loc.periodAll)),
                            ..._technicians.map((tech) => DropdownMenuItem(
                              value: tech.id.toString(),
                              child: Text(tech.name),
                            )),
                          ],
                          onChanged: (value) {
                            setState(() {
                              _filterTechnician = value!;
                              _currentPage = 1;
                            });
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
  
  Widget _buildStatisticsCards() {
    final loc = AppLocalizations.of(context)!;
    final stats = _statistics;
    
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
            icon: Icons.pending_actions,
            value: '€${stats['pendingValue'].toStringAsFixed(2)}',
            color: Colors.orange,
          ),
          Container(
            width: 1,
            height: 30,
            color: Colors.grey[300],
          ),
          _buildCompactStat(
            icon: Icons.check_circle,
            value: '€${stats['paidValue'].toStringAsFixed(2)}',
            color: Colors.green,
          ),
          Container(
            width: 1,
            height: 30,
            color: Colors.grey[300],
          ),
          _buildCompactStat(
            icon: Icons.list_alt,
            value: '${stats['total']}',
            color: Colors.blue,
          ),
        ],
      ),
    );
  }
  
  Widget _buildCompactStat({
    required IconData icon,
    required String value,
    required Color color,
  }) {
    return Row(
      children: [
        Icon(icon, color: color, size: 18),
        const SizedBox(width: 6),
        Text(
          value,
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 14,
            color: color,
          ),
        ),
      ],
    );
  }
  
  Widget _buildRequestsList(List<PaymentRequest> requests) {
    final paginated = _getPaginatedRequests(requests);
    final totalPages = _getTotalPages(requests);
    
    return Column(
      children: [
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: paginated.length,
            itemBuilder: (context, index) => _buildPaymentRequestCard(paginated[index]),
          ),
        ),
        if (totalPages > 1) _buildPaginationControls(totalPages),
      ],
    );
  }
  
  Widget _buildPaymentRequestCard(PaymentRequest request) {
    final loc = AppLocalizations.of(context)!;
    final orders = _getServiceOrdersForRequest(request.serviceOrderIds);
    
    final canApprove = _currentUser?.role == 'administrator' && request.status == 'pending';
    final canReject = _currentUser?.role == 'administrator' && 
        (request.status == 'pending' || request.status == 'approved');
    final canInvoice = _currentUser?.role == 'administrator' && request.status == 'approved';
    final canPay = _currentUser?.role == 'administrator' && request.status == 'invoiced';
    
    // Get first client name from orders for display
    final firstClientName = orders.isNotEmpty 
        ? (orders.first.clientName ?? loc.unknown)
        : loc.unknown;
    
    return Card(
      elevation: 1,
      margin: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: () {
          setState(() {
            _selectedPaymentRequest = request;
            _isDetailDialogOpen = true;
          });
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        Text(
                          '#${request.id}',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          '–',
                          style: TextStyle(color: Colors.grey[400]),
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            firstClientName,
                            style: TextStyle(
                              fontSize: 14,
                              color: Colors.grey[700],
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '€${request.totalAmount.toStringAsFixed(2)}',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 18,
                      color: Colors.green[700],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: _getStatusColor(request.status).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: _getStatusColor(request.status),
                        width: 1,
                      ),
                    ),
                    child: Text(
                      _getStatusLabel(request.status),
                      style: TextStyle(
                        color: _getStatusColor(request.status),
                        fontWeight: FontWeight.w600,
                        fontSize: 11,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Icon(Icons.description, size: 14, color: Colors.grey[500]),
                  const SizedBox(width: 4),
                  Text(
                    '${orders.length}',
                    style: TextStyle(
                      fontSize: 13,
                      color: Colors.grey[600],
                    ),
                  ),
                  if (_currentUser?.role != 'technician') ...[
                    const SizedBox(width: 12),
                    Icon(Icons.person, size: 14, color: Colors.grey[500]),
                    const SizedBox(width: 4),
                    Flexible(
                      child: Text(
                        request.technicianName ?? loc.unknown,
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey[600],
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ],
              ),
              if (_currentUser?.role == 'administrator' && 
                  (canApprove || canReject || canInvoice || canPay))
                ...[
                  const Divider(height: 24),
                  Row(
                    children: [
                      if (canApprove)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _approveRequest(request.id),
                            icon: const Icon(Icons.check, size: 24),
                            label: Text(loc.approveRequest),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(48, 48),
                            ),
                          ),
                        ),
                      if (canApprove && canReject) const SizedBox(width: 8),
                      if (canReject)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () {
                              _showRejectDialog(request.id);
                            },
                            icon: const Icon(Icons.close, size: 24),
                            label: Text(loc.rejectRequest),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.red,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(48, 48),
                            ),
                          ),
                        ),
                      if (canInvoice)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _invoiceRequest(request.id),
                            icon: const Icon(Icons.receipt, size: 24),
                            label: Text(loc.invoiceRequest),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.purple,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(48, 48),
                            ),
                          ),
                        ),
                      if (canPay)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _showPaymentModal(request.id),
                            icon: const Icon(Icons.payments, size: 24),
                            label: Text(loc.payRequest),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.blue,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(48, 48),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildEmptyState() {
    final loc = AppLocalizations.of(context)!;
    
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.payment, size: 80, color: Colors.grey[400]),
          const SizedBox(height: 16),
          Text(
            loc.noPaymentRequests,
            style: TextStyle(fontSize: 18, color: Colors.grey[600]),
          ),
        ],
      ),
    );
  }
  
  Widget _buildPaginationControls(int totalPages) {
    final loc = AppLocalizations.of(context)!;
    
    return Container(
      padding: const EdgeInsets.all(16),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          IconButton(
            icon: const Icon(Icons.chevron_left),
            onPressed: _currentPage > 1
                ? () => setState(() => _currentPage--)
                : null,
          ),
          const SizedBox(width: 16),
          Text(
            '${loc.page} $_currentPage / $totalPages',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(width: 16),
          IconButton(
            icon: const Icon(Icons.chevron_right),
            onPressed: _currentPage < totalPages
                ? () => setState(() => _currentPage++)
                : null,
          ),
        ],
      ),
    );
  }
  
  void _showRejectDialog(int requestId) {
    final loc = AppLocalizations.of(context)!;
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(loc.rejectRequest),
        content: TextField(
          controller: _rejectNotesController,
          decoration: InputDecoration(
            labelText: loc.rejectionReason,
            border: const OutlineInputBorder(),
          ),
          maxLines: 3,
          onChanged: (value) => _rejectNotes = value,
        ),
        actions: [
          TextButton(
            onPressed: () {
              setState(() {
                _rejectNotes = '';
                _rejectNotesController.clear();
              });
              Navigator.pop(context);
            },
            child: Text(loc.cancel),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              _rejectRequest(requestId, _rejectNotes);
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: Text(loc.rejectRequest),
          ),
        ],
      ),
    );
  }
  
  Widget _buildCreateRequestDialog() {
    final loc = AppLocalizations.of(context)!;
    
    return Dialog(
      insetPadding: const EdgeInsets.all(16),
      child: Container(
        width: double.infinity,
        constraints: const BoxConstraints(maxHeight: 600),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Header
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Theme.of(context).primaryColor,
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(4),
                  topRight: Radius.circular(4),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    loc.createPaymentRequest,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: Colors.white),
                    onPressed: () {
                      setState(() {
                        _isCreateRequestOpen = false;
                        _selectedServiceOrders.clear();
                        _selectedClientFilter = 'all';
                      });
                    },
                  ),
                ],
              ),
            ),
            
            // Filter by Client
            Padding(
              padding: const EdgeInsets.all(16),
              child: DropdownButtonFormField<String>(
                value: _selectedClientFilter,
                decoration: InputDecoration(
                  labelText: loc.filterClient,
                  border: const OutlineInputBorder(),
                ),
                items: [
                  DropdownMenuItem(
                    value: 'all',
                    child: Text(loc.allClients),
                  ),
                  ..._getAvailableClients().map((client) => DropdownMenuItem(
                    value: client['id'].toString(),
                    child: Text(client['name'] ?? ''),
                  )),
                ],
                onChanged: (value) {
                  setState(() {
                    _selectedClientFilter = value!;
                  });
                },
              ),
            ),
            
            // Select All checkbox
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  Checkbox(
                    value: _isAllSelected(),
                    onChanged: (checked) {
                      _handleSelectAll(checked ?? false);
                    },
                  ),
                  Text(
                    loc.selectAll,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const Spacer(),
                  Text(
                    '${_selectedServiceOrders.length} ${loc.selected}',
                    style: TextStyle(color: Colors.grey[600]),
                  ),
                ],
              ),
            ),
            
            // Service Orders List
            Expanded(
              child: _completedOrders.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Text(
                          loc.noCompletedOrders,
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey[600]),
                        ),
                      ),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _completedOrders.length,
                      itemBuilder: (context, index) {
                        final order = _completedOrders[index];
                        final isSelected = _selectedServiceOrders.contains(order.id);
                        
                        return Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          color: isSelected ? Colors.blue.shade50 : null,
                          child: CheckboxListTile(
                            value: isSelected,
                            onChanged: (checked) {
                              setState(() {
                                if (checked == true) {
                                  _selectedServiceOrders.add(order.id);
                                } else {
                                  _selectedServiceOrders.remove(order.id);
                                }
                              });
                            },
                            title: Text(
                              'OS #${order.id} - ${order.clientName ?? loc.unknown}',
                              style: const TextStyle(fontWeight: FontWeight.bold),
                            ),
                            subtitle: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const SizedBox(height: 4),
                                Text('${order.vehicle} - ${order.plate}'),
                                const SizedBox(height: 2),
                                Text(
                                  DateFormat('dd/MM/yyyy').format(order.date),
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey[600],
                                  ),
                                ),
                              ],
                            ),
                            secondary: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.green.shade100,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                '€${order.serviceValue?.toStringAsFixed(2) ?? '0.00'}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: Colors.green,
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
            ),
            
            // Total and Submit
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey[100],
                borderRadius: const BorderRadius.only(
                  bottomLeft: Radius.circular(4),
                  bottomRight: Radius.circular(4),
                ),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        loc.totalAmount,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      Text(
                        '€${_selectedOrdersTotal.toStringAsFixed(2)}',
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                          color: Colors.green,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _selectedServiceOrders.isEmpty
                          ? null
                          : _createPaymentRequest,
                      icon: const Icon(Icons.send),
                      label: Text(loc.submitRequest),
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.all(16),
                        backgroundColor: Colors.green,
                        foregroundColor: Colors.white,
                        textStyle: const TextStyle(fontSize: 16),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildDetailDialog() {
    final loc = AppLocalizations.of(context)!;
    final request = _selectedPaymentRequest!;
    final orders = _getServiceOrdersForRequest(request.serviceOrderIds);
    
    return Material(
      color: Colors.black54,
      child: Center(
        child: Container(
          width: MediaQuery.of(context).size.width * 0.9,
          height: MediaQuery.of(context).size.height * 0.8,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: _getStatusColor(request.status).withOpacity(0.2),
                  borderRadius: const BorderRadius.only(
                    topLeft: Radius.circular(12),
                    topRight: Radius.circular(12),
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Icon(
                          _getStatusIcon(request.status),
                          color: _getStatusColor(request.status),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          '${loc.paymentRequest} #${request.id}',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () {
                        setState(() {
                          _isDetailDialogOpen = false;
                          _selectedPaymentRequest = null;
                        });
                      },
                    ),
                  ],
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                loc.requestInformation,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const Divider(),
                              _buildInfoRow(
                                loc.status,
                                _getStatusLabel(request.status),
                              ),
                              _buildInfoRow(
                                loc.technician,
                                request.technicianName ?? loc.unknown,
                              ),
                              _buildInfoRow(
                                loc.date,
                                DateFormat('dd/MM/yyyy HH:mm').format(request.createdAt),
                              ),
                              _buildInfoRow(
                                loc.totalAmount,
                                '€${request.totalAmount.toStringAsFixed(2)}',
                              ),
                              if (request.notes != null && request.notes!.isNotEmpty)
                                ...[
                                  const SizedBox(height: 8),
                                  Text(
                                    loc.notes,
                                    style: const TextStyle(fontWeight: FontWeight.bold),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(request.notes!),
                                ],
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        loc.includedOrders,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ...orders.map((order) => Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          leading: const Icon(Icons.car_repair),
                          title: Text(
                            '${loc.serviceOrder} #${order.id}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${loc.client}: ${order.clientName ?? loc.unknown}'),
                              Text('${loc.vehicle}: ${order.vehicle}'),
                              Text('${loc.baseValue}: €${order.serviceValue?.toStringAsFixed(2) ?? '0.00'}'),
                            ],
                          ),
                        ),
                      )),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            '$label:',
            style: TextStyle(color: Colors.grey[600]),
          ),
          Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }
}
