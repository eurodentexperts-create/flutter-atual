import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/budget.dart';
import '../utils/budget_utils.dart';

class BudgetDetailsScreen extends StatefulWidget {
  final int budgetId;

  const BudgetDetailsScreen({super.key, required this.budgetId});

  @override
  State<BudgetDetailsScreen> createState() => _BudgetDetailsScreenState();
}

class _BudgetDetailsScreenState extends State<BudgetDetailsScreen> {
  bool _isLoading = true;
  Budget? _budget;
  String? _errorMessage;
  List<String> _images = [];
  bool _hasChanges = false;
  Map<String, dynamic> _vehicleDamageData = {};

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
      final response = await ApiService.get('/api/budgets/${widget.budgetId}');
      final responseData = jsonDecode(response.body);
      final data = responseData['data'] ?? responseData;
      
      _budget = Budget.fromJson(data);
      
      // Parse images JSON
      if (_budget!.images != null && _budget!.images!.isNotEmpty) {
        try {
          final List<dynamic> parsedImages = json.decode(_budget!.images!);
          _images = parsedImages.map((img) => img.toString()).toList();
        } catch (e) {
          print('Error parsing images: $e');
          _images = [];
        }
      }
      
      // Parse vehicle damage JSON
      if (_budget!.vehicleDamage != null && _budget!.vehicleDamage!.isNotEmpty) {
        try {
          _vehicleDamageData = json.decode(_budget!.vehicleDamage!) as Map<String, dynamic>;
        } catch (e) {
          print('Error parsing vehicle damage: $e');
          _vehicleDamageData = {};
        }
      }
      
