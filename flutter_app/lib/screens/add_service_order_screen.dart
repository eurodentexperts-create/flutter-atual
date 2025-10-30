import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:image_picker/image_picker.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme/app_spacing.dart';

class AddServiceOrderScreen extends StatefulWidget {
  const AddServiceOrderScreen({super.key});

  @override
  State<AddServiceOrderScreen> createState() => _AddServiceOrderScreenState();
}

class _AddServiceOrderScreenState extends State<AddServiceOrderScreen> {
  final _formKey = GlobalKey<FormState>();
  final _vehicleController = TextEditingController();
  final _plateController = TextEditingController();
  final _chassisController = TextEditingController();
  final _awCountController = TextEditingController();
  final _serviceValueController = TextEditingController();
  final _adminValueController = TextEditingController();
  final _notesController = TextEditingController();
  
  int? _selectedClientId;
  int? _selectedTechnicianId;
  String _serviceType = '';
  DateTime _selectedDate = DateTime.now();
  List<String> _selectedParts = [];
  List<File> _selectedImages = [];
  bool _isSaving = false;
  
  List<Map<String, dynamic>> _clients = [];
  List<Map<String, dynamic>> _technicians = [];
  bool _isLoadingData = true;

  // Get vehicle parts with translations
  List<Map<String, String>> _getVehicleParts(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return [
      {'value': 'leftMudguard', 'label': l10n.soPartLeftMudguard},
      {'value': 'hood', 'label': l10n.soPartHood},
      {'value': 'rightMudguard', 'label': l10n.soPartRightMudguard},
      {'value': 'leftColumn', 'label': l10n.soPartLeftColumn},
      {'value': 'roof', 'label': l10n.soPartRoof},
      {'value': 'rightColumn', 'label': l10n.soPartRightColumn},
      {'value': 'leftFrontDoor', 'label': l10n.soPartLeftFrontDoor},
      {'value': 'rightFrontDoor', 'label': l10n.soPartRightFrontDoor},
      {'value': 'leftRearDoor', 'label': l10n.soPartLeftRearDoor},
      {'value': 'upperTrunk', 'label': l10n.soPartUpperTrunk},
      {'value': 'rightRearDoor', 'label': l10n.soPartRightRearDoor},
      {'value': 'leftSide', 'label': l10n.soPartLeftSide},
      {'value': 'lowerTrunk', 'label': l10n.soPartLowerTrunk},
      {'value': 'rightSide', 'label': l10n.soPartRightSide},
    ];
  }

  @override
  void initState() {
    super.initState();
    _loadData();
    
    // Listen to AW count changes for automatic calculation
    _awCountController.addListener(_calculatePrices);
  }

  @override
  void dispose() {
    _vehicleController.dispose();
    _plateController.dispose();
    _chassisController.dispose();
    _awCountController.dispose();
    _serviceValueController.dispose();
    _adminValueController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() => _isLoadingData = true);
    
    try {
      final authProvider = Provider.of<AuthProvider>(context, listen: false);
      
      // Load clients
      final clientsResponse = await ApiService.get('/api/clients');
      final clientsData = jsonDecode(clientsResponse.body);
      final clientsList = ApiService.extractList(clientsData);
      
      // Load technicians (only if admin)
      List<Map<String, dynamic>> techniciansList = [];
      if (authProvider.user?.role == 'administrator') {
        final usersResponse = await ApiService.get('/api/users');
        final usersData = jsonDecode(usersResponse.body);
        final usersList = ApiService.extractList(usersData);
        
        techniciansList = usersList
            .where((u) => u['role'] == 'technician' || u['role'] == 'administrator')
            .map((u) => u as Map<String, dynamic>)
            .toList();
      }
      
      setState(() {
        _clients = clientsList.map((c) => c as Map<String, dynamic>).toList();
        _technicians = techniciansList;
        // Set default technician to current user
        _selectedTechnicianId = authProvider.user?.id;
        _isLoadingData = false;
      });
    } catch (e) {
      setState(() => _isLoadingData = false);
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.soAddErrorLoadData(e.toString())), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _calculatePrices() {
    if (_serviceType == 'granizo' && _awCountController.text.isNotEmpty) {
      try {
        final awValue = double.parse(_awCountController.text);
        if (awValue > 0) {
          // Calculate admin value: AW × 3.5
          final calculatedAdminValue = awValue * 3.5;
          
          // Calculate technician value: (adminValue - 27%) × 40%
          final afterTax = calculatedAdminValue * 0.73; // Remove 27%
          final technicianValue = afterTax * 0.4; // 40% for technician
          
          // Round up to next decimal (0.1): e.g., 87.64 -> 87.70
          final roundedTechValue = (technicianValue * 10).ceil() / 10;
          
          _adminValueController.text = calculatedAdminValue.toStringAsFixed(2);
          _serviceValueController.text = roundedTechValue.toStringAsFixed(2);
        }
      } catch (e) {
        // Invalid number, ignore
      }
    }
  }

