import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:fl_chart/fl_chart.dart';
import '../services/api_service.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import 'service_orders_screen.dart';
import 'scheduling_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  Map<String, dynamic>? _stats;
  List<dynamic>? _revenueData;
  List<dynamic>? _schedules;
  bool _isLoading = true;
  bool _isLoadingRevenue = false;
  bool _hideValues = false;
  String _userRole = '';
  String _userName = '';
  String _revenuePeriod = '7';
  
  static const String _privacyPrefKey = 'dashboard_hide_values';

  // CORES PADRONIZADAS POR CATEGORIA (seguindo sugestões)
  static const Color ordersColor = Color(0xFF3B82F6);      // Azul - Ordens
  static const Color revenueColor = Color(0xFF10B981);     // Verde - Receita
  static const Color financialColor = Color(0xFF8B5CF6);   // Roxo - Financeiro
  static const Color statusColor = Color(0xFFF59E0B);      // Laranja - Status
  
  @override
  void initState() {
    super.initState();
    _loadPrivacyPreference();
    _initializeDashboard();
  }
  
  Future<void> _initializeDashboard() async {
    // Load user info first, then stats
    await _loadUserInfo();
    await _loadStats();
  }
  
  Future<void> _loadUserInfo() async {
    try {
      final response = await ApiService.get('/api/user');
      final data = ApiService.handleResponse(response);
      if (mounted) {
        setState(() {
          _userRole = data['role'] ?? '';
          _userName = data['name'] ?? '';
        });
      }
    } catch (e) {
      print('Error loading user info: $e');
    }
  }
  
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
      print('Error loading privacy preference: $e');
    }
  }
  
  Future<void> _savePrivacyPreference(bool value) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_privacyPrefKey, value);
    } catch (e) {
      print('Error saving privacy preference: $e');
    }
  }

  Future<void> _loadStats({int retryCount = 0}) async {
    if (retryCount == 0) {
      setState(() => _isLoading = true);
    }
    
    try {
      final response = await ApiService.get('/api/dashboard-stats');
      final data = ApiService.handleResponse(response);
      
      if (mounted) {
        setState(() {
          _stats = data;
          _isLoading = false;
        });
      }
      
      // Load additional data based on role
      if (_userRole == 'administrator' || _userRole == 'technician') {
        _loadRevenueData();
      }
      
      if (_userRole == 'technician') {
        _loadSchedules();
      }
    } catch (e) {
      final isWarmupError = e.toString().contains('inicialização');
      
      if (isWarmupError && retryCount < 2) {
        final delaySeconds = 2 + retryCount;
        await Future.delayed(Duration(seconds: delaySeconds));
        return _loadStats(retryCount: retryCount + 1);
      }
      
      setState(() => _isLoading = false);
      
      if (mounted && (!isWarmupError || retryCount >= 2)) {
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
  
  Future<void> _loadRevenueData() async {
    setState(() => _isLoadingRevenue = true);
    
    try {
      final response = await ApiService.get('/api/dashboard-revenue-data?period=$_revenuePeriod');
      final data = ApiService.handleResponse(response);
      
      if (mounted) {
        setState(() {
          _revenueData = data is List ? data : [];
          _isLoadingRevenue = false;
        });
      }
    } catch (e) {
      print('Error loading revenue data: $e');
      if (mounted) {
        setState(() {
          _revenueData = [];
          _isLoadingRevenue = false;
        });
      }
    }
  }
  
  Future<void> _loadSchedules() async {
    try {
      final response = await ApiService.get('/api/schedules');
      final data = ApiService.handleResponse(response);
      
      if (mounted) {
        setState(() {
          _schedules = data is List ? data : [];
        });
      }
    } catch (e) {
      print('Error loading schedules: $e');
      if (mounted) {
        setState(() {
          _schedules = [];
        });
      }
    }
  }
  
  void _navigateToServiceOrders({String? status}) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => ServiceOrdersScreen(initialStatus: status),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    // Escolher dashboard baseado no role
    if (_userRole == 'administrator') {
      return _buildAdminDashboard();
    } else if (_userRole == 'technician') {
      return _buildTechnicianDashboard();
    } else if (_userRole == 'manager') {
      return _buildManagerDashboard();
    }
    
    return const Center(child: Text('Role não reconhecido'));
  }

  // ============================================================================
  // ADMIN DASHBOARD
  // ============================================================================
  
  Widget _buildAdminDashboard() {
    return RefreshIndicator(
      onRefresh: _loadStats,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header with privacy toggle
            _buildHeader(
              title: 'Euro Dent Experts',
              subtitle: 'Visão Geral do Sistema',
              showBrandFirst: true,
            ),
            AppSpacing.vGapLg,
            
            // Metric Cards - 4 cards with standardized colors
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: AppSpacing.md,
              mainAxisSpacing: AppSpacing.md,
              childAspectRatio: 1.3,
              children: [
                _buildMetricCard(
                  title: 'Total de Ordens',
                  value: _stats?['totalOrders']?.toString() ?? '0',
                  icon: Icons.assignment,
                  color: ordersColor,
                  onTap: () => _navigateToServiceOrders(),
                ),
                _buildMetricCard(
                  title: 'Receita Total',
                  value: _formatCurrency(_stats?['totalRevenue']),
                  icon: Icons.euro,
                  color: revenueColor,
                  isMonetary: true,
                ),
                _buildMetricCard(
                  title: 'Concluídas',
                  value: _stats?['completedOrders']?.toString() ?? '0',
                  icon: Icons.check_circle,
                  color: financialColor,
                  subtitle: '${_calculateCompletionRate()}% de conclusão',
                  onTap: () => _navigateToServiceOrders(status: 'completed'),
                ),
                _buildMetricCard(
                  title: 'Ticket Médio',
                  value: _formatCurrency(_stats?['avgTicket']),
                  icon: Icons.trending_up,
                  color: statusColor,
                  isMonetary: true,
                ),
              ],
            ),
            AppSpacing.vGapLg,
            
            // Revenue Chart
            if (_revenueData != null) ...[
              _buildRevenueChart(),
              AppSpacing.vGapLg,
            ],
            
            // Service Distribution - PIE CHART
            _buildServiceDistributionChart(),
            AppSpacing.vGapMd,
            
            // Status Distribution - BAR CHART
            _buildStatusDistributionChart(),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // TECHNICIAN DASHBOARD
  // ============================================================================
  
  Widget _buildTechnicianDashboard() {
    final myOrders = _stats?['technicianStats']?['myOrders'] ?? 0;
    final myRevenue = _stats?['technicianStats']?['myRevenue'] ?? 0;
    final completedThisWeek = _stats?['technicianStats']?['completedThisWeek'] ?? 0;
    
    // Schedule filtering
    final todaySchedules = _getTodaySchedules();
    final weekSchedules = _getWeekSchedules();
    
    return RefreshIndicator(
      onRefresh: _loadStats,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Personalized greeting
            _buildGreetingCard(
              greeting: 'Olá, ${_userName.split(' ')[0]}!',
              subtitle: 'Suas atividades hoje',
              info: '${todaySchedules.length} agendamentos • $completedThisWeek concluídos esta semana',
            ),
            AppSpacing.vGapLg,
            
            // Today's appointments alert
            if (todaySchedules.isNotEmpty) ...[
              _buildTodayAlert(todaySchedules),
              AppSpacing.vGapMd,
            ],
            
            // Personal metrics
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: AppSpacing.md,
              mainAxisSpacing: AppSpacing.md,
              childAspectRatio: 1.3,
              children: [
                _buildMetricCard(
                  title: 'Meus Serviços',
                  value: myOrders.toString(),
                  icon: Icons.work,
                  color: ordersColor,
                  onTap: () => _navigateToServiceOrders(),
                ),
                _buildMetricCard(
                  title: 'Minha Receita',
                  value: _formatCurrency(myRevenue),
                  icon: Icons.euro,
                  color: revenueColor,
                  isMonetary: true,
                ),
                _buildMetricCard(
                  title: 'Esta Semana',
                  value: completedThisWeek.toString(),
                  icon: Icons.calendar_today,
                  color: financialColor,
                  subtitle: 'Concluídos',
                ),
                _buildMetricCard(
                  title: 'Próximos',
                  value: _getTomorrowSchedules().length.toString(),
                  icon: Icons.schedule,
                  color: statusColor,
                  subtitle: 'Amanhã',
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => const SchedulingScreen()),
                    );
                  },
                ),
              ],
            ),
            AppSpacing.vGapLg,
            
            // Weekly schedule
            _buildWeeklySchedule(weekSchedules),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // MANAGER DASHBOARD
  // ============================================================================
  
  Widget _buildManagerDashboard() {
    return RefreshIndicator(
      onRefresh: _loadStats,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            _buildHeader(
              title: 'Euro Dent Experts',
              subtitle: 'Gestão de Clientes',
              showBrandFirst: true,
            ),
            AppSpacing.vGapLg,
            
            // Metric Cards (no financial data for managers)
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: AppSpacing.md,
              mainAxisSpacing: AppSpacing.md,
              childAspectRatio: 1.3,
              children: [
                _buildMetricCard(
                  title: 'Total de Ordens',
                  value: _stats?['totalOrders']?.toString() ?? '0',
                  icon: Icons.assignment,
                  color: ordersColor,
                  onTap: () => _navigateToServiceOrders(),
                ),
                _buildMetricCard(
                  title: 'Em Andamento',
                  value: _stats?['inProgressOrders']?.toString() ?? '0',
                  icon: Icons.hourglass_empty,
                  color: statusColor,
                  onTap: () => _navigateToServiceOrders(status: 'in_progress'),
                ),
                _buildMetricCard(
                  title: 'Concluídas',
                  value: _stats?['completedOrders']?.toString() ?? '0',
                  icon: Icons.check_circle,
                  color: financialColor,
                  subtitle: '${_calculateCompletionRate()}% de conclusão',
                  onTap: () => _navigateToServiceOrders(status: 'completed'),
                ),
                _buildMetricCard(
                  title: 'Tipos de Serviço',
                  value: _getTotalServices().toString(),
                  icon: Icons.category,
                  color: ordersColor,
                ),
              ],
            ),
            AppSpacing.vGapLg,
            
            // Service Distribution
            _buildServiceDistributionChart(),
            AppSpacing.vGapMd,
            
            // Status Distribution
            _buildStatusDistributionChart(),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // SHARED COMPONENTS
  // ============================================================================
  
  Widget _buildHeader({
    required String title,
    required String subtitle,
    bool showBrandFirst = false,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (showBrandFirst) ...[
                Text(
                  title,
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: AppColors.primary,
                  ),
                ),
                AppSpacing.vGapXs,
                Text(
                  subtitle,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.mutedForeground,
                  ),
                ),
              ] else ...[
                Text(
                  subtitle,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.mutedForeground,
                  ),
                ),
                AppSpacing.vGapXs,
                Text(
                  title,
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ],
          ),
        ),
        Row(
          children: [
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
            IconButton(
              icon: const Icon(Icons.refresh),
              onPressed: _loadStats,
              tooltip: 'Atualizar',
            ),
          ],
        ),
      ],
    );
  }
  
  Widget _buildGreetingCard({
    required String greeting,
    required String subtitle,
    required String info,
  }) {
    return Card(
      elevation: 3,
      color: AppColors.primary,
      child: Padding(
        padding: AppSpacing.paddingLg,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    greeting,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ),
                IconButton(
                  icon: Icon(
                    _hideValues ? Icons.visibility_off : Icons.visibility,
                    color: Colors.white70,
                  ),
                  onPressed: () {
                    final newValue = !_hideValues;
                    setState(() {
                      _hideValues = newValue;
                    });
                    _savePrivacyPreference(newValue);
                  },
                ),
              ],
            ),
            AppSpacing.vGapXs,
            Text(
              subtitle,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Colors.white70,
              ),
            ),
            AppSpacing.vGapSm,
            Text(
              info,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: Colors.white70,
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildMetricCard({
    required String title,
    required String value,
    required IconData icon,
    required Color color,
    String? subtitle,
    bool isMonetary = false,
    VoidCallback? onTap,
  }) {
    final displayValue = (_hideValues && isMonetary) ? '•••••' : value;
    
    return Card(
      elevation: 2,
      color: color.withOpacity(0.1),
      child: InkWell(
        onTap: onTap,
        borderRadius: AppSpacing.borderRadiusMd,
        child: Padding(
          padding: AppSpacing.paddingMd,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 36, color: color),
              AppSpacing.vGapSm,
              Text(
                displayValue,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: color.withOpacity(0.9),
                ),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              AppSpacing.vGapXs,
              Text(
                title,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Theme.of(context).textTheme.bodyLarge?.color,
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              if (subtitle != null) ...[
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: Theme.of(context).textTheme.bodyMedium?.color?.withOpacity(0.7),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildRevenueChart() {
    return Card(
      elevation: 2,
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Evolução da Receita',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Análise temporal',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.mutedForeground,
                      ),
                    ),
                  ],
                ),
                DropdownButton<String>(
                  value: _revenuePeriod,
                  items: const [
                    DropdownMenuItem(value: '7', child: Text('7d')),
                    DropdownMenuItem(value: '15', child: Text('15d')),
                    DropdownMenuItem(value: '30', child: Text('30d')),
                  ],
                  onChanged: (value) {
                    if (value != null) {
                      setState(() {
                        _revenuePeriod = value;
                      });
                      _loadRevenueData();
                    }
                  },
                ),
              ],
            ),
            AppSpacing.vGapMd,
            SizedBox(
              height: 200,
              child: _isLoadingRevenue
                  ? const Center(child: CircularProgressIndicator())
                  : _revenueData == null || _revenueData!.isEmpty
                      ? const Center(child: Text('Sem dados de receita'))
                      : LineChart(
                          LineChartData(
                            gridData: FlGridData(
                              show: true,
                              drawVerticalLine: false,
                              horizontalInterval: 1000,
                              getDrawingHorizontalLine: (value) {
                                return FlLine(
                                  color: Colors.grey[300]!,
                                  strokeWidth: 1,
                                  dashArray: [5, 5],
                                );
                              },
                            ),
                            titlesData: FlTitlesData(
                              leftTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              topTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              rightTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  getTitlesWidget: (value, meta) {
                                    final index = value.toInt();
                                    if (index >= 0 && index < _revenueData!.length) {
                                      final day = _revenueData![index]['day'];
                                      return Padding(
                                        padding: const EdgeInsets.only(top: 8.0),
                                        child: Text(
                                          day.toString(),
                                          style: const TextStyle(fontSize: 10),
                                        ),
                                      );
                                    }
                                    return const Text('');
                                  },
                                  interval: 1,
                                ),
                              ),
                            ),
                            borderData: FlBorderData(show: false),
                            minX: 0,
                            maxX: (_revenueData!.length - 1).toDouble(),
                            minY: 0,
                            lineBarsData: [
                              LineChartBarData(
                                spots: _revenueData!.asMap().entries.map((entry) {
                                  return FlSpot(
                                    entry.key.toDouble(),
                                    (entry.value['value'] ?? 0).toDouble(),
                                  );
                                }).toList(),
                                isCurved: true,
                                color: revenueColor,
                                barWidth: 3,
                                isStrokeCapRound: true,
                                dotData: FlDotData(
                                  show: true,
                                  getDotPainter: (spot, percent, barData, index) {
                                    return FlDotCirclePainter(
                                      radius: 4,
                                      color: revenueColor,
                                      strokeWidth: 2,
                                      strokeColor: Colors.white,
                                    );
                                  },
                                ),
                                belowBarData: BarAreaData(
                                  show: true,
                                  color: revenueColor.withOpacity(0.1),
                                ),
                              ),
                            ],
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildServiceDistributionChart() {
    final serviceTypes = _stats?['serviceTypes'] as Map? ?? {};
    final data = [
      {'name': 'Amassado', 'value': serviceTypes['amassado'] ?? 0, 'color': const Color(0xFF3B82F6)},
      {'name': 'Granizo', 'value': serviceTypes['granizo'] ?? 0, 'color': const Color(0xFF10B981)},
      {'name': 'Outros', 'value': serviceTypes['outros'] ?? 0, 'color': const Color(0xFFF59E0B)},
    ];
    
    final total = data.fold(0, (sum, item) => sum + (item['value'] as int));
    
    return Card(
      elevation: 2,
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Distribuição de Serviços',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            AppSpacing.vGapMd,
            if (total == 0)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32.0),
                  child: Text('Nenhum serviço registrado'),
                ),
              )
            else
              Row(
                children: [
                  Expanded(
                    flex: 2,
                    child: SizedBox(
                      height: 150,
                      child: PieChart(
                        PieChartData(
                          sections: data.where((item) => (item['value'] as int) > 0).map((item) {
                            final value = item['value'] as int;
                            final percentage = (value / total * 100).toStringAsFixed(0);
                            return PieChartSectionData(
                              value: value.toDouble(),
                              title: '$percentage%',
                              color: item['color'] as Color,
                              radius: 50,
                              titleStyle: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                                color: Colors.white,
                              ),
                            );
                          }).toList(),
                          sectionsSpace: 2,
                          centerSpaceRadius: 30,
                        ),
                      ),
                    ),
                  ),
                  AppSpacing.hGapMd,
                  Expanded(
                    flex: 1,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: data.map((item) {
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            children: [
                              Container(
                                width: 12,
                                height: 12,
                                decoration: BoxDecoration(
                                  color: item['color'] as Color,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item['name'] as String,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                    Text(
                                      '${item['value']}',
                                      style: TextStyle(
                                        fontSize: 10,
                                        color: Colors.grey[600],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildStatusDistributionChart() {
    final statusData = _stats?['serviceOrdersByStatus'] as Map? ?? {};
    
    final Map<String, String> statusLabels = {
      'in_progress': 'Em Andamento',
      'completed': 'Concluídas',
      'pending_approval': 'Aguardando',
      'approved': 'Aprovadas',
      'invoiced': 'Faturadas',
      'paid': 'Pagas',
    };
    
    final Map<String, Color> statusColors = {
      'in_progress': const Color(0xFF3B82F6),
      'completed': const Color(0xFF10B981),
      'pending_approval': const Color(0xFFF59E0B),
      'approved': const Color(0xFF8B5CF6),
      'invoiced': const Color(0xFF06B6D4),
      'paid': const Color(0xFF10B981),
    };
    
    final activeStatuses = statusData.entries
        .where((entry) => entry.key != 'open' && entry.value > 0)
        .toList();
    
    if (activeStatuses.isEmpty) {
      return Card(
        elevation: 2,
        child: Padding(
          padding: AppSpacing.paddingMd,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Status das Ordens',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              AppSpacing.vGapMd,
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32.0),
                  child: Text('Nenhuma ordem de serviço'),
                ),
              ),
            ],
          ),
        ),
      );
    }
    
    final maxValue = activeStatuses.map((e) => e.value as int).reduce((a, b) => a > b ? a : b).toDouble();
    
    return Card(
      elevation: 2,
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Status das Ordens',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            AppSpacing.vGapMd,
            SizedBox(
              height: 200,
              child: BarChart(
                BarChartData(
                  alignment: BarChartAlignment.spaceAround,
                  maxY: maxValue * 1.2,
                  barGroups: activeStatuses.asMap().entries.map((entry) {
                    final index = entry.key;
                    final status = entry.value.key;
                    final count = entry.value.value as int;
                    final color = statusColors[status] ?? Colors.grey;
                    
                    return BarChartGroupData(
                      x: index,
                      barRods: [
                        BarChartRodData(
                          toY: count.toDouble(),
                          color: color,
                          width: 30,
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
                        ),
                      ],
                    );
                  }).toList(),
                  titlesData: FlTitlesData(
                    leftTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    topTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    rightTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    bottomTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        getTitlesWidget: (value, meta) {
                          final index = value.toInt();
                          if (index >= 0 && index < activeStatuses.length) {
                            final status = activeStatuses[index].key;
                            final label = statusLabels[status] ?? status;
                            return Padding(
                              padding: const EdgeInsets.only(top: 8.0),
                              child: Text(
                                label,
                                style: const TextStyle(fontSize: 10),
                                textAlign: TextAlign.center,
                              ),
                            );
                          }
                          return const Text('');
                        },
                      ),
                    ),
                  ),
                  gridData: FlGridData(
                    show: true,
                    drawVerticalLine: false,
                    horizontalInterval: maxValue / 5,
                    getDrawingHorizontalLine: (value) {
                      return FlLine(
                        color: Colors.grey[300]!,
                        strokeWidth: 1,
                        dashArray: [5, 5],
                      );
                    },
                  ),
                  borderData: FlBorderData(show: false),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
  
  Widget _buildTodayAlert(List<dynamic> schedules) {
    return Card(
      elevation: 2,
      color: ordersColor.withOpacity(0.1),
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.alarm, color: ordersColor),
                AppSpacing.hGapSm,
                Text(
                  'Agendamentos de Hoje',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: ordersColor,
                  ),
                ),
              ],
            ),
            AppSpacing.vGapSm,
            ...schedules.take(3).map((schedule) {
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: statusColor.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        _getPeriodLabel(schedule['period']),
                        style: TextStyle(
                          fontSize: 10,
                          color: statusColor,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    AppSpacing.hGapSm,
                    Expanded(
                      child: Text(
                        '${schedule['client']?['name'] ?? 'Cliente'} - ${schedule['client']?['location'] ?? 'Local'}',
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ],
        ),
      ),
    );
  }
  
  Widget _buildWeeklySchedule(List<dynamic> schedules) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: AppSpacing.paddingMd,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.calendar_today, color: AppColors.primary),
                AppSpacing.hGapSm,
                Text(
                  'Minha Agenda Semanal',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            AppSpacing.vGapMd,
            if (schedules.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32.0),
                  child: Text('Nenhum agendamento esta semana'),
                ),
              )
            else
              ...schedules.map((schedule) {
                final scheduleDate = DateTime.parse(schedule['date']);
                final isToday = _isToday(scheduleDate);
                
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: AppSpacing.paddingMd,
                  decoration: BoxDecoration(
                    color: isToday ? ordersColor.withOpacity(0.1) : Colors.grey[100],
                    borderRadius: AppSpacing.borderRadiusMd,
                    border: Border.all(
                      color: isToday ? ordersColor : Colors.grey[300]!,
                      width: isToday ? 2 : 1,
                    ),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: isToday ? ordersColor : Colors.grey[400],
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              _getWeekday(scheduleDate),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 10,
                              ),
                            ),
                            Text(
                              scheduleDate.day.toString(),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                      AppSpacing.hGapMd,
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              schedule['client']?['name'] ?? 'Cliente não definido',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 14,
                              ),
                            ),
                            Text(
                              '${schedule['client']?['location'] ?? 'Local'} • ${schedule['serviceType'] ?? 'Serviço'}',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: isToday ? ordersColor.withOpacity(0.2) : Colors.grey[300],
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          _getPeriodLabel(schedule['period']),
                          style: TextStyle(
                            fontSize: 10,
                            color: isToday ? ordersColor : Colors.grey[700],
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================
  
  String _formatCurrency(dynamic value) {
    if (value == null) return '€0,00';
    
    final numValue = value is num ? value : num.tryParse(value.toString()) ?? 0;
    
    return '€${numValue.toStringAsFixed(2).replaceAll('.', ',')}';
  }
  
  int _calculateCompletionRate() {
    final total = _stats?['totalOrders'] ?? 0;
    final completed = _stats?['completedOrders'] ?? 0;
    
    if (total == 0) return 0;
    
    return ((completed / total) * 100).round();
  }
  
  int _getTotalServices() {
    final serviceTypes = _stats?['serviceTypes'] as Map? ?? {};
    return (serviceTypes['amassado'] ?? 0) + 
           (serviceTypes['granizo'] ?? 0) + 
           (serviceTypes['outros'] ?? 0);
  }
  
  List<dynamic> _getTodaySchedules() {
    if (_schedules == null) return [];
    final today = DateTime.now();
    return _schedules!.where((s) {
      final scheduleDate = DateTime.parse(s['date']);
      return scheduleDate.year == today.year &&
             scheduleDate.month == today.month &&
             scheduleDate.day == today.day;
    }).toList();
  }
  
  List<dynamic> _getTomorrowSchedules() {
    if (_schedules == null) return [];
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    return _schedules!.where((s) {
      final scheduleDate = DateTime.parse(s['date']);
      return scheduleDate.year == tomorrow.year &&
             scheduleDate.month == tomorrow.month &&
             scheduleDate.day == tomorrow.day;
    }).toList();
  }
  
  List<dynamic> _getWeekSchedules() {
    if (_schedules == null) return [];
    final now = DateTime.now();
    final startOfWeek = now.subtract(Duration(days: now.weekday % 7));
    final endOfWeek = startOfWeek.add(const Duration(days: 6));
    
    return _schedules!.where((s) {
      final scheduleDate = DateTime.parse(s['date']);
      return scheduleDate.isAfter(startOfWeek.subtract(const Duration(days: 1))) &&
             scheduleDate.isBefore(endOfWeek.add(const Duration(days: 1)));
    }).toList();
  }
  
  bool _isToday(DateTime date) {
    final today = DateTime.now();
    return date.year == today.year &&
           date.month == today.month &&
           date.day == today.day;
  }
  
  String _getWeekday(DateTime date) {
    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return weekdays[date.weekday % 7];
  }
  
  String _getPeriodLabel(String? period) {
    switch (period) {
      case 'morning':
        return 'Manhã';
      case 'afternoon':
        return 'Tarde';
      case 'full_day':
        return 'Dia Inteiro';
      default:
        return period ?? '';
    }
  }
}
