import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:image_picker/image_picker.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/service_order.dart';
import '../models/user.dart';
import '../utils/service_order_utils.dart';
import '../utils/toast_utils.dart';
import '../widgets/image_gallery_viewer.dart';
import '../theme/app_spacing.dart';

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
  List<String> _imageUrls = [];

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
      final response = await ApiService.get('/api/service-orders/${widget.serviceOrderId}');
      final responseData = jsonDecode(response.body);
      final data = responseData['data'] ?? responseData;
      
      setState(() {
        _serviceOrder = ServiceOrder.fromJson(data);
        
        // Parse images with robust error handling - always reset to empty first
        _imageUrls = [];
        if (data['images'] != null) {
          try {
            var imageData = data['images'];
            
            // If it's a string, parse it as JSON
            if (imageData is String) {
              // Remove escape characters if present
              imageData = imageData.replaceAll('\\', '');
              imageData = jsonDecode(imageData);
            }
            
            // Ensure it's a List
            if (imageData is List) {
              _imageUrls = imageData.map((e) => e.toString()).toList();
            }
          } catch (e) {
            print('Error parsing images: $e');
            _imageUrls = [];
          }
        }
        
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = AppLocalizations.of(context)!.soDetailsErrorLoad(e.toString());
      });
    }
  }

  Future<void> _deleteServiceOrder() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppLocalizations.of(context)!.soDetailsDeleteTitle),
        content: Text(AppLocalizations.of(context)!.soDetailsDeleteMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(AppLocalizations.of(context)!.cancel),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: Text(AppLocalizations.of(context)!.delete),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;

    try {
      final response = await ApiService.delete('/api/service-orders/${widget.serviceOrderId}');
      
      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception('Delete failed: ${response.statusCode}');
      }
      
      if (mounted) {
        ToastUtils.showSuccess(AppLocalizations.of(context)!.soDetailsDeletedSuccess);
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(AppLocalizations.of(context)!.soDetailsErrorDelete(e.toString()));
      }
    }
  }

  Future<void> _changeStatus(String newStatus) async {
    try {
      final response = await ApiService.put('/api/service-orders/${widget.serviceOrderId}', {
        'status': newStatus,
      });
      
      if (response.statusCode != 200) {
        throw Exception('Status update failed: ${response.statusCode}');
      }
      
      if (mounted) {
        setState(() => _hasChanges = true);
        ToastUtils.showSuccess(AppLocalizations.of(context)!.soDetailsStatusUpdated);
        _loadData();
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(AppLocalizations.of(context)!.soDetailsErrorStatus(e.toString()));
      }
    }
  }

  void _showStatusDialog() {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final userRole = authProvider.user?.role;
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppLocalizations.of(context)!.soDetailsChangeDialog),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildStatusOption('in_progress', ServiceOrderUtils.getStatusName(context, 'in_progress'), userRole),
            _buildStatusOption('completed', ServiceOrderUtils.getStatusName(context, 'completed'), userRole),
            _buildStatusOption('pending_approval', ServiceOrderUtils.getStatusName(context, 'pending_approval'), userRole),
            _buildStatusOption('approved', ServiceOrderUtils.getStatusName(context, 'approved'), userRole),
            _buildStatusOption('invoiced', ServiceOrderUtils.getStatusName(context, 'invoiced'), userRole),
            _buildStatusOption('paid', ServiceOrderUtils.getStatusName(context, 'paid'), userRole),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(AppLocalizations.of(context)!.cancel),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusOption(String status, String label, String? userRole) {
    final currentStatus = _serviceOrder?.status ?? '';
    final isCurrentStatus = status == currentStatus;
    
    // Role-based permissions
    bool canChange = true;
    if (userRole == 'manager') {
      canChange = false; // Managers are read-only
    } else if (userRole == 'technician') {
      // Technicians workflow (matching web behavior):
      // - Can move any status (except completed) TO in_progress (start work)
      // - Can move in_progress TO completed (finish work)
      // - Cannot move completed TO anything (downgrade forbidden)
      if (status == 'in_progress') {
        canChange = currentStatus != 'completed';
      } else if (status == 'completed') {
        canChange = currentStatus == 'in_progress';
      } else {
        canChange = false; // Technicians can't set other statuses
      }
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
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final result = await showDialog<bool>(
      context: context,
      builder: (context) => ServiceOrderEditDialog(
        serviceOrder: _serviceOrder!,
        user: authProvider.user!,
      ),
    );
    
    if (result == true) {
      setState(() => _hasChanges = true);
      _loadData();
    }
  }

  void _openImageGallery(int initialIndex) {
    if (_imageUrls.isEmpty) return;

    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => ImageGalleryViewer(
          images: _imageUrls,
          initialIndex: initialIndex,
          canDelete: false, // For now, no delete from details screen
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;
    final isAdmin = userRole == 'administrator';

    return WillPopScope(
      onWillPop: () async {
        Navigator.pop(context, _hasChanges);
        return false;
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(AppLocalizations.of(context)!.soDetailsTitle(widget.serviceOrderId.toString().padLeft(3, '0'))),
          actions: [
            if (_serviceOrder != null && userRole != 'manager')
              IconButton(
                icon: const Icon(Icons.edit),
                onPressed: _showEditDialog,
                tooltip: AppLocalizations.of(context)!.soDetailsEditTooltip,
              ),
            if (_serviceOrder != null && isAdmin)
              IconButton(
                icon: const Icon(Icons.delete, color: Colors.red),
                onPressed: _deleteServiceOrder,
                tooltip: AppLocalizations.of(context)!.soDetailsDeleteTooltip,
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
                        AppSpacing.vGapMd,
                        Text(
                          _errorMessage!,
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey[600]),
                        ),
                        AppSpacing.vGapMd,
                        ElevatedButton.icon(
                          onPressed: _loadData,
                          icon: const Icon(Icons.refresh),
                          label: Text(AppLocalizations.of(context)!.soDetailsTryAgain),
                        ),
                      ],
                    ),
                  )
                : _serviceOrder == null
                    ? Center(child: Text(AppLocalizations.of(context)!.soDetailsNotFound))
                    : RefreshIndicator(
                        onRefresh: _loadData,
                        child: SingleChildScrollView(
                          padding: AppSpacing.paddingMd,
                          physics: const AlwaysScrollableScrollPhysics(),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Status Card
                              _buildStatusCard(userRole),
                              AppSpacing.vGapMd,

                              // Images Gallery
                              if (_imageUrls.isNotEmpty) ...[
                                _buildImagesSection(),
                                AppSpacing.vGapMd,
                              ],

                              // Vehicle Info
                              _buildVehicleInfoCard(),
                              AppSpacing.vGapMd,

                              // Service Info
                              _buildServiceInfoCard(isAdmin),
                              AppSpacing.vGapMd,

                              // Worked Parts (only for 'amassado' with parts)
                              if (_serviceOrder!.serviceType == 'amassado' && _hasWorkedParts())
                                _buildWorkedPartsCard(),
                              if (_serviceOrder!.serviceType == 'amassado' && _hasWorkedParts())
                                AppSpacing.vGapMd,

                              // Client & Technician
                              _buildPeopleCard(),
                              AppSpacing.vGapMd,

                              // Notes
                              if (_serviceOrder!.notes != null && _serviceOrder!.notes!.isNotEmpty)
                                _buildNotesCard(),
                            ],
                          ),
                        ),
                      ),
      ),
    );
  }

  Widget _buildStatusCard(String? userRole) {
    final statusColor = ServiceOrderUtils.getStatusColor(_serviceOrder!.status);
    final statusName = ServiceOrderUtils.getStatusName(context, _serviceOrder!.status);

    return Card(
      color: statusColor.withOpacity(0.1),
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    AppLocalizations.of(context)!.soDetailsCurrentStatus,
                    style: const TextStyle(fontSize: 12, color: Colors.grey),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    statusName,
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: statusColor,
                    ),
                  ),
                ],
              ),
            ),
            if (userRole != 'manager')
              ElevatedButton.icon(
                onPressed: _showStatusDialog,
                icon: const Icon(Icons.swap_horiz, size: 24),
                label: Text(AppLocalizations.of(context)!.soDetailsChangeButton),
                style: ElevatedButton.styleFrom(
                  backgroundColor: statusColor,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(48, 48),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildImagesSection() {
    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.photo_library, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionImages(_imageUrls.length),
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 100,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: _imageUrls.length,
                itemBuilder: (context, index) {
                  return GestureDetector(
                    onTap: () => _openImageGallery(index),
                    child: Container(
                      margin: const EdgeInsets.only(right: 8),
                      width: 100,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.grey[300]!),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          _imageUrls[index],
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) {
                            return const Center(
                              child: Icon(Icons.broken_image, color: Colors.grey),
                            );
                          },
                          loadingBuilder: (context, child, loadingProgress) {
                            if (loadingProgress == null) return child;
                            return const Center(
                              child: CircularProgressIndicator(strokeWidth: 2),
                            );
                          },
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVehicleInfoCard() {
    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.directions_car, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionVehicle,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            _buildInfoRow(AppLocalizations.of(context)!.soDetailsVehicle, _serviceOrder!.vehicle),
            if (_serviceOrder!.plate != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsPlate, _serviceOrder!.plate!),
            if (_serviceOrder!.chassis != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsChassis, _serviceOrder!.chassis!),
            _buildInfoRow(AppLocalizations.of(context)!.soDetailsDate, DateFormat('dd/MM/yyyy').format(_serviceOrder!.date)),
            _buildInfoRow(AppLocalizations.of(context)!.soDetailsCreatedAt, DateFormat('dd/MM/yyyy HH:mm').format(_serviceOrder!.createdAt)),
          ],
        ),
      ),
    );
  }

  Widget _buildServiceInfoCard(bool isAdmin) {
    final serviceTypeName = ServiceOrderUtils.getServiceTypeName(_serviceOrder!.serviceType);

    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.build, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionService,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            _buildInfoRow(AppLocalizations.of(context)!.soDetailsServiceType, serviceTypeName),
            if (_serviceOrder!.serviceValue != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsBaseValue, '€ ${_serviceOrder!.serviceValue!.toStringAsFixed(2)}'),
            if (isAdmin)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsAdminValue, '€ ${_serviceOrder!.adminValue.toStringAsFixed(2)}'),
            if (_serviceOrder!.awCount != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsAwCount, _serviceOrder!.awCount!.toString()),
          ],
        ),
      ),
    );
  }

  Widget _buildPeopleCard() {
    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.people, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionPeople,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            if (_serviceOrder!.clientName != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsClient, _serviceOrder!.clientName!),
            if (_serviceOrder!.technicianName != null)
              _buildInfoRow(AppLocalizations.of(context)!.soDetailsTechnician, _serviceOrder!.technicianName!),
          ],
        ),
      ),
    );
  }

  // Helper to check if worked parts exist and are not empty
  bool _hasWorkedParts() {
    if (_serviceOrder!.workedParts == null) return false;
    
    try {
      var partsData = _serviceOrder!.workedParts!;
      partsData = partsData.replaceAll('\\', '');
      final parsed = jsonDecode(partsData);
      if (parsed is List) {
        return parsed.isNotEmpty;
      }
    } catch (e) {
      return false;
    }
    return false;
  }

  Widget _buildWorkedPartsCard() {
    // Parse worked parts
    List<String> parts = [];
    try {
      if (_serviceOrder!.workedParts != null) {
        var partsData = _serviceOrder!.workedParts!;
        // Remove escape characters if present
        partsData = partsData.replaceAll('\\', '');
        final parsed = jsonDecode(partsData);
        if (parsed is List) {
          parts = parsed.map((e) => e.toString()).toList();
        }
      }
    } catch (e) {
      print('Error parsing worked parts: $e');
    }

    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.build_circle, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionParts,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: parts.map((part) {
                final label = ServiceOrderUtils.getVehiclePartLabel(context, part);
                return Chip(
                  label: Text(label, style: const TextStyle(fontSize: 12)),
                  backgroundColor: Colors.blue.shade50,
                  padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 0),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNotesCard() {
    return Card(
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.notes, size: 20),
                const SizedBox(width: 8),
                Text(
                  AppLocalizations.of(context)!.soDetailsSectionNotes,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            Text(
              _serviceOrder!.notes!,
              style: const TextStyle(fontSize: 14),
            ),
          ],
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
              style: const TextStyle(fontWeight: FontWeight.w500, color: Colors.grey),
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

// Edit Dialog (inline)
class ServiceOrderEditDialog extends StatefulWidget {
  final ServiceOrder serviceOrder;
  final User user;

  const ServiceOrderEditDialog({
    super.key,
    required this.serviceOrder,
    required this.user,
  });

  @override
  State<ServiceOrderEditDialog> createState() => _ServiceOrderEditDialogState();
}

class _ServiceOrderEditDialogState extends State<ServiceOrderEditDialog> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _vehicleController;
  late TextEditingController _plateController;
  late TextEditingController _chassisController;
  late TextEditingController _serviceValueController;
  late TextEditingController _adminValueController;
  late TextEditingController _awCountController;
  late TextEditingController _notesController;
  
  String? _selectedServiceType;
  String? _selectedStatus;
  int? _selectedTechnicianId;
  int? _selectedClientId;
  bool _isSaving = false;
  List<Map<String, dynamic>> _technicians = [];
  List<Map<String, dynamic>> _clients = [];
  
  // Images and worked parts
  List<String> _editImages = []; // Existing images
  List<File> _newImages = []; // New images to upload
  List<String> _selectedParts = []; // Worked parts
  
  // Vehicle parts options
  final List<Map<String, String>> _vehicleParts = [
    {'value': 'leftMudguard', 'label': 'Para-lama Esquerdo'},
    {'value': 'hood', 'label': 'Capô'},
    {'value': 'rightMudguard', 'label': 'Para-lama Direito'},
    {'value': 'leftColumn', 'label': 'Coluna Esquerda'},
    {'value': 'roof', 'label': 'Teto'},
    {'value': 'rightColumn', 'label': 'Coluna Direita'},
    {'value': 'leftFrontDoor', 'label': 'Porta Dianteira Esquerda'},
    {'value': 'rightFrontDoor', 'label': 'Porta Dianteira Direita'},
    {'value': 'leftRearDoor', 'label': 'Porta Traseira Esquerda'},
    {'value': 'upperTrunk', 'label': 'Tampa Superior Mala'},
    {'value': 'rightRearDoor', 'label': 'Porta Traseira Direita'},
    {'value': 'leftSide', 'label': 'Lateral Esquerda'},
    {'value': 'lowerTrunk', 'label': 'Tampa Inferior Mala'},
    {'value': 'rightSide', 'label': 'Lateral Direita'},
  ];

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
    _selectedStatus = widget.serviceOrder.status;
    _selectedTechnicianId = widget.serviceOrder.technicianId;
    _selectedClientId = widget.serviceOrder.clientId;
    
    // Load technicians and clients if admin
    if (widget.user.role == 'administrator') {
      _loadTechniciansAndClients();
    }
    
    // Load existing images
    if (widget.serviceOrder.images != null) {
      try {
        final dynamic imagesData = widget.serviceOrder.images;
        if (imagesData is String && imagesData.isNotEmpty) {
          String cleanImageString = imagesData;
          if (cleanImageString.startsWith('"') && cleanImageString.endsWith('"')) {
            cleanImageString = cleanImageString.substring(1, cleanImageString.length - 1);
          }
          final parsed = jsonDecode(cleanImageString.replaceAll('\\"', '"'));
          if (parsed is List) {
            _editImages = List<String>.from(parsed);
          }
        } else if (imagesData is List) {
          _editImages = List<String>.from(imagesData);
        }
      } catch (e) {
        _editImages = [];
      }
    }
    
    // Load existing worked parts
    if (widget.serviceOrder.workedParts != null) {
      try {
        final dynamic partsData = widget.serviceOrder.workedParts;
        if (partsData is String && partsData.isNotEmpty) {
          String cleanPartsString = partsData;
          if (cleanPartsString.startsWith('"') && cleanPartsString.endsWith('"')) {
            cleanPartsString = cleanPartsString.substring(1, cleanPartsString.length - 1);
          }
          final parsed = jsonDecode(cleanPartsString.replaceAll('\\"', '"'));
          if (parsed is List) {
            _selectedParts = List<String>.from(parsed);
          }
        } else if (partsData is List) {
          _selectedParts = List<String>.from(partsData);
        }
      } catch (e) {
        _selectedParts = [];
      }
    }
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

  Future<void> _pickImages() async {
    final ImagePicker picker = ImagePicker();
    final List<XFile> images = await picker.pickMultiImage();
    
    if (images.isNotEmpty) {
      // Check total count
      final totalImages = _editImages.length + _newImages.length + images.length;
      if (totalImages > 15) {
        ToastUtils.showError('Máximo de 15 imagens permitido');
        return;
      }
      
      setState(() {
        _newImages.addAll(images.map((xfile) => File(xfile.path)));
      });
    }
  }
  
  void _removeExistingImage(int index) {
    setState(() {
      _editImages.removeAt(index);
    });
  }
  
  void _removeNewImage(int index) {
    setState(() {
      _newImages.removeAt(index);
    });
  }
  
  Future<void> _loadTechniciansAndClients() async {
    try {
      // Load technicians
      final usersResponse = await ApiService.get('/api/users');
      final usersData = jsonDecode(usersResponse.body);
      final usersList = ApiService.extractList(usersData);
      
      // Load clients
      final clientsResponse = await ApiService.get('/api/clients');
      final clientsData = jsonDecode(clientsResponse.body);
      final clientsList = ApiService.extractList(clientsData);
      
      setState(() {
        _technicians = usersList
            .where((u) => u['role'] == 'technician' || u['role'] == 'administrator')
            .map((u) => u as Map<String, dynamic>)
            .toList();
        _clients = clientsList.map((c) => c as Map<String, dynamic>).toList();
      });
    } catch (e) {
      print('Error loading technicians and clients: $e');
    }
  }

  Future<void> _saveChanges() async {
    if (!_formKey.currentState!.validate()) return;
    
    // Validate plate or chassis required
    if (_plateController.text.trim().isEmpty && _chassisController.text.trim().isEmpty) {
      ToastUtils.showError('Preencha placa OU chassi');
      return;
    }
    
    // Validate workedParts for amassado
    if (_selectedServiceType == 'amassado' && _selectedParts.isEmpty) {
      ToastUtils.showError('Selecione pelo menos uma peça trabalhada');
      return;
    }

    setState(() => _isSaving = true);

    try {
      // Combine existing and new images
      final List<String> allImages = List<String>.from(_editImages);
      
      // Convert new images to base64
      for (final file in _newImages) {
        final bytes = await file.readAsBytes();
        final base64Image = 'data:image/jpeg;base64,${base64Encode(bytes)}';
        allImages.add(base64Image);
      }
      
      final updateData = {
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isEmpty ? null : _plateController.text.trim(),
        'chassis': _chassisController.text.trim().isEmpty ? null : _chassisController.text.trim(),
        'serviceType': _selectedServiceType,
        'status': _selectedStatus,
        'serviceValue': _serviceValueController.text.trim().isEmpty 
            ? null 
            : double.tryParse(_serviceValueController.text.trim()),
        'adminValue': double.parse(_adminValueController.text.trim()),
        'awCount': _awCountController.text.trim().isEmpty
            ? null
            : double.tryParse(_awCountController.text.trim()),
        'notes': _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
        'technicianId': _selectedTechnicianId,
        'clientId': _selectedClientId,
        'images': jsonEncode(allImages),
        'workedParts': _selectedParts.isEmpty ? null : jsonEncode(_selectedParts),
      };

      final response = await ApiService.put('/api/service-orders/${widget.serviceOrder.id}', updateData);
      
      if (response.statusCode != 200) {
        throw Exception('Update failed: ${response.statusCode}');
      }

      if (mounted) {
        ToastUtils.showSuccess(AppLocalizations.of(context)!.soDetailsUpdatedSuccess);
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ToastUtils.showError(AppLocalizations.of(context)!.soDetailsErrorUpdate(e.toString()));
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      child: Container(
        constraints: const BoxConstraints(maxWidth: 600, maxHeight: 700),
        child: Scaffold(
          appBar: AppBar(
            title: Text(AppLocalizations.of(context)!.soDetailsEditTitle),
            automaticallyImplyLeading: false,
            actions: [
              IconButton(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
          body: _isSaving
              ? const Center(child: CircularProgressIndicator())
              : Form(
                  key: _formKey,
                  child: ListView(
                    padding: AppSpacing.paddingMd,
                    children: [
                      // Client dropdown (admin only)
                      if (widget.user.role == 'administrator') ...[
                        DropdownButtonFormField<int>(
                          value: _selectedClientId,
                          decoration: const InputDecoration(
                            labelText: 'Cliente *',
                            border: OutlineInputBorder(),
                          ),
                          items: _clients.map((client) {
                            return DropdownMenuItem<int>(
                              value: client['id'],
                              child: Text('${client['name']} - ${client['location']}'),
                            );
                          }).toList(),
                          onChanged: (value) => setState(() => _selectedClientId = value),
                          validator: (value) => value == null ? 'Selecione um cliente' : null,
                        ),
                        AppSpacing.vGapMd,
                        
                        // Technician dropdown (admin only)
                        DropdownButtonFormField<int>(
                          value: _selectedTechnicianId,
                          decoration: const InputDecoration(
                            labelText: 'Técnico Responsável *',
                            border: OutlineInputBorder(),
                          ),
                          items: _technicians.map((tech) {
                            return DropdownMenuItem<int>(
                              value: tech['id'],
                              child: Text(tech['name']),
                            );
                          }).toList(),
                          onChanged: (value) => setState(() => _selectedTechnicianId = value),
                          validator: (value) => value == null ? 'Selecione um técnico' : null,
                        ),
                        AppSpacing.vGapMd,
                      ],
                      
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
                      AppSpacing.vGapMd,
                      TextFormField(
                        controller: _plateController,
                        decoration: const InputDecoration(
                          labelText: 'Placa',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      AppSpacing.vGapMd,
                      TextFormField(
                        controller: _chassisController,
                        decoration: const InputDecoration(
                          labelText: 'Chassis',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      AppSpacing.vGapMd,
                      DropdownButtonFormField<String>(
                        value: _selectedServiceType,
                        decoration: const InputDecoration(
                          labelText: 'Tipo de Serviço *',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          DropdownMenuItem(value: 'amassado', child: Text(ServiceOrderUtils.getServiceTypeName(context, 'amassado'))),
                          DropdownMenuItem(value: 'granizo', child: Text(ServiceOrderUtils.getServiceTypeName(context, 'granizo'))),
                          DropdownMenuItem(value: 'outros', child: Text(ServiceOrderUtils.getServiceTypeName(context, 'outros'))),
                        ],
                        onChanged: (value) {
                          setState(() => _selectedServiceType = value);
                        },
                        validator: (value) {
                          if (value == null) return 'Campo obrigatório';
                          return null;
                        },
                      ),
                      
                      // Worked Parts (only for amassado) - MOVED UP before values
                      if (_selectedServiceType == 'amassado') ...[
                        AppSpacing.vGapMd,
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Peças Trabalhadas *',
                              style: TextStyle(fontSize: 12, color: Colors.grey),
                            ),
                            AppSpacing.vGapSm,
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: _vehicleParts.map((part) {
                                final isSelected = _selectedParts.contains(part['value']);
                                return FilterChip(
                                  label: Text(part['label']!),
                                  selected: isSelected,
                                  onSelected: (selected) {
                                    setState(() {
                                      if (selected) {
                                        _selectedParts.add(part['value']!);
                                      } else {
                                        _selectedParts.remove(part['value']);
                                      }
                                    });
                                  },
                                );
                              }).toList(),
                            ),
                          ],
                        ),
                      ],
                      
                      // AW Count (only for granizo + administrator)
                      if (_selectedServiceType == 'granizo' && widget.user.role == 'administrator') ...[
                        AppSpacing.vGapMd,
                        TextFormField(
                          controller: _awCountController,
                          decoration: const InputDecoration(
                            labelText: 'AW (Granizo)',
                            border: OutlineInputBorder(),
                          ),
                          keyboardType: TextInputType.number,
                          onChanged: (value) {
                            final awValue = double.tryParse(value);
                            if (awValue != null && awValue > 0) {
                              final calculatedAdminValue = awValue * 3.5;
                              final afterTax = calculatedAdminValue * 0.73;
                              final technicianValue = afterTax * 0.4;
                              final roundedTechValue = (technicianValue * 10).ceil() / 10;
                              
                              setState(() {
                                _adminValueController.text = calculatedAdminValue.toStringAsFixed(2);
                                _serviceValueController.text = roundedTechValue.toStringAsFixed(2);
                              });
                            }
                          },
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'O preço será calculado automaticamente: Adm = AW × 3.5 | Técnico = (Adm - 27%) × 40%',
                          style: TextStyle(fontSize: 11, color: Colors.grey),
                        ),
                      ],
                      
                      AppSpacing.vGapMd,
                      TextFormField(
                        controller: _serviceValueController,
                        decoration: InputDecoration(
                          labelText: 'Valor Base (€)',
                          border: const OutlineInputBorder(),
                          helperText: widget.user.role == 'technician' 
                              ? 'Técnicos não podem editar o preço'
                              : null,
                        ),
                        keyboardType: TextInputType.number,
                        enabled: widget.user.role != 'technician',
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Campo obrigatório';
                          }
                          return null;
                        },
                      ),
                      
                      // Admin value (hidden for technicians)
                      if (widget.user.role != 'technician') ...[
                        AppSpacing.vGapMd,
                        TextFormField(
                          controller: _adminValueController,
                          decoration: const InputDecoration(
                            labelText: 'Valor Admin (€)',
                            border: OutlineInputBorder(),
                          ),
                          keyboardType: TextInputType.number,
                        ),
                      ],
                      
                      // Status dropdown
                      AppSpacing.vGapMd,
                      DropdownButtonFormField<String>(
                        value: _selectedStatus,
                        decoration: const InputDecoration(
                          labelText: 'Status *',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          DropdownMenuItem(value: 'pending', child: Text(ServiceOrderUtils.getStatusName(context, 'pending'))),
                          DropdownMenuItem(value: 'in_progress', child: Text(ServiceOrderUtils.getStatusName(context, 'in_progress'))),
                          DropdownMenuItem(value: 'completed', child: Text(ServiceOrderUtils.getStatusName(context, 'completed'))),
                        ],
                        onChanged: (value) {
                          setState(() => _selectedStatus = value);
                        },
                        validator: (value) {
                          if (value == null) return 'Campo obrigatório';
                          return null;
                        },
                      ),
                      
                      // Images section
                      AppSpacing.vGapMd,
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text(
                                'Imagens',
                                style: TextStyle(fontSize: 12, color: Colors.grey),
                              ),
                              Text(
                                '${_editImages.length + _newImages.length}/15',
                                style: const TextStyle(fontSize: 12, color: Colors.grey),
                              ),
                            ],
                          ),
                          AppSpacing.vGapSm,
                          
                          // Display existing and new images
                          if (_editImages.isNotEmpty || _newImages.isNotEmpty)
                            GridView.builder(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 2,
                                crossAxisSpacing: 8,
                                mainAxisSpacing: 8,
                              ),
                              itemCount: _editImages.length + _newImages.length,
                              itemBuilder: (context, index) {
                                final isExisting = index < _editImages.length;
                                
                                if (isExisting) {
                                  // Existing image
                                  return Stack(
                                    fit: StackFit.expand,
                                    children: [
                                      Image.memory(
                                        base64Decode(_editImages[index].split(',').last),
                                        fit: BoxFit.cover,
                                      ),
                                      Positioned(
                                        top: 4,
                                        right: 4,
                                        child: GestureDetector(
                                          onTap: () => _removeExistingImage(index),
                                          child: Container(
                                            padding: const EdgeInsets.all(4),
                                            decoration: const BoxDecoration(
                                              color: Colors.red,
                                              shape: BoxShape.circle,
                                            ),
                                            child: const Icon(Icons.close, size: 16, color: Colors.white),
                                          ),
                                        ),
                                      ),
                                    ],
                                  );
                                } else {
                                  // New image
                                  final newIndex = index - _editImages.length;
                                  return Stack(
                                    fit: StackFit.expand,
                                    children: [
                                      Image.file(
                                        _newImages[newIndex],
                                        fit: BoxFit.cover,
                                      ),
                                      Positioned(
                                        top: 4,
                                        right: 4,
                                        child: GestureDetector(
                                          onTap: () => _removeNewImage(newIndex),
                                          child: Container(
                                            padding: const EdgeInsets.all(4),
                                            decoration: const BoxDecoration(
                                              color: Colors.red,
                                              shape: BoxShape.circle,
                                            ),
                                            child: const Icon(Icons.close, size: 16, color: Colors.white),
                                          ),
                                        ),
                                      ),
                                    ],
                                  );
                                }
                              },
                            ),
                          
                          AppSpacing.vGapSm,
                          
                          // Add images button
                          if (_editImages.length + _newImages.length < 15)
                            OutlinedButton.icon(
                              onPressed: _pickImages,
                              icon: const Icon(Icons.add_photo_alternate),
                              label: Text(AppLocalizations.of(context)!.soDetailsAddImages),
                            ),
                        ],
                      ),
                      
                      AppSpacing.vGapMd,
                      TextFormField(
                        controller: _notesController,
                        decoration: const InputDecoration(
                          labelText: 'Observações',
                          border: OutlineInputBorder(),
                        ),
                        maxLines: 3,
                      ),
                      const SizedBox(height: 80),
                    ],
                  ),
                ),
          bottomNavigationBar: Container(
            padding: EdgeInsets.only(
              left: 16,
              right: 16,
              bottom: MediaQuery.of(context).padding.bottom + 16,
              top: 16,
            ),
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.1),
                  blurRadius: 8,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => Navigator.pop(context),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                    ),
                    child: Text(AppLocalizations.of(context)!.cancel),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 2,
                  child: ElevatedButton.icon(
                    onPressed: _isSaving ? null : _saveChanges,
                    icon: _isSaving 
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.save),
                    label: Text(AppLocalizations.of(context)!.soDetailsSaveChanges),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16),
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
}