  Future<void> _pickImages() async {
    final l10n = AppLocalizations.of(context)!;
    if (_selectedImages.length >= 15) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorImagesMax)),
      );
      return;
    }

    try {
      final ImagePicker picker = ImagePicker();
      final List<XFile> images = await picker.pickMultiImage();
      
      if (images.isNotEmpty) {
        final int remainingSlots = 15 - _selectedImages.length;
        final List<File> newImages = images
            .take(remainingSlots)
            .map((xFile) => File(xFile.path))
            .toList();
        
        setState(() {
          _selectedImages.addAll(newImages);
        });
      }
    } catch (e) {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context)!;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorSelectImages(e.toString())), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _takePicture() async {
    final l10n = AppLocalizations.of(context)!;
    if (_selectedImages.length >= 15) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorImagesMax)),
      );
      return;
    }

    try {
      final ImagePicker picker = ImagePicker();
      final XFile? photo = await picker.pickImage(source: ImageSource.camera);
      
      if (photo != null) {
        setState(() {
          _selectedImages.add(File(photo.path));
        });
      }
    } catch (e) {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context)!;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorCapturePhoto(e.toString())), backgroundColor: Colors.red),
      );
    }
  }

  void _removeImage(int index) {
    setState(() {
      _selectedImages.removeAt(index);
    });
  }

  void _showPartsSelector() {
    final l10n = AppLocalizations.of(context)!;
    showDialog(
      context: context,
      builder: (dialogContext) {
        List<String> tempSelectedParts = List.from(_selectedParts);
        final vehicleParts = _getVehicleParts(context);
        
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: Text(l10n.soPartsDialogTitle),
              content: SizedBox(
                width: double.maxFinite,
                child: ListView(
                  shrinkWrap: true,
                  children: vehicleParts.map((part) {
                    final isSelected = tempSelectedParts.contains(part['value']);
                    return CheckboxListTile(
                      title: Text(part['label']!),
                      value: isSelected,
                      onChanged: (bool? value) {
                        setDialogState(() {
                          if (value == true) {
                            tempSelectedParts.add(part['value']!);
                          } else {
                            tempSelectedParts.remove(part['value']);
                          }
                        });
                      },
                    );
                  }).toList(),
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text(l10n.cancel),
                ),
                ElevatedButton(
                  onPressed: () {
                    setState(() {
                      _selectedParts = tempSelectedParts;
                    });
                    Navigator.pop(context);
                  },
                  child: Text(l10n.soPartsConfirm),
                ),
              ],
            );
          },
        );
      },
    );
  }

  Future<void> _saveServiceOrder() async {
    if (!_formKey.currentState!.validate()) return;

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final l10n = AppLocalizations.of(context)!;

    // Validations
    if (_selectedClientId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorSelectClient), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_vehicleController.text.trim().isEmpty || _serviceType.isEmpty || _serviceValueController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorRequiredFields), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_plateController.text.trim().isEmpty && _chassisController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorPlateOrChassis), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_serviceType == 'amassado' && _selectedParts.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorSelectParts), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_selectedImages.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorAddImage), backgroundColor: Colors.orange),
      );
      return;
    }
    
    // Validate service value
    final parsedServiceValue = double.tryParse(_serviceValueController.text.trim());
    if (parsedServiceValue == null || parsedServiceValue < 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.soAddErrorInvalidValue), backgroundColor: Colors.orange),
      );
      return;
    }
    
    // Validate admin value if provided
    if (_adminValueController.text.trim().isNotEmpty) {
      final parsedAdminValue = double.tryParse(_adminValueController.text.trim());
      if (parsedAdminValue == null || parsedAdminValue < 0) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.soAddErrorInvalidAdminValue), backgroundColor: Colors.orange),
        );
        return;
      }
    }

    setState(() => _isSaving = true);

    try {
      // Convert images to base64
      List<String> imageUrls = [];
      for (File imageFile in _selectedImages) {
        final bytes = await imageFile.readAsBytes();
        final base64Image = 'data:image/jpeg;base64,${base64Encode(bytes)}';
        imageUrls.add(base64Image);
      }

      // Use already validated values
      final adminValue = _adminValueController.text.trim().isNotEmpty 
          ? double.parse(_adminValueController.text.trim())
          : null;
      final awCount = _awCountController.text.trim().isNotEmpty 
          ? double.parse(_awCountController.text.trim())
          : null;

      final data = {
        'clientId': _selectedClientId,
        'technicianId': _selectedTechnicianId ?? authProvider.user!.id,
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isNotEmpty ? _plateController.text.trim() : null,
        'chassis': _chassisController.text.trim().isNotEmpty ? _chassisController.text.trim() : null,
        'serviceType': _serviceType,
        'date': _selectedDate.toIso8601String(),
        'serviceValue': parsedServiceValue,
        if (adminValue != null) 'adminValue': adminValue,
        if (awCount != null) 'awCount': awCount,
        'images': jsonEncode(imageUrls),
        if (_selectedParts.isNotEmpty) 'workedParts': jsonEncode(_selectedParts),
        if (_notesController.text.trim().isNotEmpty) 'notes': _notesController.text.trim(),
      };

      final response = await ApiService.post('/api/service-orders', data);
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception(l10n.soAddErrorCreateFailed);
      }

      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.soAddSuccessCreated), backgroundColor: Colors.green),
        );
        Navigator.pop(context, true); // Return true to refresh list
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.soAddErrorCreateOs(e.toString())), backgroundColor: Colors.red),
        );
      }
    } finally{
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final isAdmin = authProvider.user?.role == 'administrator';
    final l10n = AppLocalizations.of(context)!;

    if (_isLoadingData) {
      return Scaffold(
        appBar: AppBar(title: Text(l10n.soAddTitle)),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.soAddTitle),
        actions: [
          if (_isSaving)
            const Center(
              child: Padding(
                padding: AppSpacing.paddingMd,
                child: SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                ),
              ),
            ),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: AppSpacing.paddingMd,
          children: [
            // Cliente
            DropdownButtonFormField<int>(
              decoration: InputDecoration(
                labelText: l10n.soAddClientLabel,
                border: const OutlineInputBorder(),
              ),
              value: _selectedClientId,
              items: _clients.map((client) {
                return DropdownMenuItem<int>(
                  value: client['id'],
                  child: Text(client['name'] ?? l10n.soAddClientDefault),
                );
              }).toList(),
              onChanged: (value) => setState(() => _selectedClientId = value),
            ),
            AppSpacing.vGapMd,

            // Veículo
            TextFormField(
              controller: _vehicleController,
              decoration: InputDecoration(
                labelText: l10n.soAddVehicleLabel,
                border: const OutlineInputBorder(),
                hintText: l10n.soAddVehicleHint,
              ),
            ),
            AppSpacing.vGapMd,

            // Placa e Chassi
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _plateController,
                    decoration: InputDecoration(
                      labelText: l10n.soAddPlateLabel,
                      border: const OutlineInputBorder(),
                      hintText: l10n.soAddPlateHint,
                    ),
                    textCapitalization: TextCapitalization.characters,
                  ),
                ),
                AppSpacing.hGapMd,
                Expanded(
                  child: TextFormField(
                    controller: _chassisController,
                    decoration: InputDecoration(
                      labelText: l10n.soAddChassisLabel,
                      border: const OutlineInputBorder(),
                      hintText: l10n.soAddChassisHint,
                    ),
                    textCapitalization: TextCapitalization.characters,
                  ),
                ),
              ],
            ),
            AppSpacing.vGapMd,

            // Data
            InkWell(
              onTap: () async {
                final date = await showDatePicker(
                  context: context,
                  initialDate: _selectedDate,
                  firstDate: DateTime(2020),
                  lastDate: DateTime(2030),
                );
                if (date != null) {
                  setState(() => _selectedDate = date);
                }
              },
              child: InputDecorator(
                decoration: InputDecoration(
                  labelText: l10n.soAddDateLabel,
                  border: const OutlineInputBorder(),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${_selectedDate.day.toString().padLeft(2, '0')}/${_selectedDate.month.toString().padLeft(2, '0')}/${_selectedDate.year}',
                    ),
                    const Icon(Icons.calendar_today),
                  ],
                ),
              ),
            ),
            AppSpacing.vGapMd,

            // Tipo de Serviço
            DropdownButtonFormField<String>(
              decoration: InputDecoration(
                labelText: l10n.soAddServiceTypeLabel,
                border: const OutlineInputBorder(),
              ),
              value: _serviceType.isEmpty ? null : _serviceType,
              items: [
                DropdownMenuItem(value: 'amassado', child: Text(l10n.serviceTypeAmassado)),
                DropdownMenuItem(value: 'granizo', child: Text(l10n.serviceTypeGranizo)),
                DropdownMenuItem(value: 'outros', child: Text(l10n.serviceTypeOutros)),
              ],
              onChanged: (value) => setState(() => _serviceType = value ?? ''),
            ),
            AppSpacing.vGapMd,

            // Peças Trabalhadas (only for 'amassado')
            if (_serviceType == 'amassado') ...[
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  InkWell(
                    onTap: _showPartsSelector,
                    child: InputDecorator(
                      decoration: InputDecoration(
                        labelText: l10n.soAddPartsLabel,
                        border: const OutlineInputBorder(),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              _selectedParts.isEmpty 
                                  ? l10n.soAddPartsPlaceholder 
                                  : l10n.soAddPartsSelected(_selectedParts.length),
                              style: TextStyle(
                                color: _selectedParts.isEmpty ? Colors.grey : null,
                              ),
                            ),
                          ),
                          const Icon(Icons.arrow_drop_down),
                        ],
                      ),
                    ),
                  ),
                  if (_selectedParts.isNotEmpty) ...[
                    AppSpacing.vGapSm,
                    Builder(
                      builder: (context) {
                        final vehicleParts = _getVehicleParts(context);
                        return Wrap(
                          spacing: AppSpacing.sm,
                          runSpacing: AppSpacing.sm,
                          children: _selectedParts.map((partValue) {
                            final partLabel = vehicleParts
                                .firstWhere((p) => p['value'] == partValue)['label']!;
                            return Chip(
                              label: Text(
                                partLabel,
                                style: const TextStyle(fontSize: 12),
                              ),
                              deleteIcon: const Icon(Icons.close, size: 18),
                              onDeleted: () {
                                setState(() {
                                  _selectedParts.remove(partValue);
                                });
                              },
                              backgroundColor: Colors.blue.shade50,
                              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 0),
                            );
                          }).toList(),
                        );
                      },
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 12),
            ],

            // AW Count (only for 'granizo' and admin)
            if (_serviceType == 'granizo' && isAdmin) ...[
              TextFormField(
                controller: _awCountController,
                decoration: InputDecoration(
                  labelText: l10n.soAddAwLabel,
                  border: const OutlineInputBorder(),
                  hintText: l10n.soAddAwHint,
                  helperText: l10n.soAddAwHelper,
                  helperMaxLines: 2,
                ),
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
              ),
              const SizedBox(height: 12),
            ],

            // Técnico Responsável
            if (isAdmin)
              DropdownButtonFormField<int>(
                decoration: InputDecoration(
                  labelText: l10n.soAddTechnicianLabel,
                  border: const OutlineInputBorder(),
                ),
                value: _selectedTechnicianId,
                items: _technicians.map((tech) {
                  final isCurrentUser = tech['id'] == authProvider.user?.id;
                  return DropdownMenuItem<int>(
                    value: tech['id'],
                    child: Text(
                      '${tech['name']}${isCurrentUser ? l10n.soAddTechnicianYou : ''}',
                    ),
                  );
                }).toList(),
                onChanged: (value) => setState(() => _selectedTechnicianId = value),
                validator: (value) => value == null ? l10n.soAddTechnicianRequired : null,
              )
            else
              TextFormField(
                decoration: InputDecoration(
                  labelText: l10n.soAddTechnicianLabel,
                  border: const OutlineInputBorder(),
                ),
                initialValue: authProvider.user?.name ?? '',
                enabled: false,
                style: const TextStyle(color: Colors.grey),
              ),
            const SizedBox(height: 12),

            // Valor do Serviço
            TextFormField(
              controller: _serviceValueController,
              decoration: InputDecoration(
                labelText: l10n.soAddValueLabel,
                border: const OutlineInputBorder(),
                hintText: l10n.soAddValueHint,
              ),
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
            ),
            const SizedBox(height: 12),

            // Valor Admin (only for admin)
            if (isAdmin) ...[
              TextFormField(
                controller: _adminValueController,
                decoration: InputDecoration(
                  labelText: l10n.soAddAdminValueLabel,
                  border: const OutlineInputBorder(),
                  hintText: l10n.soAddValueHint,
                ),
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
              ),
              const SizedBox(height: 12),
            ],

            // Notes/Observations
            TextFormField(
              controller: _notesController,
              decoration: InputDecoration(
                labelText: l10n.soAddNotesLabel,
                border: const OutlineInputBorder(),
                hintText: l10n.soAddNotesHint,
              ),
              maxLines: 3,
              keyboardType: TextInputType.multiline,
            ),
            const SizedBox(height: 12),

            // Images Section
            Card(
              child: Padding(
                padding: AppSpacing.paddingMd,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          l10n.soAddImagesTitle(_selectedImages.length),
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                        Row(
                          children: [
                            IconButton(
                              onPressed: _takePicture,
                              icon: const Icon(Icons.camera_alt),
                              tooltip: l10n.soAddPhotoTooltip,
                            ),
                            IconButton(
                              onPressed: _pickImages,
                              icon: const Icon(Icons.photo_library),
                              tooltip: l10n.soAddGalleryTooltip,
                            ),
                          ],
                        ),
                      ],
                    ),
                    if (_selectedImages.isEmpty)
                      Container(
                        height: 100,
                        decoration: BoxDecoration(
                          border: Border.all(color: Colors.grey),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Center(
                          child: Text(
                            l10n.soAddImagesEmpty,
                            style: const TextStyle(color: Colors.grey),
                          ),
                        ),
                      )
                    else
                      GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 3,
                          crossAxisSpacing: 8,
                          mainAxisSpacing: 8,
                        ),
                        itemCount: _selectedImages.length,
                        itemBuilder: (context, index) {
                          return Stack(
                            fit: StackFit.expand,
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.file(
                                  _selectedImages[index],
                                  fit: BoxFit.cover,
                                ),
                              ),
                              Positioned(
                                top: 4,
                                right: 4,
                                child: GestureDetector(
                                  onTap: () => _removeImage(index),
                                  child: Container(
                                    padding: const EdgeInsets.all(4),
                                    decoration: const BoxDecoration(
                                      color: Colors.red,
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(
                                      Icons.close,
                                      color: Colors.white,
                                      size: 16,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                  ],
                ),
              ),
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
        child: ElevatedButton.icon(
          onPressed: _isSaving ? null : _saveServiceOrder,
          icon: const Icon(Icons.check),
          label: Text(_isSaving ? l10n.soAddButtonCreating : l10n.soAddButtonCreate),
          style: ElevatedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 16),
            minimumSize: const Size(double.infinity, 50),
          ),
        ),
      ),
    );
  }
}
