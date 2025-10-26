import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../services/api_service.dart';
import '../utils/budget_calculations.dart';

class AddBudgetScreen extends StatefulWidget {
  const AddBudgetScreen({super.key});

  @override
  State<AddBudgetScreen> createState() => _AddBudgetScreenState();
}

class _AddBudgetScreenState extends State<AddBudgetScreen> {
  final _formKey = GlobalKey<FormState>();
  final _vehicleController = TextEditingController();
  final _plateController = TextEditingController();
  final _chassisController = TextEditingController();
  
  int? _selectedClientId;
  DateTime _selectedDate = DateTime.now();
  Map<String, Map<String, dynamic>> _vehicleDamageData = {};
  File? _vehicleImage;
  List<File> _budgetImages = [];
  bool _isSaving = false;
  
  List<Map<String, dynamic>> _clients = [];
  bool _isLoadingData = true;

  // Grid de peças do veículo (3x5) - usando mesma estrutura do web
  final List<List<String>> _vehiclePartsGrid = [
    ['Para-lama Esq.', 'Capô', 'Para-lama Dir.'],
    ['Coluna Esq.', 'Teto', 'Coluna Dir.'],
    ['Porta Diant. Esq.', '', 'Porta Diant. Dir.'],
    ['Porta Tras. Esq.', 'P. Malas Sup.', 'Porta Tras. Dir.'],
    ['Lateral Esq.', 'P. Malas Inf.', 'Lateral Dir.']
  ];

  // Gera chave compatível com web: part_rowIndex_colIndex
  String _getPartKey(int rowIndex, int colIndex) {
    return 'part_${rowIndex}_$colIndex';
  }

  // Tipos de dano
  final List<Map<String, dynamic>> _damageTypes = [
    {'value': 20, 'label': '20', 'color': Colors.blue},
    {'value': 30, 'label': '30', 'color': Colors.orange},
    {'value': 40, 'label': '40', 'color': Colors.red},
  ];

  // Materiais especiais
  final List<Map<String, dynamic>> _specialMaterials = [
    {'key': 'A', 'label': 'Alumínio', 'percentage': 25},
    {'key': 'K', 'label': 'Cola', 'percentage': 30},
    {'key': 'P', 'label': 'Pintura', 'percentage': 0},
  ];

  // Totais calculados
  double _totalAW = 0;
  double _totalCost = 0;

  @override
  void initState() {
    super.initState();
    _loadClients();
  }

  @override
  void dispose() {
    _vehicleController.dispose();
    _plateController.dispose();
    _chassisController.dispose();
    super.dispose();
  }

