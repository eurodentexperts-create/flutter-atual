import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/schedule.dart';

class SchedulingScreen extends StatefulWidget {
  const SchedulingScreen({super.key});

  @override
  State<SchedulingScreen> createState() => _SchedulingScreenState();
}

class _SchedulingScreenState extends State<SchedulingScreen> {
  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;
  List<Schedule> _schedules = [];
  List<Map<String, dynamic>> _technicians = [];
  List<Map<String, dynamic>> _clients = [];
  bool _isLoading = true;
  
  CalendarFormat _calendarFormat = CalendarFormat.month;

  @override
  void initState() {
    super.initState();
    _selectedDay = _focusedDay;
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);

    try {
      // Load schedules
      final schedulesResponse = await ApiService.get('/api/schedules');
      final schedulesData = jsonDecode(schedulesResponse.body);
      final schedulesList = (schedulesData['data'] ?? schedulesData) as List;
      _schedules = schedulesList
          .map((json) => Schedule.fromJson(json))
          .where((s) => s.status != 'cancelled')
          .toList();
      
      // Load technicians
      final usersResponse = await ApiService.get('/api/users');
      final usersData = jsonDecode(usersResponse.body);
      final usersList = (usersData['data'] ?? usersData) as List;
      _technicians = usersList
          .where((u) => u['role'] == 'technician')
          .map((u) => {'id': u['id'], 'name': u['name']})
          .toList();
      
      // Load clients
      final clientsResponse = await ApiService.get('/api/clients');
      final clientsData = jsonDecode(clientsResponse.body);
      final clientsList = (clientsData['data'] ?? clientsData) as List;
      _clients = clientsList
          .map((c) => {'id': c['id'], 'name': c['name'], 'location': c['location']})
          .toList();
      
      setState(() => _isLoading = false);
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao carregar dados: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  List<Schedule> _getSchedulesForDay(DateTime day) {
    return _schedules.where((schedule) {
      return isSameDay(schedule.date, day) && schedule.status != 'cancelled';
    }).toList();
  }

  Color _getPeriodColor(String period) {
    switch (period) {
      case 'morning':
        return Colors.green;
      case 'afternoon':
        return Colors.orange;
      case 'full_day':
        return Colors.blue;
      default:
        return Colors.grey;
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'scheduled':
        return Colors.blue;
      case 'confirmed':
        return Colors.green;
      case 'completed':
        return Colors.grey;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  void _showScheduleForm() {
    showDialog(
      context: context,
      builder: (context) => _ScheduleFormDialog(
        selectedDate: _selectedDay ?? _focusedDay,
        technicians: _technicians,
        clients: _clients,
        onScheduleCreated: () {
          _loadData();
        },
      ),
    );
  }

  void _showScheduleDetails(Schedule schedule) {
    showDialog(
      context: context,
      builder: (context) => _ScheduleDetailsDialog(
        schedule: schedule,
        onStatusChanged: () {
          _loadData();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Column(
          children: [
            // Calendar
            Card(
              margin: const EdgeInsets.all(8),
              child: TableCalendar(
                firstDay: DateTime.utc(2020, 1, 1),
                lastDay: DateTime.utc(2030, 12, 31),
                focusedDay: _focusedDay,
                selectedDayPredicate: (day) => isSameDay(_selectedDay, day),
                calendarFormat: _calendarFormat,
                locale: 'pt_BR',
                headerStyle: const HeaderStyle(
                  formatButtonVisible: false,
                  titleCentered: true,
                ),
                calendarStyle: CalendarStyle(
                  todayDecoration: BoxDecoration(
                    color: Colors.blue.withOpacity(0.3),
                    shape: BoxShape.circle,
                  ),
                  selectedDecoration: const BoxDecoration(
                    color: Colors.blue,
                    shape: BoxShape.circle,
                  ),
                ),
                eventLoader: _getSchedulesForDay,
                calendarBuilders: CalendarBuilders(
                  markerBuilder: (context, date, schedules) {
                    if (schedules.isEmpty) return const SizedBox.shrink();
                    
                    final typedSchedules = schedules.cast<Schedule>();
                    return Row(
                      mainAxisSize: MainAxisSize.min,
                      children: typedSchedules.take(3).map((schedule) {
                        return Container(
                          width: 6,
                          height: 6,
                          margin: const EdgeInsets.symmetric(horizontal: 1),
                          decoration: BoxDecoration(
                            color: _getPeriodColor(schedule.period),
                            shape: BoxShape.circle,
                          ),
                        );
                      }).toList(),
                    );
                  },
                ),
                onDaySelected: (selectedDay, focusedDay) {
                  setState(() {
                    _selectedDay = selectedDay;
                    _focusedDay = focusedDay;
                  });
                },
                onFormatChanged: (format) {
                  setState(() {
                    _calendarFormat = format;
                  });
                },
                onPageChanged: (focusedDay) {
                  _focusedDay = focusedDay;
                },
              ),
            ),
            
            // Schedules for selected day
            Expanded(
              child: _isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : _buildSchedulesList(),
            ),
          ],
        ),
        
        // Floating Action Button
        Positioned(
          right: 16,
          bottom: 16,
          child: FloatingActionButton(
            onPressed: _showScheduleForm,
            child: const Icon(Icons.add),
          ),
        ),
      ],
    );
  }

  Widget _buildSchedulesList() {
    final daySchedules = _selectedDay != null
        ? _getSchedulesForDay(_selectedDay!)
        : [];

    if (daySchedules.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.calendar_today, size: 80, color: Colors.grey[400]),
            const SizedBox(height: 16),
            Text(
              'Nenhum agendamento',
              style: TextStyle(fontSize: 18, color: Colors.grey[600]),
            ),
            if (_selectedDay != null)
              Text(
                DateFormat('dd/MM/yyyy').format(_selectedDay!),
                style: TextStyle(fontSize: 14, color: Colors.grey[500]),
              ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(8),
        itemCount: daySchedules.length,
        itemBuilder: (context, index) {
          final schedule = daySchedules[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  color: _getPeriodColor(schedule.period).withOpacity(0.2),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(
                  Icons.schedule,
                  color: _getPeriodColor(schedule.period),
                ),
              ),
              title: Text(
                schedule.periodDisplayName,
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Técnico: ${schedule.technicianName ?? "N/A"}'),
                  Text('Cliente: ${schedule.clientName ?? "N/A"}'),
                  Text('Serviço: ${schedule.serviceTypeDisplayName}'),
                  if (schedule.vehicle.isNotEmpty)
                    Text('Veículo: ${schedule.vehicle}'),
                ],
              ),
              trailing: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: _getStatusColor(schedule.status).withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  schedule.statusDisplayName,
                  style: TextStyle(
                    color: _getStatusColor(schedule.status),
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              onTap: () => _showScheduleDetails(schedule),
            ),
          );
        },
      ),
    );
  }
}

// Schedule Form Dialog
class _ScheduleFormDialog extends StatefulWidget {
  final DateTime selectedDate;
  final List<Map<String, dynamic>> technicians;
  final List<Map<String, dynamic>> clients;
  final VoidCallback onScheduleCreated;

