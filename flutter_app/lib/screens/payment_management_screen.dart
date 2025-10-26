import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/payment_request.dart';
import '../models/service_order.dart';
import '../models/user.dart';
import '../services/api_service.dart';
import '../utils/app_localizations.dart';
import '../utils/toast_utils.dart';
import '../widgets/loading_widget.dart';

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
        _errorMessage = '${AppLocalizations.of(context)!.translate('error_loading')}: $e';
      });
      if (mounted) {
        ToastUtils.showError('${AppLocalizations.of(context)!.translate('error_loading')}: $e');
      }
    }
  }
  
  String _getStatusLabel(String status) {
    final loc = AppLocalizations.of(context)!;
    switch (status) {
      case 'pending':
        return loc.translate('status_pending');
      case 'approved':
        return loc.translate('status_approved');
      case 'invoiced':
        return loc.translate('status_invoiced');
      case 'paid':
        return loc.translate('status_paid');
      case 'rejected':
        return loc.translate('status_rejected');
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
      ToastUtils.showError(loc.translate('select_at_least_one_order'));
      return;
    }
    
    try {
      final response = await ApiService.post('/api/payment-requests', {
        'serviceOrderIds': _selectedServiceOrders.toString(),
        'totalAmount': _selectedOrdersTotal,
      });
      
      if (response.statusCode == 200 || response.statusCode == 201) {
        ToastUtils.showSuccess(loc.translate('request_created_success'));
        setState(() {
          _isCreateRequestOpen = false;
          _selectedServiceOrders.clear();
          _selectedClientFilter = 'all';
        });
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.translate('create_error')}: $e');
    }
  }
  
  Future<void> _approveRequest(int requestId) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/approve', {});
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.translate('request_approved_success'));
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.translate('error')}: $e');
    }
  }
  
  Future<void> _rejectRequest(int requestId, String notes) async {
    final loc = AppLocalizations.of(context)!;
    
    if (notes.trim().isEmpty) {
      ToastUtils.showError(loc.translate('provide_rejection_reason'));
      return;
    }
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/reject', {
        'notes': notes,
      });
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.translate('request_rejected_success'));
        setState(() {
          _rejectNotes = '';
          _rejectNotesController.clear();
        });
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.translate('error')}: $e');
    }
  }
  
  Future<void> _invoiceRequest(int requestId) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/invoice', {});
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.translate('request_invoiced_success'));
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.translate('error')}: $e');
    }
  }
  
  Future<void> _payRequest(int requestId) async {
    final loc = AppLocalizations.of(context)!;
    
    try {
      final response = await ApiService.put('/api/payment-requests/$requestId/pay', {});
      
      if (response.statusCode == 200) {
        ToastUtils.showSuccess(loc.translate('request_paid_success'));
        _loadData();
      }
    } catch (e) {
      ToastUtils.showError('${loc.translate('error')}: $e');
    }
  }
  
  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    
    if (_hasUserLoadError) {
      return Scaffold(
        appBar: AppBar(
          title: Text(loc.translate('payment_management')),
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
                  loc.translate('error_loading'),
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
                  label: Text(loc.translate('try_again')),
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
          title: Text(loc.translate('payment_management')),
        ),
        body: const LoadingWidget(),
      );
    }
    
    return Scaffold(
      appBar: AppBar(
        title: _isSearchVisible
            ? TextField(
                controller: _searchController,
                autofocus: true,
                decoration: InputDecoration(
                  hintText: loc.translate('search'),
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
            : Text(loc.translate('payment_management')),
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
                  Tab(text: loc.translate('pending_requests')),
                  Tab(text: loc.translate('approved_requests')),
                  Tab(text: loc.translate('invoiced_requests')),
                  Tab(text: loc.translate('paid_requests')),
                  Tab(text: loc.translate('rejected_requests')),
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
              label: Text(loc.translate('create_payment_request')),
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
                        loc.translate('filters'),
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
                          labelText: loc.translate('filter_period'),
                          border: const OutlineInputBorder(),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        items: [
                          DropdownMenuItem(value: 'all', child: Text(loc.translate('period_all'))),
                          DropdownMenuItem(value: 'today', child: Text(loc.translate('period_today'))),
                          DropdownMenuItem(value: 'week', child: Text(loc.translate('period_week'))),
                          DropdownMenuItem(value: 'month', child: Text(loc.translate('period_month'))),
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
                            labelText: loc.translate('technician'),
                            border: const OutlineInputBorder(),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: [
                            DropdownMenuItem(value: 'all', child: Text(loc.translate('period_all'))),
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
        ? (orders.first.clientName ?? loc.translate('unknown'))
        : loc.translate('unknown');
    
    return Card(
      elevation: 2,
      margin: const EdgeInsets.only(bottom: 16),
      child: InkWell(
        onTap: () {
          setState(() {
            _selectedPaymentRequest = request;
            _isDetailDialogOpen = true;
          });
        },
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${loc.translate('payment_request')} #${request.id}',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Icon(
                              Icons.person,
                              size: 14,
                              color: Colors.grey[600],
                            ),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                firstClientName,
                                style: TextStyle(
                                  fontSize: 14,
                                  color: Colors.grey[700],
                                  fontWeight: FontWeight.w500,
                                ),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _getStatusColor(request.status).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: _getStatusColor(request.status),
                        width: 1.5,
                      ),
                    ),
                    child: Text(
                      _getStatusLabel(request.status),
                      style: TextStyle(
                        color: _getStatusColor(request.status),
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
              const Divider(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.list_alt,
                        size: 16,
                        color: Colors.grey[600],
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${loc.translate('selected_orders')}:',
                        style: TextStyle(
                          color: Colors.grey[700],
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    '${orders.length}',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.euro,
                        size: 16,
                        color: Colors.green[700],
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${loc.translate('total_amount')}:',
                        style: TextStyle(
                          color: Colors.grey[700],
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    '€${request.totalAmount.toStringAsFixed(2)}',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 20,
                      color: Colors.green[700],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.calendar_today,
                        size: 14,
                        color: Colors.grey[600],
                      ),
                      const SizedBox(width: 8),
                      Text(
                        DateFormat('dd/MM/yyyy').format(request.createdAt),
                        style: TextStyle(
                          color: Colors.grey[600],
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                  if (_currentUser?.role == 'technician')
                    Text(
                      request.technicianName ?? loc.translate('unknown'),
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey[600],
                      ),
                    ),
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
                            icon: const Icon(Icons.check, size: 16),
                            label: Text(loc.translate('approve_request')),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green,
                              foregroundColor: Colors.white,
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
                            icon: const Icon(Icons.close, size: 16),
                            label: Text(loc.translate('reject_request')),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.red,
                              foregroundColor: Colors.white,
                            ),
                          ),
                        ),
                      if (canInvoice)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _invoiceRequest(request.id),
                            icon: const Icon(Icons.receipt, size: 16),
                            label: Text(loc.translate('invoice_request')),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.purple,
                              foregroundColor: Colors.white,
                            ),
                          ),
                        ),
                      if (canPay)
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _payRequest(request.id),
                            icon: const Icon(Icons.payments, size: 16),
                            label: Text(loc.translate('pay_request')),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.blue,
                              foregroundColor: Colors.white,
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
            loc.translate('no_payment_requests'),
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
            '${loc.translate('page')} $_currentPage / $totalPages',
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
        title: Text(loc.translate('reject_request')),
        content: TextField(
          controller: _rejectNotesController,
          decoration: InputDecoration(
            labelText: loc.translate('rejection_reason'),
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
            child: Text(loc.translate('cancel')),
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
            child: Text(loc.translate('reject_request')),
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
                    loc.translate('create_payment_request'),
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
                  labelText: loc.translate('filter_client'),
                  border: const OutlineInputBorder(),
                ),
                items: [
                  DropdownMenuItem(
                    value: 'all',
                    child: Text(loc.translate('all_clients')),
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
                    loc.translate('select_all'),
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const Spacer(),
                  Text(
                    '${_selectedServiceOrders.length} ${loc.translate('selected')}',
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
                          loc.translate('no_completed_orders'),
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
                              'OS #${order.id} - ${order.clientName ?? loc.translate('unknown')}',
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
                        loc.translate('total_amount'),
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
                      label: Text(loc.translate('submit_request')),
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
                          '${loc.translate('payment_request')} #${request.id}',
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
                                loc.translate('request_information'),
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const Divider(),
                              _buildInfoRow(
                                loc.translate('status'),
                                _getStatusLabel(request.status),
                              ),
                              _buildInfoRow(
                                loc.translate('technician'),
                                request.technicianName ?? loc.translate('unknown'),
                              ),
                              _buildInfoRow(
                                loc.translate('date'),
                                DateFormat('dd/MM/yyyy HH:mm').format(request.createdAt),
                              ),
                              _buildInfoRow(
                                loc.translate('total_amount'),
                                '€${request.totalAmount.toStringAsFixed(2)}',
                              ),
                              if (request.notes != null && request.notes!.isNotEmpty)
                                ...[
                                  const SizedBox(height: 8),
                                  Text(
                                    loc.translate('notes'),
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
                        loc.translate('included_orders'),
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
                            '${loc.translate('service_order')} #${order.id}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${loc.translate('client')}: ${order.clientName ?? loc.translate('unknown')}'),
                              Text('${loc.translate('vehicle')}: ${order.vehicle}'),
                              Text('${loc.translate('base_value')}: €${order.serviceValue?.toStringAsFixed(2) ?? '0.00'}'),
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