      setState(() {
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = '${AppLocalizations.of(context)!.budgetDetailsErrorLoading}: $e';
      });
    }
  }

  Future<void> _deleteBudget() async {
    final l10n = AppLocalizations.of(context)!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.budgetDetailsDeleteConfirmTitle),
        content: Text(l10n.budgetDetailsDeleteConfirmMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.cancel),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: Text(l10n.delete),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    try {
      final response = await ApiService.delete('/api/budgets/${widget.budgetId}');
      
      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception(l10n.budgetDetailsDeleteFailed);
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.budgetDetailsDeleteSuccess)),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l10n.budgetDetailsDeleteError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _changeStatus(String newStatus) async {
    try {
      final response = await ApiService.put('/api/budgets/${widget.budgetId}', {
        'status': newStatus,
      });
      
      if (response.statusCode != 200) {
        throw Exception(AppLocalizations.of(context)!.budgetDetailsStatusUpdateFailed);
      }
      
      if (mounted) {
        setState(() => _hasChanges = true);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.budgetDetailsStatusUpdateSuccess)),
        );
        _loadData();
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l10n.budgetDetailsStatusUpdateError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showStatusDialog() {
    final l10n = AppLocalizations.of(context)!;
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.budgetDetailsChangeStatusTitle),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildStatusOption('draft', BudgetUtils.getStatusName(context, 'draft')),
            _buildStatusOption('sent', BudgetUtils.getStatusName(context, 'sent')),
            _buildStatusOption('approved', BudgetUtils.getStatusName(context, 'approved')),
            _buildStatusOption('rejected', BudgetUtils.getStatusName(context, 'rejected')),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(l10n.cancel),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusOption(String status, String label) {
    final currentStatus = _budget?.status ?? '';
    final isCurrentStatus = status == currentStatus;
    
    return ListTile(
      title: Text(label),
      leading: Radio<String>(
        value: status,
        groupValue: currentStatus,
        onChanged: (value) {
          if (value != null && value != currentStatus) {
            Navigator.pop(context);
            _changeStatus(value);
          }
        },
      ),
      selected: isCurrentStatus,
    );
  }

  void _showImageGallery(int initialIndex) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => ImageGalleryScreen(
          images: _images,
          initialIndex: initialIndex,
        ),
      ),
    );
  }

  void _showEditDialog() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => BudgetEditScreen(
          budget: _budget!,
        ),
      ),
    ).then((result) {
      if (result == true) {
        setState(() => _hasChanges = true);
        _loadData();
      }
    });
  }

  Future<void> _generatePublicLink() async {
    try {
      final response = await ApiService.post(
        '/api/budgets/${widget.budgetId}/generate-public-link',
        {},
      );
      
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final publicUrl = data['publicUrl'] ?? '';
        
        // Construct frontend web URL with proper validation
        String? webBaseUrl;
        
        // 1. Try explicit env var (preferred)
        try {
          if (dotenv.isInitialized && dotenv.env['WEB_BASE_URL'] != null && dotenv.env['WEB_BASE_URL']!.isNotEmpty) {
            webBaseUrl = dotenv.env['WEB_BASE_URL']!;
          }
        } catch (e) {
          // Continue to fallback
        }
        
        // 2. Derive from API URL if Replit pattern detected
        if (webBaseUrl == null) {
          final apiBaseUrl = ApiService.baseUrl;
          if (apiBaseUrl.contains('flutterappgsa') || apiBaseUrl.contains('.replit.app')) {
            webBaseUrl = apiBaseUrl.replaceAll('flutterappgsa', 'gsaautomotive');
          }
        }
        
        // 3. Use validated default as last resort
        webBaseUrl ??= 'https://gsaautomotive.replit.app';
        
        // Validate that it's an HTTPS URL
        if (!webBaseUrl.startsWith('https://')) {
          throw Exception('Invalid web base URL configuration');
        }
        
        final fullUrl = '$webBaseUrl$publicUrl';
        
        if (mounted) {
          _showPublicLinkDialog(fullUrl);
        }
      } else {
        throw Exception(AppLocalizations.of(context)!.budgetDetailsLinkGenerateFailed);
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${l10n.budgetDetailsLinkGenerateError}: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  void _showPublicLinkDialog(String publicLink) {
    final l10n = AppLocalizations.of(context)!;
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Row(
          children: [
            const Icon(Icons.share, size: 24),
            const SizedBox(width: 8),
            Text(l10n.budgetDetailsLinkTitle),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                l10n.budgetDetailsLinkDescription,
                style: const TextStyle(fontSize: 14, color: Colors.grey),
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.grey[100],
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.grey[300]!),
                ),
                child: SelectableText(
                  publicLink,
                  style: const TextStyle(fontSize: 12),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                l10n.budgetDetailsLinkSharedTitle,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 4),
              Text(
                l10n.budgetDetailsLinkSharedItems,
                style: const TextStyle(fontSize: 12),
              ),
              const SizedBox(height: 12),
              Text(
                l10n.budgetDetailsLinkNotSharedTitle,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 4),
              Text(
                l10n.budgetDetailsLinkNotSharedItems,
                style: const TextStyle(fontSize: 12),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(l10n.close),
          ),
          ElevatedButton.icon(
            onPressed: () async {
              await Clipboard.setData(ClipboardData(text: publicLink));
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(l10n.budgetDetailsLinkCopied),
                    duration: const Duration(seconds: 2),
                  ),
                );
              }
            },
            icon: const Icon(Icons.copy, size: 18),
            label: Text(l10n.copy),
            style: ElevatedButton.styleFrom(
              minimumSize: const Size(0, 40),
            ),
          ),
          ElevatedButton.icon(
            onPressed: () async {
              await Share.share(
                publicLink,
                subject: '${l10n.budgetDetailsLinkShareSubject} #${widget.budgetId}',
              );
            },
            icon: const Icon(Icons.share, size: 18),
            label: Text(l10n.share),
            style: ElevatedButton.styleFrom(
              minimumSize: const Size(0, 40),
            ),
          ),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'draft':
        return Colors.grey;
      case 'sent':
        return Colors.blue;
      case 'approved':
        return Colors.green;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authProvider = Provider.of<AuthProvider>(context);
    final userRole = authProvider.user?.role;

    return PopScope(
      canPop: false,
      onPopInvoked: (bool didPop) {
        if (!didPop) {
          Navigator.pop(context, _hasChanges);
        }
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(l10n.budgetDetailsTitle),
          actions: [
            if (_budget != null)
              IconButton(
                icon: const Icon(Icons.share, size: 24),
                onPressed: _generatePublicLink,
                tooltip: l10n.share,
                padding: const EdgeInsets.all(12),
              ),
            if (_budget != null && userRole != 'manager')
              IconButton(
                icon: const Icon(Icons.edit, size: 24),
                onPressed: _showEditDialog,
                tooltip: l10n.edit,
                padding: const EdgeInsets.all(12),
              ),
            if (_budget != null && userRole == 'administrator')
              IconButton(
                icon: const Icon(Icons.delete, color: Colors.red, size: 24),
                onPressed: _deleteBudget,
                tooltip: l10n.delete,
                padding: const EdgeInsets.all(12),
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
                          icon: const Icon(Icons.refresh, size: 24),
                          label: Text(l10n.budgetDetailsTryAgain),
                          style: ElevatedButton.styleFrom(
                            minimumSize: const Size(0, 48),
                          ),
                        ),
                      ],
                    ),
                  )
                : _budget == null
                    ? Center(child: Text(l10n.budgetDetailsNotFound))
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
                                color: _getStatusColor(_budget!.status).withOpacity(0.1),
                                child: Padding(
                                  padding: const EdgeInsets.all(16),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              l10n.budgetDetailsCurrentStatus,
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: Colors.grey,
                                              ),
                                            ),
                                            const SizedBox(height: 4),
                                            Text(
                                              BudgetUtils.getStatusName(context, _budget!.status),
                                              style: TextStyle(
                                                fontSize: 20,
                                                fontWeight: FontWeight.bold,
                                                color: _getStatusColor(_budget!.status),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      if (userRole != 'manager')
                                        ElevatedButton.icon(
                                          onPressed: _showStatusDialog,
                                          icon: const Icon(Icons.swap_horiz, size: 24),
                                          label: Text(l10n.budgetDetailsChangeStatusButton),
                                          style: ElevatedButton.styleFrom(
                                            backgroundColor: _getStatusColor(_budget!.status),
                                            minimumSize: const Size(48, 48),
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
                                          Text(
                                            l10n.budgetDetailsVehicleInfoTitle,
                                            style: const TextStyle(
                                              fontSize: 18,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 16),
                                      _buildInfoRow(l10n.budgetDetailsVehicle, _budget!.vehicle),
                                      if (_budget!.plate != null)
                                        _buildInfoRow(l10n.budgetDetailsPlate, _budget!.plate!),
                                      if (_budget!.chassis != null)
                                        _buildInfoRow(l10n.budgetDetailsChassis, _budget!.chassis!),
                                      _buildInfoRow(l10n.budgetDetailsDate, DateFormat('dd/MM/yyyy').format(_budget!.date)),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 16),

                              // Vehicle Damage Grid
                              if (_vehicleDamageData.isNotEmpty)
                                _buildVehicleDamageCard(),
                              if (_vehicleDamageData.isNotEmpty)
                                const SizedBox(height: 16),

                              // Financial Info
                              if (_budget!.totalValue != null || _budget!.totalAW != null)
                                Card(
                                  child: Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            const Icon(Icons.euro, size: 20),
                                            const SizedBox(width: 8),
                                            Text(
                                              l10n.budgetDetailsValuesTitle,
                                              style: const TextStyle(
                                                fontSize: 18,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 16),
                                        if (_budget!.totalValue != null)
                                          _buildInfoRow(l10n.budgetDetailsTotalValue, '€ ${_budget!.totalValue!.toStringAsFixed(2)}'),
                                        if (_budget!.totalAW != null)
                                          _buildInfoRow(l10n.budgetDetailsTotalAw, _budget!.totalAW!.toStringAsFixed(2)),
                                      ],
                                    ),
                                  ),
                                ),
                              const SizedBox(height: 16),

                              // Client Info
                              if (_budget!.clientName != null)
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
                                            Text(
                                              l10n.budgetDetailsClientTitle,
                                              style: const TextStyle(
                                                fontSize: 18,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 16),
                                        _buildInfoRow(l10n.budgetDetailsClientName, _budget!.clientName!),
                                      ],
                                    ),
                                  ),
                                ),
                              const SizedBox(height: 16),

                              // Images Gallery
                              if (_images.isNotEmpty)
                                Card(
                                  child: Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            const Icon(Icons.photo_library, size: 20),
                                            const SizedBox(width: 8),
                                            Text(
                                              l10n.budgetDetailsImagesTitle(_images.length),
                                              style: const TextStyle(
                                                fontSize: 18,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 16),
                                        GridView.builder(
                                          shrinkWrap: true,
                                          physics: const NeverScrollableScrollPhysics(),
                                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                            crossAxisCount: 3,
                                            crossAxisSpacing: 8,
                                            mainAxisSpacing: 8,
                                          ),
                                          itemCount: _images.length,
                                          itemBuilder: (context, index) {
                                            return GestureDetector(
                                              onTap: () => _showImageGallery(index),
                                              child: Container(
                                                decoration: BoxDecoration(
                                                  borderRadius: BorderRadius.circular(8),
                                                  border: Border.all(color: Colors.grey[300]!),
                                                ),
                                                child: ClipRRect(
                                                  borderRadius: BorderRadius.circular(8),
                                                  child: Image.network(
                                                    _images[index],
                                                    fit: BoxFit.cover,
                                                    errorBuilder: (context, error, stackTrace) {
                                                      return Container(
                                                        color: Colors.grey[200],
                                                        child: const Icon(Icons.broken_image, color: Colors.grey),
                                                      );
                                                    },
                                                    loadingBuilder: (context, child, loadingProgress) {
                                                      if (loadingProgress == null) return child;
                                                      return Container(
                                                        color: Colors.grey[200],
                                                        child: const Center(
                                                          child: CircularProgressIndicator(strokeWidth: 2),
                                                        ),
                                                      );
                                                    },
                                                  ),
                                                ),
                                              ),
                                            );
                                          },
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

  Widget _buildVehicleImage(String imageData) {
    // Check if it's a URL (HTTP/HTTPS)
    if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
      return Image.network(
        imageData,
        fit: BoxFit.cover,
        width: double.infinity,
        height: double.infinity,
        errorBuilder: (context, error, stackTrace) {
          return const Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.directions_car, size: 40, color: Colors.grey),
            ],
          );
        },
        loadingBuilder: (context, child, loadingProgress) {
          if (loadingProgress == null) return child;
          return Center(
            child: CircularProgressIndicator(
              value: loadingProgress.expectedTotalBytes != null
                  ? loadingProgress.cumulativeBytesLoaded /
                      loadingProgress.expectedTotalBytes!
                  : null,
            ),
          );
        },
      );
    } else {
      // Assume it's base64 (with or without data URI prefix)
      try {
        String base64String = imageData;
        
        // If it's a data URI, extract the base64 part
        if (imageData.contains(',')) {
          final parts = imageData.split(',');
          if (parts.length > 1) {
            base64String = parts[1];
          }
        }
        
        final bytes = base64Decode(base64String);
        
        return Image.memory(
          bytes,
          fit: BoxFit.cover,
          width: double.infinity,
          height: double.infinity,
          errorBuilder: (context, error, stackTrace) {
            return const Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.directions_car, size: 40, color: Colors.grey),
              ],
            );
          },
        );
      } catch (e) {
        print('Error decoding base64 image: $e');
        return const Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.directions_car, size: 40, color: Colors.grey),
          ],
        );
      }
    }
  }

  Widget _buildVehicleDamageCard() {
    final l10n = AppLocalizations.of(context)!;
    
    // Gera chave compatível com web: part_rowIndex_colIndex
    String getPartKey(int rowIndex, int colIndex) {
      return 'part_${rowIndex}_$colIndex';
    }

    final List<Map<String, dynamic>> damageTypes = [
      {'value': '20', 'label': '20', 'color': Colors.blue},
      {'value': '30', 'label': '30', 'color': Colors.orange},
      {'value': '40', 'label': '40', 'color': Colors.red},
    ];

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.directions_car, size: 20),
                const SizedBox(width: 8),
                Text(
                  l10n.budgetDetailsDamageTitle,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 3,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
                childAspectRatio: 0.7,
              ),
              itemCount: 15,
              itemBuilder: (context, index) {
                final rowIndex = index ~/ 3;
                final colIndex = index % 3;
                final partLabel = BudgetUtils.getVehiclePartName(context, rowIndex, colIndex);
                final partKey = getPartKey(rowIndex, colIndex);

                // Center cell (vehicle image or placeholder)
                if (partLabel.isEmpty) {
                  return Container(
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.grey[300]!),
                      borderRadius: BorderRadius.circular(8),
                      color: Colors.grey[100],
                    ),
                    child: _budget?.vehicleImage != null && _budget!.vehicleImage!.isNotEmpty
                        ? ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: _buildVehicleImage(_budget!.vehicleImage!),
                          )
                        : const Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.directions_car, size: 40, color: Colors.grey),
                            ],
                          ),
                  );
                }

                final partData = _vehicleDamageData[partKey] as Map<String, dynamic>?;
                if (partData == null || partData.isEmpty) {
                  return Container(
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.grey[200]!),
                      borderRadius: BorderRadius.circular(8),
                      color: Colors.grey[50],
                    ),
                    padding: const EdgeInsets.all(6),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          partLabel,
                          style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey[400]),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  );
                }

                // Show part with damage data
                return Container(
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(8),
                    color: Colors.white,
                  ),
                  padding: const EdgeInsets.all(6),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.start,
                    children: [
                      Text(
                        partLabel,
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Expanded(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                          children: [
                            ...damageTypes.map((type) {
                              final value = partData[type['value']] ?? '0';
                              if (value == '0' || value.toString().isEmpty) return const SizedBox.shrink();
                              return Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    type['label'],
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: type['color'] as Color,
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    value.toString(),
                                    style: const TextStyle(fontSize: 11),
                                  ),
                                ],
                              );
                            }).toList(),
                            if (partData['materials'] != null) ...[
                              const Divider(height: 4),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: (partData['materials'] as Map<String, dynamic>).entries
                                    .where((e) => e.value == true)
                                    .map((e) => Padding(
                                          padding: const EdgeInsets.symmetric(horizontal: 2),
                                          child: Container(
                                            padding: const EdgeInsets.all(2),
                                            decoration: BoxDecoration(
                                              color: Colors.blue[50],
                                              borderRadius: BorderRadius.circular(4),
                                              border: Border.all(color: Colors.blue),
                                            ),
                                            child: Text(
                                              e.key,
                                              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold),
                                            ),
                                          ),
                                        ))
                                    .toList(),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                );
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
                  Text(l10n.budgetDetailsLegendTitle, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Container(width: 12, height: 12, color: Colors.blue),
                      const SizedBox(width: 4),
                      const Text('20', style: TextStyle(fontSize: 11)),
                      const SizedBox(width: 12),
                      Container(width: 12, height: 12, color: Colors.orange),
                      const SizedBox(width: 4),
                      const Text('30', style: TextStyle(fontSize: 11)),
                      const SizedBox(width: 12),
                      Container(width: 12, height: 12, color: Colors.red),
                      const SizedBox(width: 4),
                      const Text('40', style: TextStyle(fontSize: 11)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(l10n.budgetDetailsLegendMaterials, style: const TextStyle(fontSize: 11)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// Image Gallery Full Screen
class ImageGalleryScreen extends StatefulWidget {
  final List<String> images;
  final int initialIndex;

  const ImageGalleryScreen({
    super.key,
    required this.images,
    this.initialIndex = 0,
  });

  @override
  State<ImageGalleryScreen> createState() => _ImageGalleryScreenState();
}

class _ImageGalleryScreenState extends State<ImageGalleryScreen> {
  late PageController _pageController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _pageController = PageController(initialPage: widget.initialIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          '${_currentIndex + 1} / ${widget.images.length}',
          style: const TextStyle(color: Colors.white),
        ),
      ),
      body: PageView.builder(
        controller: _pageController,
        itemCount: widget.images.length,
        onPageChanged: (index) {
          setState(() => _currentIndex = index);
        },
        itemBuilder: (context, index) {
          return InteractiveViewer(
            child: Center(
              child: Image.network(
                widget.images[index],
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) {
                  return const Center(
                    child: Icon(Icons.broken_image, color: Colors.white, size: 80),
                  );
                },
                loadingBuilder: (context, child, loadingProgress) {
                  if (loadingProgress == null) return child;
                  return const Center(
                    child: CircularProgressIndicator(color: Colors.white),
                  );
                },
              ),
            ),
          );
        },
      ),
    );
  }
}