  const _ScheduleFormDialog({
    required this.selectedDate,
    required this.technicians,
    required this.clients,
    required this.onScheduleCreated,
  });

  @override
  State<_ScheduleFormDialog> createState() => _ScheduleFormDialogState();
}

class _ScheduleFormDialogState extends State<_ScheduleFormDialog> {
  final _formKey = GlobalKey<FormState>();
  late DateTime _selectedDate;
  int? _technicianId;
  int? _clientId;
  String _period = 'morning';
  String _serviceType = 'amassado';
  final _vehicleController = TextEditingController();
  final _plateController = TextEditingController();
  final _locationController = TextEditingController();
  final _notesController = TextEditingController();
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _selectedDate = widget.selectedDate;
    
    // Auto-select technician if user is technician
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    if (authProvider.user?.role == 'technician') {
      _technicianId = authProvider.user!.id;
    }
  }

  @override
  void dispose() {
    _vehicleController.dispose();
    _plateController.dispose();
    _locationController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _saveSchedule() async {
    if (!_formKey.currentState!.validate()) return;

    if (_technicianId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selecione um técnico'), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_clientId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selecione um cliente'), backgroundColor: Colors.orange),
      );
      return;
    }

    setState(() => _isSaving = true);

    try {
      final authProvider = Provider.of<AuthProvider>(context, listen: false);

      final scheduleData = {
        'date': _selectedDate.toIso8601String(),
        'technicianId': _technicianId,
        'clientId': _clientId,
        'period': _period,
        'serviceType': _serviceType,
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isEmpty ? null : _plateController.text.trim(),
        'location': _locationController.text.trim().isEmpty ? null : _locationController.text.trim(),
        'notes': _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
        'status': 'scheduled',
        'createdBy': authProvider.user!.id,
      };

      final response = await ApiService.post('/api/schedules', scheduleData);
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception('Falha ao criar agendamento');
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Agendamento criado com sucesso')),
        );
        Navigator.pop(context);
        widget.onScheduleCreated();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao criar agendamento: $e'), backgroundColor: Colors.red),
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
    final authProvider = Provider.of<AuthProvider>(context);
    final isTechnician = authProvider.user?.role == 'technician';

    return Dialog(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 500, maxHeight: 700),
        child: Scaffold(
          appBar: AppBar(
            title: const Text('Novo Agendamento'),
            leading: IconButton(
              icon: const Icon(Icons.close),
              onPressed: () => Navigator.pop(context),
            ),
          ),
          body: _isSaving
              ? const Center(child: CircularProgressIndicator())
              : Form(
                  key: _formKey,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Date
                      ListTile(
                        leading: const Icon(Icons.calendar_today),
                        title: const Text('Data'),
                        subtitle: Text(DateFormat('dd/MM/yyyy').format(_selectedDate)),
                        onTap: () async {
                          final date = await showDatePicker(
                            context: context,
                            initialDate: _selectedDate,
                            firstDate: DateTime.now(),
                            lastDate: DateTime.now().add(const Duration(days: 365)),
                          );
                          if (date != null) {
                            setState(() => _selectedDate = date);
                          }
                        },
                      ),
                      const Divider(),

                      // Period
                      DropdownButtonFormField<String>(
                        value: _period,
                        decoration: const InputDecoration(
                          labelText: 'Período *',
                          border: OutlineInputBorder(),
                        ),
                        items: const [
                          DropdownMenuItem(value: 'morning', child: Text('Manhã')),
                          DropdownMenuItem(value: 'afternoon', child: Text('Tarde')),
                          DropdownMenuItem(value: 'full_day', child: Text('Dia Inteiro')),
                        ],
                        onChanged: (value) {
                          if (value != null) setState(() => _period = value);
                        },
                      ),
                      const SizedBox(height: 16),

                      // Technician
                      if (isTechnician)
                        TextFormField(
                          initialValue: authProvider.user!.name,
                          decoration: const InputDecoration(
                            labelText: 'Técnico *',
                            border: OutlineInputBorder(),
                          ),
                          enabled: false,
                        )
                      else
                        DropdownButtonFormField<int>(
                          value: _technicianId,
                          decoration: const InputDecoration(
                            labelText: 'Técnico *',
                            border: OutlineInputBorder(),
                          ),
                          items: widget.technicians.map((tech) {
                            return DropdownMenuItem<int>(
                              value: tech['id'],
                              child: Text(tech['name']),
                            );
                          }).toList(),
                          onChanged: (value) {
                            setState(() => _technicianId = value);
                          },
                        ),
                      const SizedBox(height: 16),

                      // Client
                      DropdownButtonFormField<int>(
                        value: _clientId,
                        decoration: const InputDecoration(
                          labelText: 'Cliente *',
                          border: OutlineInputBorder(),
                        ),
                        items: widget.clients.map((client) {
                          return DropdownMenuItem<int>(
                            value: client['id'],
                            child: Text('${client['name']} - ${client['location']}'),
                          );
                        }).toList(),
                        onChanged: (value) {
                          setState(() => _clientId = value);
                        },
                      ),
                      const SizedBox(height: 16),

                      // Service Type
                      DropdownButtonFormField<String>(
                        value: _serviceType,
                        decoration: const InputDecoration(
                          labelText: 'Tipo de Serviço *',
                          border: OutlineInputBorder(),
                        ),
                        items: const [
                          DropdownMenuItem(value: 'amassado', child: Text('Amassado')),
                          DropdownMenuItem(value: 'granizo', child: Text('Granizo')),
                          DropdownMenuItem(value: 'outros', child: Text('Outros')),
                        ],
                        onChanged: (value) {
                          if (value != null) setState(() => _serviceType = value);
                        },
                      ),
                      const SizedBox(height: 16),

                      // Vehicle
                      TextFormField(
                        controller: _vehicleController,
                        decoration: const InputDecoration(
                          labelText: 'Veículo',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Plate
                      TextFormField(
                        controller: _plateController,
                        decoration: const InputDecoration(
                          labelText: 'Placa',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Location
                      TextFormField(
                        controller: _locationController,
                        decoration: const InputDecoration(
                          labelText: 'Local do Atendimento',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Notes
                      TextFormField(
                        controller: _notesController,
                        decoration: const InputDecoration(
                          labelText: 'Observações',
                          border: OutlineInputBorder(),
                        ),
                        maxLines: 3,
                      ),
                      const SizedBox(height: 24),

                      ElevatedButton.icon(
                        onPressed: _saveSchedule,
                        icon: const Icon(Icons.check),
                        label: const Text('Criar Agendamento'),
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.all(16),
                        ),
                      ),
                    ],
                  ),
                ),
        ),
      ),
    );
  }
}

