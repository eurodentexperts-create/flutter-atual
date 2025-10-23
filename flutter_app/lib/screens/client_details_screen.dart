import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/client.dart';
import '../models/service_order.dart';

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
      // Fetch client data
      final clientResponse = await ApiService.get('/api/clients/${widget.clientId}');
      final clientResponseData = jsonDecode(clientResponse.body);
      final clientData = clientResponseData['data'] ?? clientResponseData;
      _client = Client.fromJson(clientData);

      // Fetch service orders for this client
      final ordersResponse = await ApiService.get('/api/service-orders/client/${widget.clientId}');
      final ordersResponseData = jsonDecode(ordersResponse.body);
      final ordersData = ordersResponseData['data'] ?? ordersResponseData;
      
      if (ordersData is List) {
        _serviceOrders = ordersData.map((json) => ServiceOrder.fromJson(json)).toList();
        _serviceOrders.sort((a, b) => b.date.compareTo(a.date));
      }

      setState(() {
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'Erro ao carregar dados: $e';
      });
    }
  }

  int get totalOrders => _serviceOrders.length;
  
  int get completedOrders => _serviceOrders.where((o) => o.status == 'completed').length;
  
  // Pending orders = orders that are NOT in final states (completed, invoiced, paid)
  int get pendingOrders => _serviceOrders
      .where((o) => !['completed', 'invoiced', 'paid'].contains(o.status))
      .length;
  
  double getTotalRevenue(String? userRole) {
    return _serviceOrders
        .where((o) => o.status == 'completed')
        .fold(0.0, (sum, order) {
          if (userRole == 'administrator') {
            return sum + order.adminValue;
          }
          return sum + (order.serviceValue ?? 0.0);
        });
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange;
      case 'in_progress':
        return Colors.blue;
      case 'completed':
        return Colors.green;
      case 'pending_approval':
        return Colors.purple;
      case 'approved':
        return Colors.teal;
      case 'invoiced':
        return Colors.indigo;
      case 'paid':
        return Colors.lightGreen;
      default:
        return Colors.grey;
    }
  }

  Color _getServiceTypeColor(String serviceType) {
    switch (serviceType) {
      case 'painting':
        return Colors.blue;
      case 'dent_removal':
        return Colors.orange;
      case 'polishing':
        return Colors.purple;
      case 'detailing':
        return Colors.green;
      case 'wheel_repair':
        return Colors.brown;
      case 'glass_repair':
        return Colors.cyan;
      default:
        return Colors.grey;
    }
  }

  String _getServiceTypeName(String serviceType) {
    switch (serviceType) {
      case 'painting':
        return 'Pintura';
      case 'dent_removal':
        return 'Remoção de Amassados';
      case 'polishing':
        return 'Polimento';
      case 'detailing':
        return 'Detalhamento';
      case 'wheel_repair':
        return 'Reparação de Rodas';
      case 'glass_repair':
        return 'Reparação de Vidros';
      default:
        return serviceType;
    }
  }

  String _getStatusName(String status) {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'in_progress':
        return 'Em Progresso';
      case 'completed':
        return 'Concluído';
      case 'pending_approval':
        return 'Aguardando Aprovação';
      case 'approved':
        return 'Aprovado';
      case 'invoiced':
        return 'Faturado';
      case 'paid':
        return 'Pago';
      default:
        return status;
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Detalhes do Cliente'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _errorMessage != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.error_outline, size: 80, color: Colors.grey[400]),
                      const SizedBox(height: 16),
                      Text(
                        _errorMessage!,
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.grey[600]),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        onPressed: _loadData,
                        icon: const Icon(Icons.refresh),
                        label: const Text('Tentar Novamente'),
                      ),
                    ],
                  ),
                )
              : _client == null
                  ? const Center(child: Text('Cliente não encontrado'))
                  : RefreshIndicator(
                      onRefresh: _loadData,
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(16),
                        physics: const AlwaysScrollableScrollPhysics(),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Client Info Card
                            Card(
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.person, size: 20),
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
                                        const Icon(Icons.location_on, size: 16, color: Colors.grey),
                                        const SizedBox(width: 8),
                                        Text(
                                          _client!.location,
                                          style: const TextStyle(color: Colors.grey),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Row(
                                      children: [
                                        const Icon(Icons.calendar_today, size: 16, color: Colors.grey),
                                        const SizedBox(width: 8),
                                        Text(
                                          'Cliente desde ${DateFormat('dd/MM/yyyy').format(_client!.createdAt)}',
                                          style: const TextStyle(color: Colors.grey),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // Statistics Grid
                            GridView.count(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              crossAxisCount: 2,
                              mainAxisSpacing: 12,
                              crossAxisSpacing: 12,
                              childAspectRatio: 1.8,
                              children: [
                                _buildStatCard(
                                  'Total de Ordens',
                                  totalOrders.toString(),
                                  Colors.blue,
                                  Icons.list_alt,
                                ),
                                _buildStatCard(
                                  'Receita Total',
                                  '€ ${getTotalRevenue(userRole).toStringAsFixed(2)}',
                                  Colors.green,
                                  Icons.euro,
                                ),
                                _buildStatCard(
                                  'Concluídas',
                                  completedOrders.toString(),
                                  Colors.green,
                                  Icons.check_circle,
                                ),
                                _buildStatCard(
                                  'Pendentes',
                                  pendingOrders.toString(),
                                  Colors.orange,
                                  Icons.pending,
                                ),
                              ],
                            ),
                            const SizedBox(height: 24),

                            // Service History
                            Row(
                              children: [
                                const Icon(Icons.history, size: 20),
                                const SizedBox(width: 8),
                                const Text(
                                  'Histórico de Serviços',
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),

                            _serviceOrders.isEmpty
                                ? Card(
                                    child: Padding(
                                      padding: const EdgeInsets.all(32),
                                      child: Center(
                                        child: Column(
                                          children: [
                                            Icon(Icons.search_off, size: 60, color: Colors.grey[400]),
                                            const SizedBox(height: 16),
                                            Text(
                                              'Nenhum serviço encontrado',
                                              style: TextStyle(color: Colors.grey[600]),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  )
                                : Column(
                                    children: _serviceOrders.map((order) {
                                      final orderValue = userRole == 'administrator'
                                          ? order.adminValue
                                          : (order.serviceValue ?? 0.0);

                                      return Card(
                                        margin: const EdgeInsets.only(bottom: 12),
                                        child: Padding(
                                          padding: const EdgeInsets.all(16),
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              // Header
                                              Row(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Expanded(
                                                    child: Column(
                                                      crossAxisAlignment: CrossAxisAlignment.start,
                                                      children: [
                                                        Row(
                                                          children: [
                                                            const Icon(Icons.directions_car, size: 16, color: Colors.grey),
                                                            const SizedBox(width: 4),
                                                            Expanded(
                                                              child: Text(
                                                                order.vehicle,
                                                                style: const TextStyle(
                                                                  fontWeight: FontWeight.bold,
                                                                  fontSize: 16,
                                                                ),
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                        if (order.plate != null)
                                                          Text(
                                                            order.plate!,
                                                            style: const TextStyle(
                                                              color: Colors.grey,
                                                              fontSize: 12,
                                                            ),
                                                          ),
                                                        const SizedBox(height: 4),
                                                        Row(
                                                          children: [
                                                            const Icon(Icons.calendar_today, size: 12, color: Colors.grey),
                                                            const SizedBox(width: 4),
                                                            Text(
                                                              DateFormat('dd/MM/yyyy').format(order.date),
                                                              style: const TextStyle(
                                                                color: Colors.grey,
                                                                fontSize: 12,
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                      ],
                                                    ),
                                                  ),
                                                  Column(
                                                    crossAxisAlignment: CrossAxisAlignment.end,
                                                    children: [
                                                      Row(
                                                        children: [
                                                          const Icon(Icons.euro, size: 16, color: Colors.green),
                                                          const SizedBox(width: 4),
                                                          Text(
                                                            orderValue.toStringAsFixed(2),
                                                            style: const TextStyle(
                                                              fontWeight: FontWeight.bold,
                                                              fontSize: 18,
                                                            ),
                                                          ),
                                                        ],
                                                      ),
                                                      if (userRole == 'administrator' && order.serviceValue != null)
                                                        Text(
                                                          'Base: € ${order.serviceValue!.toStringAsFixed(2)}',
                                                          style: const TextStyle(
                                                            color: Colors.grey,
                                                            fontSize: 10,
                                                          ),
                                                        ),
                                                    ],
                                                  ),
                                                ],
                                              ),
                                              const Divider(height: 24),

                                              // Badges
                                              Wrap(
                                                spacing: 8,
                                                runSpacing: 8,
                                                children: [
                                                  Chip(
                                                    label: Text(
                                                      _getServiceTypeName(order.serviceType),
                                                      style: const TextStyle(fontSize: 11, color: Colors.white),
                                                    ),
                                                    backgroundColor: _getServiceTypeColor(order.serviceType),
                                                    padding: EdgeInsets.zero,
                                                  ),
                                                  Chip(
                                                    label: Text(
                                                      _getStatusName(order.status),
                                                      style: const TextStyle(fontSize: 11, color: Colors.white),
                                                    ),
                                                    backgroundColor: _getStatusColor(order.status),
                                                    padding: EdgeInsets.zero,
                                                  ),
                                                ],
                                              ),
                                              const SizedBox(height: 12),

                                              // Technician
                                              if (order.technicianName != null)
                                                Row(
                                                  children: [
                                                    const Icon(Icons.person, size: 12, color: Colors.grey),
                                                    const SizedBox(width: 4),
                                                    Text(
                                                      'Técnico: ${order.technicianName}',
                                                      style: const TextStyle(
                                                        fontSize: 12,
                                                        color: Colors.grey,
                                                      ),
                                                    ),
                                                  ],
                                                ),

                                              // Chassis
                                              if (order.chassis != null)
                                                Padding(
                                                  padding: const EdgeInsets.only(top: 4),
                                                  child: Text(
                                                    'Chassis: ${order.chassis}',
                                                    style: const TextStyle(
                                                      fontSize: 12,
                                                      color: Colors.grey,
                                                    ),
                                                  ),
                                                ),
                                            ],
                                          ),
                                        ),
                                      );
                                    }).toList(),
                                  ),
                          ],
                        ),
                      ),
                    ),
    );
  }

  Widget _buildStatCard(String label, String value, Color color, IconData icon) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 24),
            const SizedBox(height: 8),
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 11,
                color: Colors.grey,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
