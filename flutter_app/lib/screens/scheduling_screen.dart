import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/schedule.dart';
import '../utils/app_localizations.dart';
import '../utils/json_helper.dart';
import '../widgets/skeleton_loading.dart';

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
  Set<int> _updatingSchedules = {};
  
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
      // Load schedules - using ApiService pattern
      final schedulesResponse = await ApiService.get('/api/schedules');
      final schedulesData = ApiService.handleResponse(schedulesResponse);
      final schedulesList = ApiService.extractList(schedulesData);
      _schedules = schedulesList
          .map((json) => Schedule.fromJson(json))
          .where((s) => s.status != 'cancelled')
          .toList();
      
      // Load technicians - using ApiService pattern with type-safe parsing
      final usersResponse = await ApiService.get('/api/users');
      final usersData = ApiService.handleResponse(usersResponse);
      final usersList = ApiService.extractList(usersData);
      _technicians = usersList
          .where((u) => u['role'] == 'technician')
          .map((u) => {
                'id': JsonHelper.parseInt(u['id']),
                'name': JsonHelper.parseString(u['name'])
              })
          .toList();
      
      // Load clients - using ApiService pattern with type-safe parsing
      final clientsResponse = await ApiService.get('/api/clients');
      final clientsData = ApiService.handleResponse(clientsResponse);
      final clientsList = ApiService.extractList(clientsData);
      _clients = clientsList
          .map((c) => {
                'id': JsonHelper.parseInt(c['id']),
                'name': JsonHelper.parseString(c['name']),
                'location': JsonHelper.parseString(c['location'])
              })
          .toList();
      
      setState(() => _isLoading = false);
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        final loc = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${loc.translate('scheduling_load_error')}: $e'), backgroundColor: Colors.red),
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

  Future<void> _updateScheduleStatus(int scheduleId, String newStatus) async {
    setState(() => _updatingSchedules.add(scheduleId));

    try {
      final loc = AppLocalizations.of(context)!;
      final response = await ApiService.put('/api/schedules/$scheduleId', {'status': newStatus});
      
      if (response.statusCode != 200) {
        throw Exception(loc.translate('scheduling_update_error'));
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(loc.translate('scheduling_status_updated_success'))),
        );
        await _loadData();
      }
    } catch (e) {
      if (mounted) {
        final loc = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${loc.translate('scheduling_update_error')}: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _updatingSchedules.remove(scheduleId));
      }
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
                locale: Localizations.localeOf(context).toString(),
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
                    
                    final loc = AppLocalizations.of(context)!;
                    final typedSchedules = schedules.cast<Schedule>();
                    final visibleSchedules = typedSchedules.take(3).toList();
                    final remainingCount = typedSchedules.length - visibleSchedules.length;
                    
                    return Positioned(
                      bottom: 2,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          ...visibleSchedules.map((schedule) {
                            final techName = schedule.technicianName ?? loc.translate('not_available');
                            final truncatedName = techName.length > 8 
                                ? techName.substring(0, 8)
                                : techName;
                            
                            return Container(
                              margin: const EdgeInsets.symmetric(horizontal: 1),
                              padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 1),
                              decoration: BoxDecoration(
                                color: _getPeriodColor(schedule.period),
                                borderRadius: BorderRadius.circular(3),
                              ),
                              child: Text(
                                truncatedName,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 7,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            );
                          }).toList(),
                          if (remainingCount > 0)
                            Container(
                              margin: const EdgeInsets.symmetric(horizontal: 1),
                              padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 1),
                              decoration: BoxDecoration(
                                color: Colors.grey[600],
                                borderRadius: BorderRadius.circular(3),
                              ),
                              child: Text(
                                '+$remainingCount',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 7,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                        ],
                      ),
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
                  ? SkeletonLoading.list(itemCount: 5)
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
      final loc = AppLocalizations.of(context)!;
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.calendar_today, size: 80, color: Colors.grey[400]),
            const SizedBox(height: 16),
            Text(
              loc.translate('scheduling_no_schedules'),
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
          final isUpdating = _updatingSchedules.contains(schedule.id);
          final loc = AppLocalizations.of(context)!;
          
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
              subtitle: Builder(
                builder: (context) {
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${loc.translate('form_technician')}: ${schedule.technicianName ?? loc.translate('not_available')}'),
                      Text('${loc.translate('form_client')}: ${schedule.clientName ?? loc.translate('not_available')}'),
                      Text('${loc.translate('form_service_type')}: ${schedule.serviceTypeDisplayName}'),
                      if (schedule.vehicle.isNotEmpty)
                        Text('${loc.translate('form_vehicle')}: ${schedule.vehicle}'),
                      if (schedule.status == 'scheduled' && !isUpdating)
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Row(
                            children: [
                              ElevatedButton.icon(
                                onPressed: () => _updateScheduleStatus(schedule.id, 'confirmed'),
                                icon: const Icon(Icons.check, size: 24),
                                label: Text(loc.translate('scheduling_confirm_schedule')),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.green,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  minimumSize: const Size(48, 48),
                                ),
                              ),
                              const SizedBox(width: 8),
                              ElevatedButton.icon(
                                onPressed: () => _updateScheduleStatus(schedule.id, 'cancelled'),
                                icon: const Icon(Icons.close, size: 24),
                                label: Text(loc.translate('scheduling_cancel_schedule')),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.red,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  minimumSize: const Size(48, 48),
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  );
                },
              ),
              trailing: isUpdating
                  ? const SizedBox(
                      width: 24,
                      height: 24,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Container(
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
    print('[SCHEDULING] 🔵 Step 1: Starting _saveSchedule');
    
    if (!_formKey.currentState!.validate()) {
      print('[SCHEDULING] ❌ Step 2: Form validation failed');
      return;
    }
    print('[SCHEDULING] ✅ Step 2: Form validation passed');

    final loc = AppLocalizations.of(context)!;

    if (_technicianId == null) {
      print('[SCHEDULING] ❌ Step 3: No technician selected');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(loc.translate('scheduling_select_technician')), backgroundColor: Colors.orange),
      );
      return;
    }
    print('[SCHEDULING] ✅ Step 3: Technician selected: $_technicianId');

    if (_clientId == null) {
      print('[SCHEDULING] ❌ Step 4: No client selected');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(loc.translate('scheduling_select_client')), backgroundColor: Colors.orange),
      );
      return;
    }
    print('[SCHEDULING] ✅ Step 4: Client selected: $_clientId');

    setState(() => _isSaving = true);
    print('[SCHEDULING] 🔵 Step 5: isSaving set to true');

    try {
      final authProvider = Provider.of<AuthProvider>(context, listen: false);
      print('[SCHEDULING] 🔵 Step 6: AuthProvider obtained, user: ${authProvider.user?.id}');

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
      print('[SCHEDULING] 🔵 Step 7: Schedule data prepared: $scheduleData');

      print('[SCHEDULING] 🔵 Step 8: Calling ApiService.post("/api/schedules")...');
      final response = await ApiService.post('/api/schedules', scheduleData);
      print('[SCHEDULING] 🔵 Step 9: Response received - Status: ${response.statusCode}, Body: ${response.body}');
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        print('[SCHEDULING] ❌ Step 10: Response status not OK: ${response.statusCode}');
        print('[SCHEDULING] ❌ Response body: ${response.body}');
        throw Exception('Status ${response.statusCode}: ${response.body}');
      }
      print('[SCHEDULING] ✅ Step 10: Response status OK');

      if (mounted) {
        print('[SCHEDULING] ✅ Step 11: Widget still mounted, showing success message');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(loc.translate('scheduling_created_success'))),
        );
        Navigator.pop(context);
        widget.onScheduleCreated();
      }
    } catch (e, stackTrace) {
      print('[SCHEDULING] ❌ ERROR in _saveSchedule: $e');
      print('[SCHEDULING] ❌ StackTrace: $stackTrace');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${loc.translate('scheduling_create_error')}: $e'), backgroundColor: Colors.red),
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
    final loc = AppLocalizations.of(context)!;

    return Dialog(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 500, maxHeight: 700),
        child: Scaffold(
          appBar: AppBar(
            title: Text(loc.translate('scheduling_new_schedule')),
            leading: IconButton(
              icon: const Icon(Icons.close, size: 24),
              onPressed: () => Navigator.pop(context),
              padding: const EdgeInsets.all(12),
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
                        title: Text(loc.translate('form_date')),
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
                        decoration: InputDecoration(
                          labelText: '${loc.translate('form_period')} *',
                          border: const OutlineInputBorder(),
                        ),
                        items: [
                          DropdownMenuItem(value: 'morning', child: Text(loc.translate('period_morning'))),
                          DropdownMenuItem(value: 'afternoon', child: Text(loc.translate('period_afternoon'))),
                          DropdownMenuItem(value: 'full_day', child: Text(loc.translate('period_full_day'))),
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
                          decoration: InputDecoration(
                            labelText: '${loc.translate('form_technician')} *',
                            border: const OutlineInputBorder(),
                          ),
                          enabled: false,
                        )
                      else
                        DropdownButtonFormField<int>(
                          value: _technicianId,
                          decoration: InputDecoration(
                            labelText: '${loc.translate('form_technician')} *',
                            border: const OutlineInputBorder(),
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
                        decoration: InputDecoration(
                          labelText: '${loc.translate('form_client')} *',
                          border: const OutlineInputBorder(),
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
                        decoration: InputDecoration(
                          labelText: '${loc.translate('form_service_type')} *',
                          border: const OutlineInputBorder(),
                        ),
                        items: [
                          DropdownMenuItem(value: 'amassado', child: Text(loc.translate('service_type_amassado'))),
                          DropdownMenuItem(value: 'granizo', child: Text(loc.translate('service_type_granizo'))),
                          DropdownMenuItem(value: 'outros', child: Text(loc.translate('service_type_outros'))),
                        ],
                        onChanged: (value) {
                          if (value != null) setState(() => _serviceType = value);
                        },
                      ),
                      const SizedBox(height: 16),

                      // Vehicle
                      TextFormField(
                        controller: _vehicleController,
                        decoration: InputDecoration(
                          labelText: loc.translate('form_vehicle'),
                          hintText: loc.translate('form_vehicle_placeholder'),
                          border: const OutlineInputBorder(),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Por favor, informe o veículo';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),

                      // Plate
                      TextFormField(
                        controller: _plateController,
                        decoration: InputDecoration(
                          labelText: loc.translate('form_plate'),
                          hintText: loc.translate('form_plate_placeholder'),
                          border: const OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Location
                      TextFormField(
                        controller: _locationController,
                        decoration: InputDecoration(
                          labelText: loc.translate('form_location'),
                          hintText: loc.translate('form_location_placeholder'),
                          border: const OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Notes
                      TextFormField(
                        controller: _notesController,
                        decoration: InputDecoration(
                          labelText: loc.translate('form_notes'),
                          hintText: loc.translate('form_notes_placeholder'),
                          border: const OutlineInputBorder(),
                        ),
                        maxLines: 3,
                      ),
                      const SizedBox(height: 24),

                      ElevatedButton.icon(
                        onPressed: _saveSchedule,
                        icon: const Icon(Icons.check),
                        label: Text(loc.translate('scheduling_create_schedule')),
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
      final loc = AppLocalizations.of(context)!;
      final response = await ApiService.put('/api/schedules/${schedule.id}', {'status': newStatus});
      
      if (response.statusCode != 200) {
        throw Exception(loc.translate('scheduling_update_error'));
      }
      
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(loc.translate('scheduling_status_updated_success'))),
        );
        Navigator.pop(context);
        onStatusChanged();
      }
    } catch (e) {
      if (context.mounted) {
        final loc = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${loc.translate('scheduling_update_error')}: $e'), backgroundColor: Colors.red),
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
    final loc = AppLocalizations.of(context)!;
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;
    final canManage = userRole == 'administrator' || userRole == 'technician';

    return Dialog(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 500),
        child: Scaffold(
          appBar: AppBar(
            title: Text(loc.translate('schedule_details')),
            leading: IconButton(
              icon: const Icon(Icons.close, size: 24),
              onPressed: () => Navigator.pop(context),
              padding: const EdgeInsets.all(12),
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
                          Text(loc.translate('current_status'), style: const TextStyle(fontSize: 12, color: Colors.grey)),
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

              _buildInfoRow(Icons.calendar_today, loc.translate('form_date'), DateFormat('dd/MM/yyyy').format(schedule.date)),
              _buildInfoRow(Icons.schedule, loc.translate('form_period'), schedule.periodDisplayName),
              _buildInfoRow(Icons.person, loc.translate('form_technician'), schedule.technicianName ?? loc.translate('not_available')),
              _buildInfoRow(Icons.business, loc.translate('form_client'), schedule.clientName ?? loc.translate('not_available')),
              if (schedule.clientLocation != null)
                _buildInfoRow(Icons.location_on, loc.translate('location_client'), schedule.clientLocation!),
              _buildInfoRow(Icons.build, loc.translate('form_service_type'), schedule.serviceTypeDisplayName),
              if (schedule.vehicle.isNotEmpty)
                _buildInfoRow(Icons.directions_car, loc.translate('form_vehicle'), schedule.vehicle),
              if (schedule.plate != null)
                _buildInfoRow(Icons.confirmation_number, loc.translate('form_plate'), schedule.plate!),
              if (schedule.location != null)
                _buildInfoRow(Icons.place, loc.translate('service_location'), schedule.location!),
              if (schedule.notes != null && schedule.notes!.isNotEmpty)
                _buildInfoRow(Icons.note, loc.translate('form_notes'), schedule.notes!),

              if (canManage && schedule.status != 'completed' && schedule.status != 'cancelled') ...[
                const SizedBox(height: 24),
                Text(loc.translate('actions'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                if (schedule.status == 'scheduled')
                  ElevatedButton.icon(
                    onPressed: () => _updateStatus(context, 'confirmed'),
                    icon: const Icon(Icons.check_circle),
                    label: Text(loc.translate('action_confirm')),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
                  ),
                const SizedBox(height: 8),
                if (schedule.status == 'confirmed')
                  ElevatedButton.icon(
                    onPressed: () => _updateStatus(context, 'completed'),
                    icon: const Icon(Icons.done_all),
                    label: Text(loc.translate('action_mark_completed')),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.blue),
                  ),
                const SizedBox(height: 8),
                ElevatedButton.icon(
                  onPressed: () => _updateStatus(context, 'cancelled'),
                  icon: const Icon(Icons.cancel),
                  label: Text(loc.translate('action_cancel_schedule')),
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
