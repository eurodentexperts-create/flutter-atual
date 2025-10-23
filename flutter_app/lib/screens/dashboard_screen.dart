import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import '../theme/app_colors.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  Map<String, dynamic>? _stats;
  bool _isLoading = true;
  bool _hideValues = false; // Privacy toggle
  static const String _privacyPrefKey = 'dashboard_hide_values';

  @override
  void initState() {
    super.initState();
    _loadPrivacyPreference();
    _loadStats();
  }
  
  /// Carrega a preferência de privacidade salva
  Future<void> _loadPrivacyPreference() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final hideValues = prefs.getBool(_privacyPrefKey) ?? false;
      if (mounted) {
        setState(() {
          _hideValues = hideValues;
        });
      }
    } catch (e) {
      // Silenciosamente ignora erro de carregamento
      print('Erro ao carregar preferência de privacidade: $e');
    }
  }
  
  /// Salva a preferência de privacidade
  Future<void> _savePrivacyPreference(bool value) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_privacyPrefKey, value);
    } catch (e) {
      print('Erro ao salvar preferência de privacidade: $e');
    }
  }

  Future<void> _loadStats({int retryCount = 0}) async {
    // Only show loading on first attempt to preserve current data during retries
    if (retryCount == 0) {
      setState(() => _isLoading = true);
    }
    
    try {
      final response = await ApiService.get('/api/dashboard-stats');
      final data = ApiService.handleResponse(response);
      
      setState(() {
        _stats = data;
        _isLoading = false;
      });
    } catch (e) {
      // Check if this is a warm-up error
      final isWarmupError = e.toString().contains('inicialização');
      
      // Retry up to 2 times on warm-up error with increasing delay
      if (isWarmupError && retryCount < 2) {
        // Exponential backoff: 2s, 3s
        final delaySeconds = 2 + retryCount;
        await Future.delayed(Duration(seconds: delaySeconds));
        return _loadStats(retryCount: retryCount + 1);
      }
      
      // Stop loading indicator
      setState(() => _isLoading = false);
      
      // Show error to user
      // For warm-up errors: only show after all retries exhausted
      // For other errors: show immediately
      final shouldShowError = !isWarmupError || retryCount >= 2;
      
      if (mounted && shouldShowError) {
        final errorMessage = isWarmupError
            ? 'Servidor temporariamente indisponível'
            : 'Erro ao carregar dados: $e';
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(errorMessage),
            duration: const Duration(seconds: 3),
            action: SnackBarAction(
              label: 'Tentar novamente',
              onPressed: () => _loadStats(),
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    return RefreshIndicator(
      onRefresh: _loadStats,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header with title and actions
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Dashboard',
                      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Visão geral do sistema',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Colors.grey[600],
                      ),
                    ),
                  ],
                ),
                Row(
                  children: [
                    // Privacy toggle button
                    IconButton(
                      icon: Icon(
                        _hideValues ? Icons.visibility_off : Icons.visibility,
                        color: _hideValues ? AppColors.mutedForeground : AppColors.primary,
                      ),
                      onPressed: () {
                        final newValue = !_hideValues;
                        setState(() {
                          _hideValues = newValue;
                        });
                        _savePrivacyPreference(newValue);
                      },
                      tooltip: _hideValues ? 'Mostrar valores' : 'Ocultar valores',
                    ),
                    // Refresh button
                    IconButton(
                      icon: const Icon(Icons.refresh),
                      onPressed: _loadStats,
                      tooltip: 'Atualizar',
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 20),
            
            // Stats Cards Grid - 2x2
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.2,
              children: [
                _buildStatCard(
                  'Total de Ordens',
                  _stats?['totalOrders']?.toString() ?? '0',
                  Icons.build,
                  AppColors.primary,
                  false, // Don't hide non-monetary value
                ),
                _buildStatCard(
                  'Em Andamento',
                  _stats?['inProgressOrders']?.toString() ?? '0',
                  Icons.hourglass_empty,
                  AppColors.statusInProgress,
                  false, // Don't hide non-monetary value
                ),
                _buildStatCard(
                  'Concluídas',
                  _stats?['completedOrders']?.toString() ?? '0',
                  Icons.check_circle,
                  AppColors.statusCompleted,
                  false, // Don't hide non-monetary value
                ),
                _buildStatCard(
                  'Ticket Médio',
                  '€ ${_formatNumber(_stats?['avgTicket'], 0)}',
                  Icons.euro,
                  AppColors.chart4,
                  true, // Hide monetary value when privacy is on
                ),
              ],
            ),
            const SizedBox(height: 20),
            
            // Total Revenue Card
            Card(
              elevation: 3,
              color: AppColors.withOpacity(AppColors.success, 0.1),
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.success,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.account_balance_wallet,
                        color: Colors.white,
                        size: 32,
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Receita Total',
                            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              color: AppColors.darker(AppColors.success, 0.2),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _hideValues 
                                ? '€ •••••' 
                                : '€ ${_formatNumber(_stats?['totalRevenue'], 2)}',
                            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              color: AppColors.darker(AppColors.success, 0.3),
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),
            
            // Service Types Distribution
            Card(
              elevation: 2,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.category,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'Distribuição de Serviços',
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    _buildServiceTypesList(),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            
            // Service Orders Status
            Card(
              elevation: 2,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.list_alt,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'Status das Ordens de Serviço',
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    _buildStatusList(),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard(
    String title, 
    String value, 
    IconData icon, 
    Color color,
    bool isMonetary,
  ) {
    // Show dots if privacy is on AND this is a monetary value
    final displayValue = (_hideValues && isMonetary) ? '•••••' : value;
    
    return Card(
      elevation: 2,
      color: color.withOpacity(0.1),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 40, color: color),
            const SizedBox(height: 8),
            Text(
              displayValue,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.bold,
                color: color,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              title,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatNumber(dynamic value, int decimals) {
    if (value == null) {
      return decimals == 0 ? '0' : '0.${''.padRight(decimals, '0')}';
    }
    
    // Try to parse as number if it's a string
    final num? numValue = value is num ? value : num.tryParse(value.toString());
    
    if (numValue == null) {
      return decimals == 0 ? '0' : '0.${''.padRight(decimals, '0')}';
    }
    
    return numValue.toStringAsFixed(decimals);
  }

  Widget _buildServiceTypesList() {
    final serviceTypes = _stats?['serviceTypes'] as Map? ?? {};
    
    if (serviceTypes.isEmpty) {
      return const Text('Nenhum serviço registrado');
    }

    // Map service type names to Portuguese
    final Map<String, String> typeNames = {
      'amassado': 'Amassado',
      'granizo': 'Granizo',
      'outros': 'Outros',
    };

    final Map<String, Color> typeColors = {
      'amassado': AppColors.serviceAmassado,
      'granizo': AppColors.serviceGranizo,
      'outros': AppColors.serviceOutros,
    };

    return Column(
      children: serviceTypes.entries.map((entry) {
        final name = typeNames[entry.key] ?? entry.key;
        final color = typeColors[entry.key] ?? Colors.grey;
        
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 12,
                    height: 12,
                    decoration: BoxDecoration(
                      color: color,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(name),
                ],
              ),
              Chip(
                label: Text('${entry.value}'),
                backgroundColor: color.withOpacity(0.2),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _buildStatusList() {
    final statusCounts = _stats?['serviceOrdersByStatus'] as Map? ?? {};
    
    if (statusCounts.isEmpty) {
      return const Text('Nenhuma ordem de serviço');
    }

    // Localize status labels
    final Map<String, String> statusLabels = {
      'in_progress': 'Em Andamento',
      'completed': 'Concluídas',
      'pending_approval': 'Aguardando Aprovação',
      'approved': 'Aprovadas',
      'invoiced': 'Faturadas',
      'paid': 'Pagas',
    };

    final Map<String, Color> statusColors = {
      'in_progress': AppColors.statusInProgress,
      'completed': AppColors.statusCompleted,
      'pending_approval': AppColors.statusPendingApproval,
      'approved': AppColors.statusApproved,
      'invoiced': AppColors.statusInvoiced,
      'paid': AppColors.statusPaid,
    };

    // Filter out statuses with 0 count AND exclude "open" alias (backend compatibility)
    final activeStatuses = statusCounts.entries.where((entry) {
      // Skip the "open" alias - it's the same as "in_progress" (for web compatibility)
      if (entry.key == 'open') return false;
      
      final count = entry.value is int ? entry.value : int.tryParse(entry.value.toString()) ?? 0;
      return count > 0;
    }).toList();

    if (activeStatuses.isEmpty) {
      return const Text('Nenhuma ordem de serviço');
    }

    return Column(
      children: activeStatuses.map((entry) {
        final label = statusLabels[entry.key] ?? entry.key;
        final color = statusColors[entry.key] ?? Colors.grey;
        
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 12,
                    height: 12,
                    decoration: BoxDecoration(
                      color: color,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(label),
                ],
              ),
              Chip(
                label: Text('${entry.value}'),
                backgroundColor: color.withOpacity(0.2),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }
}