// Schedule Details Dialog
class _ScheduleDetailsDialog extends StatelessWidget {
  final Schedule schedule;
  final VoidCallback onStatusChanged;

  const _ScheduleDetailsDialog({
    required this.schedule,
    required this.onStatusChanged,
  });

  Future<void> _updateStatus(BuildContext context, String newStatus) async {
    try {
      final response = await ApiService.put('/api/schedules/${schedule.id}', {'status': newStatus});
      
      if (response.statusCode != 200) {
        throw Exception('Falha ao atualizar status');
      }
      
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Status atualizado com sucesso')),
        );
        Navigator.pop(context);
        onStatusChanged();
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'scheduled':
        return Colors.blue;
      case 'confirmed':
        return Colors.green;
      case 'completed':
        return Colors.grey;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;
    final canManage = userRole == 'administrator' || userRole == 'technician';

    return Dialog(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 500),
        child: Scaffold(
          appBar: AppBar(
            title: const Text('Detalhes do Agendamento'),
            leading: IconButton(
              icon: const Icon(Icons.close),
              onPressed: () => Navigator.pop(context),
            ),
          ),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Status
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: _getStatusColor(schedule.status).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _getStatusColor(schedule.status)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Status Atual', style: TextStyle(fontSize: 12, color: Colors.grey)),
                          const SizedBox(height: 4),
                          Text(
                            schedule.statusDisplayName,
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: _getStatusColor(schedule.status),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              _buildInfoRow(Icons.calendar_today, 'Data', DateFormat('dd/MM/yyyy').format(schedule.date)),
              _buildInfoRow(Icons.schedule, 'Período', schedule.periodDisplayName),
              _buildInfoRow(Icons.person, 'Técnico', schedule.technicianName ?? 'N/A'),
              _buildInfoRow(Icons.business, 'Cliente', schedule.clientName ?? 'N/A'),
              if (schedule.clientLocation != null)
                _buildInfoRow(Icons.location_on, 'Localização do Cliente', schedule.clientLocation!),
              _buildInfoRow(Icons.build, 'Tipo de Serviço', schedule.serviceTypeDisplayName),
              if (schedule.vehicle.isNotEmpty)
                _buildInfoRow(Icons.directions_car, 'Veículo', schedule.vehicle),
              if (schedule.plate != null)
                _buildInfoRow(Icons.confirmation_number, 'Placa', schedule.plate!),
              if (schedule.location != null)
                _buildInfoRow(Icons.place, 'Local do Atendimento', schedule.location!),
              if (schedule.notes != null && schedule.notes!.isNotEmpty)
                _buildInfoRow(Icons.note, 'Observações', schedule.notes!),

              if (canManage && schedule.status != 'completed' && schedule.status != 'cancelled') ...[
                const SizedBox(height: 24),
                const Text('Ações', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                if (schedule.status == 'scheduled')
                  ElevatedButton.icon(
                    onPressed: () => _updateStatus(context, 'confirmed'),
                    icon: const Icon(Icons.check_circle),
                    label: const Text('Confirmar'),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
                  ),
                const SizedBox(height: 8),
                if (schedule.status == 'confirmed')
                  ElevatedButton.icon(
                    onPressed: () => _updateStatus(context, 'completed'),
                    icon: const Icon(Icons.done_all),
                    label: const Text('Marcar como Concluído'),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.blue),
                  ),
                const SizedBox(height: 8),
                ElevatedButton.icon(
                  onPressed: () => _updateStatus(context, 'cancelled'),
                  icon: const Icon(Icons.cancel),
                  label: const Text('Cancelar Agendamento'),
                  style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 20, color: Colors.grey[600]),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(fontSize: 12, color: Colors.grey),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