  Future<void> _loadClients() async {
    setState(() => _isLoadingData = true);
    
    try {
      final response = await ApiService.get('/api/clients');
      final responseData = jsonDecode(response.body);
      final clientsList = ApiService.extractList(responseData);
      
      setState(() {
        _clients = clientsList.map((c) => c as Map<String, dynamic>).toList();
        _isLoadingData = false;
      });
    } catch (e) {
      setState(() => _isLoadingData = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao carregar clientes: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _recalculateTotals() {
    final totals = BudgetCalculations.calculateTotals(_vehicleDamageData);
    setState(() {
      _totalAW = totals['totalAW']!;
      _totalCost = totals['totalCost']!;
    });
  }

  void _updateDamage(String partKey, int damageType, String value) {
    setState(() {
      if (!_vehicleDamageData.containsKey(partKey)) {
        _vehicleDamageData[partKey] = {};
      }
      _vehicleDamageData[partKey]![damageType.toString()] = value;
      _recalculateTotals();
    });
  }

  void _updateMaterial(String partKey, String materialKey, bool checked) {
    setState(() {
      if (!_vehicleDamageData.containsKey(partKey)) {
        _vehicleDamageData[partKey] = {};
      }
      if (!_vehicleDamageData[partKey]!.containsKey('materials')) {
        _vehicleDamageData[partKey]!['materials'] = <String, bool>{};
      }
      (_vehicleDamageData[partKey]!['materials'] as Map<String, bool>)[materialKey] = checked;
      _recalculateTotals();
    });
  }

  Future<void> _pickVehicleImage() async {
    try {
      final ImagePicker picker = ImagePicker();
      final XFile? photo = await picker.pickImage(source: ImageSource.gallery);
      
      if (photo != null) {
        setState(() {
          _vehicleImage = File(photo.path);
        });
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erro ao selecionar imagem: ${e.toString()}'), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _takeVehiclePhoto() async {
    try {
      final ImagePicker picker = ImagePicker();
      final XFile? photo = await picker.pickImage(source: ImageSource.camera);
      
      if (photo != null) {
        setState(() {
          _vehicleImage = File(photo.path);
        });
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erro ao capturar foto: ${e.toString()}'), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _pickBudgetImages() async {
    if (_budgetImages.length >= 30) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Máximo de 30 imagens')),
      );
      return;
    }

    try {
      final ImagePicker picker = ImagePicker();
      final List<XFile> images = await picker.pickMultiImage();
      
      if (images.isNotEmpty) {
        final int remainingSlots = 30 - _budgetImages.length;
        final List<File> newImages = images
            .take(remainingSlots)
            .map((xFile) => File(xFile.path))
            .toList();
        
        setState(() {
          _budgetImages.addAll(newImages);
        });
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erro ao selecionar imagens: ${e.toString()}'), backgroundColor: Colors.red),
      );
    }
  }

  void _removeBudgetImage(int index) {
    setState(() {
      _budgetImages.removeAt(index);
    });
  }

  Future<void> _saveBudget() async {
    if (!_formKey.currentState!.validate()) return;

    // Validations
    if (_selectedClientId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selecione um cliente'), backgroundColor: Colors.orange),
      );
      return;
    }

    if (_plateController.text.trim().isEmpty && _chassisController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Preencha placa OU chassi'), backgroundColor: Colors.orange),
      );
      return;
    }

    setState(() => _isSaving = true);

    try {
      // Convert vehicle image to base64
      String? vehicleImageBase64;
      if (_vehicleImage != null) {
        final bytes = await _vehicleImage!.readAsBytes();
        vehicleImageBase64 = 'data:image/jpeg;base64,${base64Encode(bytes)}';
      }

      // Convert budget images to base64
      List<String> budgetImagesBase64 = [];
      for (File imageFile in _budgetImages) {
        final bytes = await imageFile.readAsBytes();
        budgetImagesBase64.add('data:image/jpeg;base64,${base64Encode(bytes)}');
      }

      final data = {
        'date': _selectedDate.toIso8601String(),
        'clientId': _selectedClientId,
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isNotEmpty ? _plateController.text.trim() : null,
        'chassis': _chassisController.text.trim().isNotEmpty ? _chassisController.text.trim() : null,
        'vehicleDamage': jsonEncode(_vehicleDamageData),
        'vehicleImage': vehicleImageBase64,
        'images': jsonEncode(budgetImagesBase64),
        'totalAW': _totalAW,
        'totalValue': _totalCost,
        'status': 'draft',
      };

      final response = await ApiService.post('/api/budgets', data);
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception('Falha ao criar orçamento');
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Orçamento criado com sucesso')),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erro ao criar orçamento: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  Widget _buildDamageCell(int rowIndex, int colIndex) {
    // Empty cell for vehicle image (row 2, col 1)
    if (rowIndex == 2 && colIndex == 1) {
      return Container(
        decoration: BoxDecoration(
          border: Border.all(color: Colors.grey[300]!),
          borderRadius: BorderRadius.circular(8),
          color: Colors.grey[100],
        ),
        child: _vehicleImage != null
            ? Stack(
                fit: StackFit.expand,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.file(_vehicleImage!, fit: BoxFit.cover),
                  ),
                  Positioned(
                    top: 4,
                    right: 4,
                    child: IconButton(
                      icon: const Icon(Icons.close, color: Colors.white, size: 24),
                      style: IconButton.styleFrom(
                        backgroundColor: Colors.red,
                        padding: const EdgeInsets.all(12),
                      ),
                      onPressed: () => setState(() => _vehicleImage = null),
                    ),
                  ),
                ],
              )
            : Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.directions_car, size: 40, color: Colors.grey),
                  const SizedBox(height: 8),
                  const Text('Imagem do Veículo', textAlign: TextAlign.center, style: TextStyle(fontSize: 14)),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      IconButton(
                        icon: const Icon(Icons.camera_alt, size: 24),
                        onPressed: _takeVehiclePhoto,
                        padding: const EdgeInsets.all(12),
                      ),
                      IconButton(
                        icon: const Icon(Icons.photo_library, size: 24),
                        onPressed: _pickVehicleImage,
                        padding: const EdgeInsets.all(12),
                      ),
                    ],
                  ),
                ],
              ),
      );
    }

    // Get part key compatible with web (part_rowIndex_colIndex)
    final partKey = _getPartKey(rowIndex, colIndex);
    final partLabel = _vehiclePartsGrid[rowIndex][colIndex];
    final partData = _vehicleDamageData[partKey] ?? {};

    return Container(
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey[300]!),
        borderRadius: BorderRadius.circular(8),
      ),
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Part name
          Text(
            partLabel,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 4),
          
          // Damage inputs (20, 30, 40)
          ..._damageTypes.map((type) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: Row(
                children: [
                  Text(
                    type['label'],
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: type['color'],
                    ),
                  ),
                  const SizedBox(width: 3),
                  Expanded(
                    child: TextField(
                      decoration: const InputDecoration(
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(horizontal: 4, vertical: 5),
                        border: OutlineInputBorder(),
                        hintText: '0',
                      ),
                      keyboardType: TextInputType.number,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 14),
                      onChanged: (value) => _updateDamage(partKey, type['value'], value),
                    ),
                  ),
                ],
              ),
            );
          }).toList(),
          
          const Divider(height: 6),
          
          // Materials checkboxes (A, K, P)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: _specialMaterials.map((material) {
              final materials = partData['materials'] as Map<String, bool>? ?? {};
              final isChecked = materials[material['key']] ?? false;
              
              return Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 24,
                    height: 24,
                    child: Checkbox(
                      value: isChecked,
                      onChanged: (value) => _updateMaterial(partKey, material['key'], value ?? false),
                      materialTapTargetSize: MaterialTapTargetSize.padded,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    material['key'], 
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
                  ),
                ],
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoadingData) {
      return Scaffold(
        appBar: AppBar(title: const Text('Novo Orçamento')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Novo Orçamento'),
        actions: [
          if (_isSaving)
            const Center(
              child: Padding(
                padding: EdgeInsets.all(16.0),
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
          padding: const EdgeInsets.all(16),
          children: [
            // Basic Information
            Row(
              children: [
                Expanded(
                  child: InkWell(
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
                      decoration: const InputDecoration(
                        labelText: 'Data *',
                        border: OutlineInputBorder(),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            '${_selectedDate.day.toString().padLeft(2, '0')}/${_selectedDate.month.toString().padLeft(2, '0')}/${_selectedDate.year}',
                          ),
                          const Icon(Icons.calendar_today, size: 20),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: DropdownButtonFormField<int>(
                    decoration: const InputDecoration(
                      labelText: 'Cliente *',
                      border: OutlineInputBorder(),
                    ),
                    value: _selectedClientId,
                    items: _clients.map((client) {
                      return DropdownMenuItem<int>(
                        value: client['id'],
                        child: Text(client['name'] ?? 'Cliente', style: const TextStyle(fontSize: 14)),
                      );
                    }).toList(),
                    onChanged: (value) => setState(() => _selectedClientId = value),
                    validator: (value) => value == null ? 'Obrigatório' : null,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Vehicle info
            TextFormField(
              controller: _vehicleController,
              decoration: const InputDecoration(
                labelText: 'Veículo *',
                border: OutlineInputBorder(),
                hintText: 'Ex: BMW X5 2020',
              ),
              validator: (value) => value == null || value.trim().isEmpty ? 'Obrigatório' : null,
            ),
            const SizedBox(height: 16),

            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _plateController,
                    decoration: const InputDecoration(
                      labelText: 'Placa',
                      border: OutlineInputBorder(),
                    ),
                    textCapitalization: TextCapitalization.characters,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextFormField(
                    controller: _chassisController,
                    decoration: const InputDecoration(
                      labelText: 'Chassi',
                      border: OutlineInputBorder(),
                    ),
                    textCapitalization: TextCapitalization.characters,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Vehicle Damage Grid
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.directions_car, size: 20),
                        SizedBox(width: 8),
                        Text('Danos do Veículo', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ],
                    ),
                    const SizedBox(height: 12),
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 3,
                        crossAxisSpacing: 6,
                        mainAxisSpacing: 6,
                        childAspectRatio: 0.58,
                      ),
                      itemCount: 15,
                      itemBuilder: (context, index) {
                        final rowIndex = index ~/ 3;
                        final colIndex = index % 3;
                        return _buildDamageCell(rowIndex, colIndex);
                      },
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.grey[100],
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Materiais Especiais:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 6),
                          const Text('(A) = Alumínio (+25%)', style: TextStyle(fontSize: 14)),
                          const Text('(K) = Cola (+30%)', style: TextStyle(fontSize: 14)),
                          const Text('(P) = Pintura', style: TextStyle(fontSize: 14)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Budget Images
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Imagens do Orçamento (${_budgetImages.length}/30)', style: const TextStyle(fontWeight: FontWeight.bold)),
                        IconButton(
                          icon: const Icon(Icons.add_photo_alternate, size: 24),
                          onPressed: _pickBudgetImages,
                          padding: const EdgeInsets.all(12),
                        ),
                      ],
                    ),
                    if (_budgetImages.isEmpty)
                      const Padding(
                        padding: EdgeInsets.all(16.0),
                        child: Center(child: Text('Nenhuma imagem adicionada', style: TextStyle(color: Colors.grey))),
                      )
                    else
                      GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 4,
                          crossAxisSpacing: 8,
                          mainAxisSpacing: 8,
                        ),
                        itemCount: _budgetImages.length,
                        itemBuilder: (context, index) {
                          return Stack(
                            fit: StackFit.expand,
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.file(_budgetImages[index], fit: BoxFit.cover),
                              ),
                              Positioned(
                                top: 2,
                                right: 2,
                                child: GestureDetector(
                                  onTap: () => _removeBudgetImage(index),
                                  child: Container(
                                    padding: const EdgeInsets.all(2),
                                    decoration: const BoxDecoration(
                                      color: Colors.red,
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(Icons.close, color: Colors.white, size: 14),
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
            const SizedBox(height: 16),

            // Calculated Totals
            Card(
              color: Colors.blue[50],
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.calculate, size: 20),
                        SizedBox(width: 8),
                        Text('Cálculo Aproximado', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.blue[100],
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Column(
                              children: [
                                const Text('AW/Horas', style: TextStyle(fontSize: 12, color: Colors.blue)),
                                const SizedBox(height: 4),
                                Text(
                                  '${_totalAW.toInt()}',
                                  style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Colors.blue),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.green[100],
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Column(
                              children: [
                                const Text('Custo Total', style: TextStyle(fontSize: 12, color: Colors.green)),
                                const SizedBox(height: 4),
                                Text(
                                  '€${_totalCost.toStringAsFixed(2)}',
                                  style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Colors.green),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),

            // Submit Button
            ElevatedButton.icon(
              onPressed: _isSaving ? null : _saveBudget,
              icon: const Icon(Icons.check, size: 24),
              label: Text(_isSaving ? 'Criando...' : 'Criar Orçamento'),
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.all(16),
                minimumSize: const Size(double.infinity, 48),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
