import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/client.dart';
import '../models/service_order.dart';
import '../theme/app_colors.dart';
import '../utils/service_order_utils.dart';

class ClientDetailsScreen extends StatefulWidget {
  final int clientId;

  const ClientDetailsScreen({super.key, required this.clientId});

  @override
  State<ClientDetailsScreen> createState() => _ClientDetailsScreenState();
}

class _ClientDetailsScreenState extends State<ClientDetailsScreen> {
  bool _isLoading = true;
  Client? _client;
  List<ServiceOrder> _serviceOrders = [];
  String? _errorMessage;
  
  // Stats from backend (optimized)
  int _totalOrders = 0;
  int _completedOrders = 0;
  int _pendingOrders = 0;
  double _totalRevenue = 0.0;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      // Fetch client data and stats in parallel
      final clientResponse = await ApiService.get('/api/clients/${widget.clientId}');
      final statsResponse = await ApiService.get('/api/clients/${widget.clientId}/stats');
      final ordersResponse = await ApiService.get('/api/service-orders/client/${widget.clientId}');

      // Parse client data
      final clientResponseData = jsonDecode(clientResponse.body);
      final clientData = (clientResponseData is Map && clientResponseData.containsKey('data'))
          ? clientResponseData['data']
          : clientResponseData;
      _client = Client.fromJson(clientData);

      // Parse stats data
      final statsResponseData = jsonDecode(statsResponse.body);
      final statsData = (statsResponseData is Map && statsResponseData.containsKey('data'))
          ? statsResponseData['data']
          : statsResponseData;
      
      if (statsData is Map) {
        _totalOrders = statsData['totalOrders'] ?? 0;
        _completedOrders = statsData['completedOrders'] ?? 0;
        _pendingOrders = statsData['pendingOrders'] ?? 0;
        _totalRevenue = (statsData['totalRevenue'] ?? 0).toDouble();
      }

      // Parse service orders
      final ordersResponseData = jsonDecode(ordersResponse.body);
      final ordersData = (ordersResponseData is Map && ordersResponseData.containsKey('data'))
          ? ordersResponseData['data']
          : ordersResponseData;
      
