import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/service_order.dart';
import '../models/client.dart';

class ServiceOrderDetailsScreen extends StatefulWidget {
  final int serviceOrderId;

  const ServiceOrderDetailsScreen({super.key, required this.serviceOrderId});

  @override
  State<ServiceOrderDetailsScreen> createState() => _ServiceOrderDetailsScreenState();
}

class _ServiceOrderDetailsScreenState extends State<ServiceOrderDetailsScreen> {
  bool _isLoading = true;
  ServiceOrder? _serviceOrder;
  String? _errorMessage;
  bool _hasChanges = false;

  @override
  void initState() {
    super.initState();
    _loadData();
  }
  
  @override
  void dispose() {
    // Return true if there were changes so the list can refresh
    if (_hasChanges) {
      // This is handled by WillPopScope instead
    }
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final response = await ApiService.get('/api/service-orders/${widget.serviceOrderId}');
      final responseData = jsonDecode(response.body);
      final data = responseData['data'] ?? responseData;
      
      setState(() {
        _serviceOrder = ServiceOrder.fromJson(data);
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'Erro ao carregar dados: $e';
      });
    }
  }

  Future<void> _deleteServiceOrder() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirmar Exclusão'),
        content: const Text('Tem certeza que deseja excluir esta ordem de serviço? Esta ação não pode ser desfeita.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Excluir'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    try {
      final response = await ApiService.delete('/api/service-orders/${widget.serviceOrderId}');
      
      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception('Falha ao excluir ordem de serviço');
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Ordem de serviço excluída com sucesso')),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao excluir: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _changeStatus(String newStatus) async {
    try {
      final response = await ApiService.put('/api/service-orders/${widget.serviceOrderId}', {
        'status': newStatus,
      });
      
      if (response.statusCode != 200) {
        throw Exception('Falha ao atualizar status');
      }
      
      if (mounted) {
        setState(() => _hasChanges = true);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Status atualizado com sucesso')),
        );
        _loadData();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao atualizar status: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showStatusDialog() {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final userRole = authProvider.user?.role;
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Alterar Status'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildStatusOption('in_progress', 'Em Progresso', userRole),
            _buildStatusOption('completed', 'Concluído', userRole),
            _buildStatusOption('pending_approval', 'Aguardando Aprovação', userRole),
            _buildStatusOption('approved', 'Aprovado', userRole),
            _buildStatusOption('invoiced', 'Faturado', userRole),
            _buildStatusOption('paid', 'Pago', userRole),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancelar'),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusOption(String status, String label, String? userRole) {
    final currentStatus = _serviceOrder?.status ?? '';
    final isCurrentStatus = status == currentStatus;
    
    // Simple role-based permissions
    bool canChange = true;
    if (userRole == 'manager') {
      canChange = false; // Managers are read-only
    } else if (userRole == 'technician') {
      // Technicians can only mark as completed
      canChange = status == 'completed';
    }
    
    return ListTile(
      title: Text(label),
      leading: Radio<String>(
        value: status,
        groupValue: currentStatus,
        onChanged: canChange ? (value) {
          if (value != null && value != currentStatus) {
            Navigator.pop(context);
            _changeStatus(value);
          }
        } : null,
      ),
      enabled: canChange,
      selected: isCurrentStatus,
    );
  }

  void _showEditDialog() async {
    final result = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (context) => ServiceOrderEditScreen(
          serviceOrder: _serviceOrder!,
        ),
      ),
    );
    
    if (result == true) {
      setState(() => _hasChanges = true);
      _loadData();
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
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

  String _getStatusName(String status) {
    switch (status) {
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

    return WillPopScope(
      onWillPop: () async {
        Navigator.pop(context, _hasChanges);
        return false;
      },
      child: Scaffold(
        appBar: AppBar(
        title: const Text('Detalhes da Ordem de Serviço'),
        actions: [
          if (_serviceOrder != null && userRole != 'manager')
            IconButton(
              icon: const Icon(Icons.edit),
              onPressed: _showEditDialog,
              tooltip: 'Editar',
            ),
          if (_serviceOrder != null && userRole == 'administrator')
            IconButton(
              icon: const Icon(Icons.delete, color: Colors.red),
              onPressed: _deleteServiceOrder,
              tooltip: 'Excluir',
            ),
        ],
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
              : _serviceOrder == null
                  ? const Center(child: Text('Ordem de serviço não encontrada'))
                  : RefreshIndicator(
                      onRefresh: _loadData,
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(16),
                        physics: const AlwaysScrollableScrollPhysics(),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Status Card
                            Card(
                              color: _getStatusColor(_serviceOrder!.status).withOpacity(0.1),
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          const Text(
                                            'Status Atual',
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.grey,
                                            ),
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            _getStatusName(_serviceOrder!.status),
                                            style: TextStyle(
                                              fontSize: 20,
                                              fontWeight: FontWeight.bold,
                                              color: _getStatusColor(_serviceOrder!.status),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (userRole != 'manager')
                                      ElevatedButton.icon(
                                        onPressed: _showStatusDialog,
                                        icon: const Icon(Icons.swap_horiz, size: 18),
                                        label: const Text('Alterar'),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: _getStatusColor(_serviceOrder!.status),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // Vehicle Info
                            Card(
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.directions_car, size: 20),
                                        const SizedBox(width: 8),
                                        const Text(
                                          'Informações do Veículo',
                                          style: TextStyle(
                                            fontSize: 18,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 16),
                                    _buildInfoRow('Veículo', _serviceOrder!.vehicle),
                                    if (_serviceOrder!.plate != null)
                                      _buildInfoRow('Placa', _serviceOrder!.plate!),
                                    if (_serviceOrder!.chassis != null)
                                      _buildInfoRow('Chassis', _serviceOrder!.chassis!),
                                    _buildInfoRow('Data', DateFormat('dd/MM/yyyy').format(_serviceOrder!.date)),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // Service Info
                            Card(
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.build, size: 20),
                                        const SizedBox(width: 8),
                                        const Text(
                                          'Informações do Serviço',
                                          style: TextStyle(
                                            fontSize: 18,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 16),
                                    _buildInfoRow('Tipo de Serviço', _serviceOrder!.serviceType),
                                    if (_serviceOrder!.serviceValue != null)
                                      _buildInfoRow('Valor Base', '€ ${_serviceOrder!.serviceValue!.toStringAsFixed(2)}'),
                                    if (userRole == 'administrator')
                                      _buildInfoRow('Valor Admin', '€ ${_serviceOrder!.adminValue.toStringAsFixed(2)}'),
                                    if (_serviceOrder!.awCount != null)
                                      _buildInfoRow('AW Count', _serviceOrder!.awCount!.toString()),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // Client & Technician
                            Card(
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.people, size: 20),
                                        const SizedBox(width: 8),
                                        const Text(
                                          'Pessoas',
                                          style: TextStyle(
                                            fontSize: 18,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 16),
                                    if (_serviceOrder!.clientName != null)
                                      _buildInfoRow('Cliente', _serviceOrder!.clientName!),
                                    if (_serviceOrder!.technicianName != null)
                                      _buildInfoRow('Técnico', _serviceOrder!.technicianName!),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),

                            // Notes
                            if (_serviceOrder!.notes != null && _serviceOrder!.notes!.isNotEmpty)
                              Card(
                                child: Padding(
                                  padding: const EdgeInsets.all(16),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          const Icon(Icons.notes, size: 20),
                                          const SizedBox(width: 8),
                                          const Text(
                                            'Observações',
                                            style: TextStyle(
                                              fontSize: 18,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 12),
                                      Text(
                                        _serviceOrder!.notes!,
                                        style: const TextStyle(fontSize: 14),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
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

// Edit Screen
class ServiceOrderEditScreen extends StatefulWidget {
  final ServiceOrder serviceOrder;

  const ServiceOrderEditScreen({
    super.key,
    required this.serviceOrder,
  });

  @override
  State<ServiceOrderEditScreen> createState() => _ServiceOrderEditScreenState();
}

class _ServiceOrderEditScreenState extends State<ServiceOrderEditScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _vehicleController;
  late TextEditingController _plateController;
  late TextEditingController _chassisController;
  late TextEditingController _serviceValueController;
  late TextEditingController _adminValueController;
  late TextEditingController _awCountController;
  late TextEditingController _notesController;
  
  String? _selectedServiceType;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _vehicleController = TextEditingController(text: widget.serviceOrder.vehicle);
    _plateController = TextEditingController(text: widget.serviceOrder.plate ?? '');
    _chassisController = TextEditingController(text: widget.serviceOrder.chassis ?? '');
    _serviceValueController = TextEditingController(
      text: widget.serviceOrder.serviceValue?.toString() ?? '',
    );
    _adminValueController = TextEditingController(
      text: widget.serviceOrder.adminValue.toString(),
    );
    _awCountController = TextEditingController(
      text: widget.serviceOrder.awCount?.toString() ?? '',
    );
    _notesController = TextEditingController(text: widget.serviceOrder.notes ?? '');
    _selectedServiceType = widget.serviceOrder.serviceType;
  }

  @override
  void dispose() {
    _vehicleController.dispose();
    _plateController.dispose();
    _chassisController.dispose();
    _serviceValueController.dispose();
    _adminValueController.dispose();
    _awCountController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _saveChanges() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      final updateData = {
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isEmpty ? null : _plateController.text.trim(),
        'chassis': _chassisController.text.trim().isEmpty ? null : _chassisController.text.trim(),
        'serviceType': _selectedServiceType,
        'serviceValue': _serviceValueController.text.trim().isEmpty 
            ? null 
            : double.tryParse(_serviceValueController.text.trim()),
        'adminValue': double.parse(_adminValueController.text.trim()),
        'awCount': _awCountController.text.trim().isEmpty
            ? null
            : double.tryParse(_awCountController.text.trim()),
        'notes': _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
      };

      final response = await ApiService.put('/api/service-orders/${widget.serviceOrder.id}', updateData);
      
      if (response.statusCode != 200) {
        throw Exception('Falha ao atualizar ordem de serviço');
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Ordem de serviço atualizada com sucesso')),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao salvar: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Editar Ordem de Serviço'),
        actions: [
          if (!_isSaving)
            IconButton(
              icon: const Icon(Icons.check),
              onPressed: _saveChanges,
              tooltip: 'Salvar',
            ),
        ],
      ),
      body: _isSaving
          ? const Center(child: CircularProgressIndicator())
          : Form(
              key: _formKey,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  TextFormField(
                    controller: _vehicleController,
                    decoration: const InputDecoration(
                      labelText: 'Veículo *',
                      border: OutlineInputBorder(),
                    ),
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return 'Campo obrigatório';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _plateController,
                    decoration: const InputDecoration(
                      labelText: 'Placa',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _chassisController,
                    decoration: const InputDecoration(
                      labelText: 'Chassis',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  DropdownButtonFormField<String>(
                    value: _selectedServiceType,
                    decoration: const InputDecoration(
                      labelText: 'Tipo de Serviço *',
                      border: OutlineInputBorder(),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'painting', child: Text('Pintura')),
                      DropdownMenuItem(value: 'dent_removal', child: Text('Remoção de Amassados')),
                      DropdownMenuItem(value: 'polishing', child: Text('Polimento')),
                      DropdownMenuItem(value: 'detailing', child: Text('Detalhamento')),
                      DropdownMenuItem(value: 'wheel_repair', child: Text('Reparação de Rodas')),
                      DropdownMenuItem(value: 'glass_repair', child: Text('Reparação de Vidros')),
                    ],
                    onChanged: (value) {
                      setState(() => _selectedServiceType = value);
                    },
                    validator: (value) {
                      if (value == null) return 'Campo obrigatório';
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _serviceValueController,
                    decoration: const InputDecoration(
                      labelText: 'Valor Base (€)',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _adminValueController,
                    decoration: const InputDecoration(
                      labelText: 'Valor Admin (€) *',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return 'Campo obrigatório';
                      }
                      if (double.tryParse(value.trim()) == null) {
                        return 'Valor inválido';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _awCountController,
                    decoration: const InputDecoration(
                      labelText: 'AW Count',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _notesController,
                    decoration: const InputDecoration(
                      labelText: 'Observações',
                      border: OutlineInputBorder(),
                    ),
                    maxLines: 4,
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: _saveChanges,
                    icon: const Icon(Icons.save),
                    label: const Text('Salvar Alterações'),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}
