import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/service_order_provider.dart';
import '../providers/client_provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/service_order.dart';
import '../models/client.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../utils/service_order_utils.dart';
import '../widgets/service_order_filters.dart';
import '../widgets/skeleton_loading.dart';
import '../widgets/empty_state.dart';
import 'service_order_details_screen.dart';
import 'add_service_order_screen.dart';

class ServiceOrdersScreen extends StatefulWidget {
  final String? initialStatus;
  
  const ServiceOrdersScreen({super.key, this.initialStatus});

  @override
  State<ServiceOrdersScreen> createState() => _ServiceOrdersScreenState();
}

class _ServiceOrdersScreenState extends State<ServiceOrdersScreen> {
  // Filter states
  String _searchQuery = '';
  String _statusFilter = 'all';
  String _clientFilter = 'all';
  String _technicianFilter = 'all';
  String _serviceTypeFilter = 'all';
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

  List<Map<String, dynamic>> _technicians = [];

  @override
  void initState() {
    super.initState();
    
    // Apply initial filter if provided
    if (widget.initialStatus != null && widget.initialStatus!.isNotEmpty) {
      _statusFilter = widget.initialStatus!;
    }
    
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ServiceOrderProvider>().fetchServiceOrders();
      context.read<ClientProvider>().fetchClients();
      _loadTechnicians();
    });
  }

  Future<void> _loadTechnicians() async {
    try {
      final authProvider = context.read<AuthProvider>();
      if (authProvider.user != null) {
        final response = await ApiService.get('/api/users');
        final responseData = jsonDecode(response.body);
        final usersList = ApiService.extractList(responseData);
        
        setState(() {
          _technicians = usersList
              .where((u) => u['role'] == 'technician' || u['role'] == 'administrator')
              .map((u) => u as Map<String, dynamic>)
              .toList();
        });
      }
    } catch (e) {
      // Handle error silently
    }
  }

  void _clearFilters() {
    setState(() {
      _searchQuery = '';
      _statusFilter = 'all';
      _clientFilter = 'all';
      _technicianFilter = 'all';
      _serviceTypeFilter = 'all';
      _dateFrom = '';
      _dateTo = '';
      _valueFrom = '';
      _valueTo = '';
      _currentPage = 1;
    });
  }

  List<ServiceOrder> _getFilteredAndSortedOrders(List<ServiceOrder> orders, List<Client> clients) {
    // Apply filters
    var filtered = orders.where((order) {
      // Search filter
      if (_searchQuery.isNotEmpty) {
        final searchLower = _searchQuery.toLowerCase();
        final searchableText = [
          order.plate ?? '',
          order.chassis ?? '',
          order.clientName ?? '',
          order.vehicle,
        ].join(' ').toLowerCase();
        
        if (!searchableText.contains(searchLower)) return false;
      }

      // Status filter
      if (_statusFilter != 'all' && order.status != _statusFilter) return false;

      // Client filter
      if (_clientFilter != 'all' && order.clientId.toString() != _clientFilter) return false;

      // Technician filter
      if (_technicianFilter != 'all' && order.technicianId.toString() != _technicianFilter) return false;

      // Service type filter
      if (_serviceTypeFilter != 'all' && order.serviceType != _serviceTypeFilter) return false;

      // Date from filter
      if (_dateFrom.isNotEmpty) {
        final fromDate = DateTime.parse(_dateFrom);
        if (order.date.isBefore(fromDate)) return false;
      }

      // Date to filter
      if (_dateTo.isNotEmpty) {
        final toDate = DateTime.parse(_dateTo).add(const Duration(days: 1));
        if (order.date.isAfter(toDate)) return false;
      }

      // Value from filter
      if (_valueFrom.isNotEmpty) {
        final minValue = double.tryParse(_valueFrom) ?? 0;
        final orderValue = order.serviceValue ?? 0;
        if (orderValue < minValue) return false;
      }

      // Value to filter
      if (_valueTo.isNotEmpty) {
        final maxValue = double.tryParse(_valueTo) ?? double.infinity;
        final orderValue = order.serviceValue ?? 0;
        if (orderValue > maxValue) return false;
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
        case 'technician':
          aValue = (a.technicianName ?? '').toLowerCase();
          bValue = (b.technicianName ?? '').toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'value':
          aValue = a.serviceValue ?? 0;
          bValue = b.serviceValue ?? 0;
          break;
        case 'vehicle':
          aValue = a.vehicle.toLowerCase();
          bValue = b.vehicle.toLowerCase();
          break;
        default:
          return 0;
      }

      final comparison = Comparable.compare(aValue as Comparable, bValue as Comparable);
      return _sortDirection == 'asc' ? comparison : -comparison;
    });

    return filtered;
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = context.watch<AuthProvider>();
    final user = authProvider.user;
    final isManager = user?.role == 'manager';

    return Consumer2<ServiceOrderProvider, ClientProvider>(
      builder: (context, serviceOrderProvider, clientProvider, child) {
        final allOrders = serviceOrderProvider.serviceOrders;
        final clients = clientProvider.clients;
        
        // Apply filters and sorting
        final filteredOrders = _getFilteredAndSortedOrders(allOrders, clients);
        
        // Apply pagination with page clamping
        final totalPages = filteredOrders.isEmpty ? 1 : (filteredOrders.length / _itemsPerPage).ceil();
        
        // Clamp current page to valid range to prevent RangeError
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
        final endIndex = (startIndex + _itemsPerPage).clamp(0, filteredOrders.length);
        final paginatedOrders = filteredOrders.isEmpty ? <ServiceOrder>[] : filteredOrders.sublist(
          startIndex.clamp(0, filteredOrders.length),
          endIndex,
        );

        return Stack(
          children: [
            Column(
              children: [
                // Filters
                Padding(
                  padding: AppSpacing.paddingMd,
                  child: ServiceOrderFilters(
                    searchQuery: _searchQuery,
                    statusFilter: _statusFilter,
                    clientFilter: _clientFilter,
                    technicianFilter: _technicianFilter,
                    serviceTypeFilter: _serviceTypeFilter,
                    dateFrom: _dateFrom,
                    dateTo: _dateTo,
                    valueFrom: _valueFrom,
                    valueTo: _valueTo,
                    sortField: _sortField,
                    sortDirection: _sortDirection,
                    clients: clients,
                    technicians: _technicians,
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
                    onTechnicianFilterChanged: (value) {
                      setState(() {
                        _technicianFilter = value;
                        _currentPage = 1;
                      });
                    },
                    onServiceTypeFilterChanged: (value) {
                      setState(() {
                        _serviceTypeFilter = value;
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
                    onSortFieldChanged: (value) {
                      setState(() {
                        _sortField = value;
                      });
                    },
                    onSortDirectionChanged: (value) {
                      setState(() {
                        _sortDirection = value;
                      });
                    },
                    onClearFilters: _clearFilters,
                  ),
                ),

                // Order list
                Expanded(
                  child: serviceOrderProvider.isLoading
                      ? SkeletonLoading.list(itemCount: 5)
                      : filteredOrders.isEmpty
                          ? EmptyState(
                              icon: Icons.build_outlined,
                              message: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? AppLocalizations.of(context)!.soNoOrdersFilters
                                  : AppLocalizations.of(context)!.soNoOrders,
                              description: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? AppLocalizations.of(context)!.soClearFilters
                                  : null,
                              actionLabel: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? AppLocalizations.of(context)!.soClearFilters
                                  : null,
                              onAction: _searchQuery.isNotEmpty || _statusFilter != 'all'
                                  ? _clearFilters
                                  : null,
                            )
                          : RefreshIndicator(
                              onRefresh: () => serviceOrderProvider.fetchServiceOrders(),
                              child: Column(
                                children: [
                                  Expanded(
                                    child: ListView.builder(
                                      padding: const EdgeInsets.symmetric(horizontal: 16),
                                      itemCount: paginatedOrders.length,
                                      itemBuilder: (context, index) {
                                        final order = paginatedOrders[index];
                                        return _buildOrderCard(order, user?.role);
                                      },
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
                                            AppLocalizations.of(context)!.soPagination(_currentPage, totalPages, filteredOrders.length),
                                            style: const TextStyle(fontSize: 12),
                                          ),
                                          Row(
                                            children: [
                                              IconButton(
                                                onPressed: _currentPage > 1
                                                    ? () => setState(() => _currentPage--)
                                                    : null,
                                                icon: const Icon(Icons.chevron_left),
                                              ),
                                              Text('$_currentPage'),
                                              IconButton(
                                                onPressed: _currentPage < totalPages
                                                    ? () => setState(() => _currentPage++)
                                                    : null,
                                                icon: const Icon(Icons.chevron_right),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                ],
                              ),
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
                        builder: (context) => const AddServiceOrderScreen(),
                      ),
                    ).then((result) {
                      if (result == true) {
                        serviceOrderProvider.fetchServiceOrders();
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

  Widget _buildOrderCard(ServiceOrder order, String? userRole) {
    final statusColor = ServiceOrderUtils.getStatusColor(order.status);
    final statusName = ServiceOrderUtils.getStatusName(context, order.status);
    final serviceTypeColor = ServiceOrderUtils.getServiceTypeColor(order.serviceType);
    final serviceTypeName = ServiceOrderUtils.getServiceTypeName(context, order.serviceType);
    final l10n = AppLocalizations.of(context)!;

    final displayValue = userRole == 'administrator' && order.adminValue > 0
        ? order.adminValue
        : (order.serviceValue ?? 0.0);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 1,
      child: InkWell(
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => ServiceOrderDetailsScreen(
                serviceOrderId: order.id,
              ),
            ),
          ).then((result) {
            if (result == true) {
              context.read<ServiceOrderProvider>().fetchServiceOrders();
            }
          });
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header row
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Left: OS number + status badge
                  Expanded(
                    flex: 3,
                    child: Row(
                      children: [
                        Text(
                          '#OS-${order.id.toString().padLeft(3, '0')}',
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
                                displayValue.toStringAsFixed(2),
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                  color: AppColors.success,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (userRole == 'administrator' && order.adminValue > 0 && order.serviceValue != null)
                          Text(
                            '${l10n.soBaseValue}: €${order.serviceValue!.toStringAsFixed(2)}',
                            style: const TextStyle(fontSize: 10, color: Colors.grey),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              // Client name
              Text(
                order.clientName ?? l10n.soClientNotFound,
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
                '${order.vehicle}${order.plate != null ? ' - ${order.plate}' : ''}',
                style: TextStyle(
                  fontSize: 13,
                  color: Colors.grey[600],
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 8),

              // Bottom row: service type badge + technician + date
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        Flexible(
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: serviceTypeColor.withOpacity(0.15),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: serviceTypeColor.withOpacity(0.3)),
                            ),
                            child: Text(
                              serviceTypeName,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: serviceTypeColor,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            order.technicianName ?? '',
                            style: const TextStyle(fontSize: 11, color: Colors.grey),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    DateFormat('dd/MM/yyyy').format(order.date),
                    style: const TextStyle(fontSize: 11, color: Colors.grey),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