// Edit Screen
class BudgetEditScreen extends StatefulWidget {
  final Budget budget;

  const BudgetEditScreen({
    super.key,
    required this.budget,
  });

  @override
  State<BudgetEditScreen> createState() => _BudgetEditScreenState();
}

class _BudgetEditScreenState extends State<BudgetEditScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _vehicleController;
  late TextEditingController _plateController;
  late TextEditingController _chassisController;
  late TextEditingController _totalValueController;
  late TextEditingController _totalAWController;
  
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _vehicleController = TextEditingController(text: widget.budget.vehicle);
    _plateController = TextEditingController(text: widget.budget.plate ?? '');
    _chassisController = TextEditingController(text: widget.budget.chassis ?? '');
    _totalValueController = TextEditingController(
      text: widget.budget.totalValue?.toString() ?? '',
    );
    _totalAWController = TextEditingController(
      text: widget.budget.totalAW?.toString() ?? '',
    );
  }

  @override
  void dispose() {
    _vehicleController.dispose();
    _plateController.dispose();
    _chassisController.dispose();
    _totalValueController.dispose();
    _totalAWController.dispose();
    super.dispose();
  }

  Future<void> _saveChanges() async {
    if (!_formKey.currentState!.validate()) return;

    // At least plate or chassis must be filled
    if (_plateController.text.trim().isEmpty && _chassisController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.budgetEditPlateOrChassis),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    setState(() => _isSaving = true);

    try {
      final updateData = {
        'vehicle': _vehicleController.text.trim(),
        'plate': _plateController.text.trim().isEmpty ? null : _plateController.text.trim(),
        'chassis': _chassisController.text.trim().isEmpty ? null : _chassisController.text.trim(),
        'totalValue': _totalValueController.text.trim().isEmpty 
            ? null 
            : double.tryParse(_totalValueController.text.trim()),
        'totalAW': _totalAWController.text.trim().isEmpty
            ? null
            : double.tryParse(_totalAWController.text.trim()),
      };

      final response = await ApiService.put('/api/budgets/${widget.budget.id}', updateData);
      
      if (response.statusCode != 200) {
        throw Exception(AppLocalizations.of(context)!.budgetEditUpdateFailed);
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.budgetEditUpdateSuccess)),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l10n.budgetEditUpdateError}: $e'), backgroundColor: Colors.red),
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
    final l10n = AppLocalizations.of(context)!;
    
    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.budgetEditTitle),
        actions: [
          if (!_isSaving)
            IconButton(
              icon: const Icon(Icons.check),
              onPressed: _saveChanges,
              tooltip: l10n.save,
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
                    decoration: InputDecoration(
                      labelText: '${l10n.budgetEditVehicle} *',
                      border: const OutlineInputBorder(),
                    ),
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return l10n.budgetEditRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _plateController,
                    decoration: InputDecoration(
                      labelText: l10n.budgetEditPlate,
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _chassisController,
                    decoration: InputDecoration(
                      labelText: l10n.budgetEditChassis,
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _totalValueController,
                    decoration: InputDecoration(
                      labelText: l10n.budgetEditTotalValue,
                      border: const OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _totalAWController,
                    decoration: InputDecoration(
                      labelText: l10n.budgetEditTotalAw,
                      border: const OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: _saveChanges,
                    icon: const Icon(Icons.save),
                    label: Text(l10n.budgetEditSaveButton),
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
