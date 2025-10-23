import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/service_order_provider.dart';
import '../providers/client_provider.dart';
import '../providers/auth_provider.dart';
import 'service_order_details_screen.dart';
import 'add_service_order_screen.dart';

class ServiceOrdersScreen extends StatefulWidget {
  const ServiceOrdersScreen({super.key});

  @override
  State<ServiceOrdersScreen> createState() => _ServiceOrdersScreenState();
}

class _ServiceOrdersScreenState extends State<ServiceOrdersScreen> {
  String _statusFilter = 'all';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ServiceOrderProvider>().fetchServiceOrders();
      context.read<ClientProvider>().fetchClients();
    });
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'in_progress':
        return Colors.orange;
      case 'completed':
        return Colors.blue;
      case 'pending_approval':
        return Colors.purple;
      case 'approved':
        return Colors.green;
      case 'invoiced':
        return Colors.teal;
      case 'paid':
        return Colors.lightGreen;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildFilterChip('Todos', 'all'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Em Progresso', 'in_progress'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Concluído', 'completed'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Aprovado', 'approved'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Faturado', 'invoiced'),
                ],
              ),
            ),
          ),
          Expanded(
            child: Consumer<ServiceOrderProvider>(
              builder: (context, provider, child) {
                if (provider.isLoading) {
                  return const Center(child: CircularProgressIndicator());
                }

                var orders = provider.serviceOrders;
                if (_statusFilter != 'all') {
                  orders = orders.where((o) => o.status == _statusFilter).toList();
                }

                if (orders.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.build_outlined,
                          size: 80,
                          color: Colors.grey[400],
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Nenhuma ordem de serviço',
                          style: TextStyle(
                            fontSize: 18,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () => provider.fetchServiceOrders(),
                  child: ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: orders.length,
                    itemBuilder: (context, index) {
                      final order = orders[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ExpansionTile(
                          leading: Container(
                            width: 12,
                            height: 12,
                            decoration: BoxDecoration(
                              color: _getStatusColor(order.status),
                              shape: BoxShape.circle,
                            ),
                          ),
                          title: Text(
                            order.vehicle,
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(order.clientName ?? 'Cliente não encontrado'),
                              Text(
                                DateFormat('dd/MM/yyyy').format(order.date),
                                style: const TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                          trailing: Chip(
                            label: Text(
                              order.statusDisplayName,
                              style: const TextStyle(fontSize: 11),
                            ),
                            backgroundColor: _getStatusColor(order.status).withOpacity(0.2),
                          ),
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  _buildInfoRow('Placa', order.plate ?? 'N/A'),
                                  _buildInfoRow('Chassis', order.chassis ?? 'N/A'),
                                  _buildInfoRow('Tipo de Serviço', order.serviceType),
                                  _buildInfoRow('Técnico', order.technicianName ?? 'N/A'),
                                  _buildInfoRow(
                                    'Valor Admin',
                                    '€ ${order.adminValue.toStringAsFixed(2)}',
                                  ),
                                  if (order.notes != null && order.notes!.isNotEmpty)
                                    _buildInfoRow('Notas', order.notes!),
                                  const SizedBox(height: 12),
                                  SizedBox(
                                    width: double.infinity,
                                    child: ElevatedButton.icon(
                                      onPressed: () {
                                        Navigator.push(
                                          context,
                                          MaterialPageRoute(
                                            builder: (context) => ServiceOrderDetailsScreen(
                                              serviceOrderId: order.id,
                                            ),
                                          ),
                                        ).then((result) {
                                          if (result == true) {
                                            provider.fetchServiceOrders();
                                          }
                                        });
                                      },
                                      icon: const Icon(Icons.visibility),
                                      label: const Text('Ver Detalhes'),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
        ),
        Positioned(
          right: 16,
          bottom: 16,
          child: Consumer<AuthProvider>(
            builder: (context, authProvider, _) {
              // Only show FAB for admin and technician
              if (authProvider.user?.role == 'manager') {
                return const SizedBox.shrink();
              }
              
              return FloatingActionButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => const AddServiceOrderScreen(),
                    ),
                  ).then((result) {
                    if (result == true) {
                      context.read<ServiceOrderProvider>().fetchServiceOrders();
                    }
                  });
                },
                child: const Icon(Icons.add),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String label, String value) {
    return FilterChip(
      label: Text(label),
      selected: _statusFilter == value,
      onSelected: (selected) {
        setState(() {
          _statusFilter = value;
        });
      },
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              '$label:',
              style: const TextStyle(
                fontWeight: FontWeight.w500,
                color: Colors.grey,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}