      if (ordersData is List) {
        _serviceOrders = ordersData.map((json) => ServiceOrder.fromJson(json)).toList();
        // Ordenar por data descendente (mais recente primeiro)
        _serviceOrders.sort((a, b) => b.date.compareTo(a.date));
      }

      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _errorMessage = '$e';
        });
      }
    }
  }

  // ========================================
  // ESTATÍSTICAS (now using backend stats)
  // ========================================

  int get totalOrders => _totalOrders;
  
  int get completedOrders => _completedOrders;
  
  int get pendingOrders => _pendingOrders;
  
  double getOrderValue(ServiceOrder order, String? userRole) {
    if (userRole == 'administrator' && order.adminValue > 0) {
      return order.adminValue;
    }
    return order.serviceValue ?? 0.0;
  }
  
  double getTotalRevenue(String? userRole) {
    return _totalRevenue;
  }

  // ========================================
  // WIDGETS
  // ========================================

  Widget _buildStatCard(String label, String value, Color color, IconData icon) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                color: AppColors.mutedForeground,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildServiceOrderCard(ServiceOrder order, String? userRole) {
    final orderValue = getOrderValue(order, userRole);
    final hasAdminValue = userRole == 'administrator' && order.adminValue > 0;
    
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header: Vehicle/Plate + Value
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Left: Vehicle info
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(Icons.directions_car, size: 16, color: AppColors.mutedForeground),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              order.vehicle,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (order.plate != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          '- ${order.plate}',
                          style: TextStyle(
                            color: AppColors.mutedForeground,
                            fontSize: 13,
                          ),
                        ),
                      ],
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Icon(Icons.calendar_today, size: 12, color: AppColors.mutedForeground),
                          const SizedBox(width: 4),
                          Text(
                            DateFormat('dd/MM/yyyy').format(order.date),
                            style: TextStyle(
                              color: AppColors.mutedForeground,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                // Right: Value
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.euro, size: 16, color: AppColors.success),
                        const SizedBox(width: 2),
                        Text(
                          orderValue.toStringAsFixed(2),
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 18,
                            color: AppColors.success,
                          ),
                        ),
                      ],
                    ),
                    // Base value for admin
                    if (hasAdminValue && order.serviceValue != null) ...[
                      const SizedBox(height: 4),
                      Builder(
                        builder: (context) {
                          final l10n = AppLocalizations.of(context)!;
                          return Text(
                            '${l10n.clientDetailsBaseValue}: €${order.serviceValue!.toStringAsFixed(2)}',
                            style: TextStyle(
                              color: AppColors.mutedForeground,
                              fontSize: 11,
                            ),
                          );
                        },
                      ),
                    ],
                  ],
                ),
              ],
            ),
            
            const SizedBox(height: 12),
            Divider(height: 1, color: AppColors.border),
            const SizedBox(height: 12),
            
            // Badges: Service Type + Status
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.withOpacity(
                      ServiceOrderUtils.getServiceTypeColor(order.serviceType),
                      0.15,
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    ServiceOrderUtils.getServiceTypeName(context, order.serviceType),
                    style: TextStyle(
                      color: ServiceOrderUtils.getServiceTypeColor(order.serviceType),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.withOpacity(
                      ServiceOrderUtils.getStatusColor(order.status),
                      0.15,
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    ServiceOrderUtils.getStatusName(context, order.status),
                    style: TextStyle(
                      color: ServiceOrderUtils.getStatusColor(order.status),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            
            const SizedBox(height: 12),
            
            // Technician
            if (order.technicianName != null) ...[
              Row(
                children: [
                  Icon(Icons.person, size: 12, color: AppColors.mutedForeground),
                  const SizedBox(width: 4),
                  Builder(
                    builder: (context) {
                      final l10n = AppLocalizations.of(context)!;
                      return Text(
                        '${l10n.clientDetailsTechnician}: ${order.technicianName}',
                        style: TextStyle(
                          color: AppColors.mutedForeground,
                          fontSize: 13,
                        ),
                      );
                    },
                  ),
                ],
              ),
            ],
            
            // Chassis
            if (order.chassis != null && order.chassis!.isNotEmpty) ...[
              const SizedBox(height: 6),
              Builder(
                builder: (context) {
                  final l10n = AppLocalizations.of(context)!;
                  return Text(
                    '${l10n.clientDetailsChassis}: ${order.chassis}',
                    style: TextStyle(
                      color: AppColors.mutedForeground,
                      fontSize: 13,
                    ),
                  );
                },
              ),
            ],
            
            // Admin Value (adicional info)
            if (hasAdminValue) ...[
              const SizedBox(height: 6),
              Builder(
                builder: (context) {
                  final l10n = AppLocalizations.of(context)!;
                  return Text(
                    '${l10n.clientDetailsAdminValue}: €${order.adminValue.toStringAsFixed(2)}',
                    style: TextStyle(
                      color: AppColors.mutedForeground,
                      fontSize: 13,
                    ),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.clientDetailsTitle),
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.primaryForeground,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.error_outline, size: 80, color: AppColors.mutedForeground),
                        const SizedBox(height: 16),
                        Text(
                          _errorMessage!,
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppColors.mutedForeground),
                        ),
                        const SizedBox(height: 24),
                        ElevatedButton.icon(
                          onPressed: _loadData,
                          icon: const Icon(Icons.refresh),
                          label: Text(l10n.clientDetailsTryAgain),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.primary,
                            foregroundColor: AppColors.primaryForeground,
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              : _client == null
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.search_off, size: 80, color: AppColors.mutedForeground),
                            const SizedBox(height: 16),
                            Text(
                              l10n.clientDetailsNotFound,
                              style: TextStyle(color: AppColors.mutedForeground, fontSize: 16),
                            ),
                          ],
                        ),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _loadData,
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(16),
                        physics: const AlwaysScrollableScrollPhysics(),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // ========================================
                            // CLIENT INFO CARD
                            // ========================================
                            Card(
                              elevation: 2,
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Icon(Icons.person, size: 20, color: AppColors.primary),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            _client!.name,
                                            style: const TextStyle(
                                              fontSize: 20,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 16),
                                    Row(
                                      children: [
                                        Icon(Icons.location_on, size: 16, color: AppColors.mutedForeground),
                                        const SizedBox(width: 8),
                                        Text(
                                          _client!.location,
                                          style: TextStyle(color: AppColors.mutedForeground),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Row(
                                      children: [
                                        Icon(Icons.calendar_today, size: 16, color: AppColors.mutedForeground),
                                        const SizedBox(width: 8),
                                        Text(
                                          '${l10n.clientDetailsClientSince} ${DateFormat('dd/MM/yyyy').format(_client!.createdAt)}',
                                          style: TextStyle(color: AppColors.mutedForeground),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 20),

                            // ========================================
                            // STATISTICS GRID (2x2)
                            // ========================================
                            GridView.count(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              crossAxisCount: 2,
                              mainAxisSpacing: 12,
                              crossAxisSpacing: 12,
                              childAspectRatio: 1.5,
                              children: [
                                _buildStatCard(
                                  l10n.clientDetailsTotalOrders,
                                  totalOrders.toString(),
                                  AppColors.primary,
                                  Icons.list_alt,
                                ),
                                _buildStatCard(
                                  l10n.clientDetailsTotalRevenue,
                                  '€${getTotalRevenue(userRole).toStringAsFixed(2)}',
                                  AppColors.success,
                                  Icons.euro,
                                ),
                                _buildStatCard(
                                  l10n.clientDetailsCompletedOrders,
                                  completedOrders.toString(),
                                  AppColors.statusCompleted,
                                  Icons.check_circle,
                                ),
                                _buildStatCard(
                                  l10n.clientDetailsPendingOrders,
                                  pendingOrders.toString(),
                                  AppColors.statusInProgress,
                                  Icons.pending,
                                ),
                              ],
                            ),
                            const SizedBox(height: 24),

                            // ========================================
                            // SERVICE HISTORY
                            // ========================================
                            Row(
                              children: [
                                Icon(Icons.history, size: 20, color: AppColors.primary),
                                const SizedBox(width: 8),
                                Text(
                                  l10n.clientDetailsServiceHistory,
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 16),

                            _serviceOrders.isEmpty
                                ? Card(
                                    child: Padding(
                                      padding: const EdgeInsets.all(48),
                                      child: Center(
                                        child: Column(
                                          children: [
                                            Icon(Icons.search_off, size: 60, color: AppColors.mutedForeground),
                                            const SizedBox(height: 16),
                                            Text(
                                              l10n.clientDetailsNoServices,
                                              style: TextStyle(color: AppColors.mutedForeground),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  )
                                : Column(
                                    children: _serviceOrders
                                        .map((order) => _buildServiceOrderCard(order, userRole))
                                        .toList(),
                                  ),
                          ],
                        ),
                      ),
                    ),
    );
  }
}
