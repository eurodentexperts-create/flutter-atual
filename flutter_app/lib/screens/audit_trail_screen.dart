import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../models/audit_log.dart';
import '../models/user.dart';
import '../services/reports_service.dart';
import '../services/api_service.dart';
import '../providers/auth_provider.dart';
import '../theme/app_colors.dart';
import '../utils/app_localizations.dart';

class AuditTrailScreen extends StatefulWidget {
  const AuditTrailScreen({Key? key}) : super(key: key);

  @override
  State<AuditTrailScreen> createState() => _AuditTrailScreenState();
}

class _AuditTrailScreenState extends State<AuditTrailScreen> {
  final ReportsService _reportsService = ReportsService();
  
  // Data
  AuditSummary? _auditSummary;
  List<AuditLog> _auditLogs = [];
  List<User> _users = [];
  
  // Loading/Error states
  bool _isLoadingSummary = true;
  bool _isLoadingLogs = true;
  String? _summaryError;
  String? _logsError;
  
  // Filters
  String? _selectedEntityType;
  String? _selectedAction;
  int? _selectedUserId;
  bool _showCriticalOnly = false;
  
  // Pagination
  int _currentPage = 0;
  final int _itemsPerPage = 20;
  int _totalLogs = 0;
  
  // Expanded state for timeline cards
  Set<int> _expandedCards = {};

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    await Future.wait([
      _fetchAuditSummary(),
      _fetchAuditLogs(),
      _fetchUsers(),
    ]);
  }

  Future<void> _fetchAuditSummary() async {
    setState(() {
      _isLoadingSummary = true;
      _summaryError = null;
    });

    try {
      final summary = await _reportsService.fetchAuditSummary();
      setState(() {
        _auditSummary = summary;
        _isLoadingSummary = false;
      });
    } catch (e) {
      setState(() {
        _summaryError = e.toString();
        _isLoadingSummary = false;
      });
    }
  }

  Future<void> _fetchAuditLogs() async {
    setState(() {
      _isLoadingLogs = true;
      _logsError = null;
    });

    try {
      final logPage = await _reportsService.fetchAuditLogs(
        limit: _itemsPerPage,
        offset: _currentPage * _itemsPerPage,
        entityType: _selectedEntityType,
        action: _selectedAction,
        userId: _selectedUserId,
        critical: _showCriticalOnly ? true : null,
      );
      
      setState(() {
        _auditLogs = logPage.logs;
        _totalLogs = logPage.total;
        _isLoadingLogs = false;
      });
    } catch (e) {
      setState(() {
        _logsError = e.toString();
        _isLoadingLogs = false;
      });
    }
  }

  Future<void> _fetchUsers() async {
    try {
      final response = await ApiService.get('/api/users');
      final data = ApiService.handleResponse(response);
      final list = ApiService.extractList(data);
      
      setState(() {
        _users = list.map((item) => User.fromJson(item as Map<String, dynamic>)).toList();
      });
    } catch (e) {
      // Silently fail - users filter is optional
    }
  }

  void _applyFilters() {
    setState(() {
      _currentPage = 0;
    });
    _fetchAuditLogs();
  }

  void _clearFilters() {
    setState(() {
      _selectedEntityType = null;
      _selectedAction = null;
      _selectedUserId = null;
      _showCriticalOnly = false;
      _currentPage = 0;
    });
    _fetchAuditLogs();
  }

  void _goToNextPage() {
    if ((_currentPage + 1) * _itemsPerPage < _totalLogs) {
      setState(() {
        _currentPage++;
      });
      _fetchAuditLogs();
    }
  }

  void _goToPreviousPage() {
    if (_currentPage > 0) {
      setState(() {
        _currentPage--;
      });
      _fetchAuditLogs();
    }
  }

  Color _getActionColor(String action) {
    switch (action.toLowerCase()) {
      case 'created':
        return AppColors.success;
      case 'updated':
        return Colors.blue;
      case 'deleted':
        return AppColors.destructive;
      case 'login':
      case 'logout':
        return Colors.deepPurple;
      case 'approved':
        return AppColors.statusApproved;
      case 'rejected':
        return Colors.orange;
      case 'status changed':
        return Colors.teal;
      default:
        return AppColors.mutedForeground;
    }
  }

  IconData _getEntityIcon(String entityType) {
    switch (entityType.toLowerCase().replaceAll(' ', '_')) {
      case 'service_order':
        return Icons.build_circle;
      case 'budget':
        return Icons.receipt_long;
      case 'client':
        return Icons.business;
      case 'user':
        return Icons.person;
      case 'payment_request':
        return Icons.payment;
      case 'financial_record':
        return Icons.account_balance_wallet;
      case 'system':
        return Icons.settings;
      default:
        return Icons.description;
    }
  }

  IconData _getActionIcon(String action) {
    switch (action.toLowerCase()) {
      case 'created':
        return Icons.add_circle;
      case 'updated':
        return Icons.edit;
      case 'deleted':
        return Icons.delete;
      case 'login':
        return Icons.login;
      case 'logout':
        return Icons.logout;
      case 'approved':
        return Icons.check_circle;
      case 'rejected':
        return Icons.cancel;
      case 'status changed':
        return Icons.sync;
      default:
        return Icons.info;
    }
  }

  String _getEntityTypeTranslation(BuildContext context, String entityType) {
    final loc = AppLocalizations.of(context)!;
    final key = 'entity_${entityType.toLowerCase().replaceAll(' ', '_')}';
    return loc.translate(key) ?? entityType;
  }

  String _getActionTypeTranslation(BuildContext context, String action) {
    final loc = AppLocalizations.of(context)!;
    final key = 'action_${action.toLowerCase().replaceAll(' ', '_')}';
    return loc.translate(key) ?? action;
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final user = authProvider.user;
    final loc = AppLocalizations.of(context)!;

    // Admin access check
    if (user == null || !user.isAdmin) {
      return Scaffold(
        appBar: AppBar(
          title: Text(loc.translate('reports_audit') ?? 'Trilha de Auditoria'),
          backgroundColor: AppColors.primary,
          foregroundColor: AppColors.primaryForeground,
        ),
        body: Center(
          child: Card(
            margin: const EdgeInsets.all(24),
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.lock,
                    size: 64,
                    color: AppColors.destructive,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    loc.translate('access_denied') ?? 'Acesso Negado',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    loc.translate('admin_access_required') ?? 
                    'Somente administradores podem acessar a trilha de auditoria',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppColors.mutedForeground,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(
          loc.translate('reports_audit') ?? 'Trilha de Auditoria',
          style: const TextStyle(fontSize: 18),
        ),
        toolbarHeight: 56,
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.primaryForeground,
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Statistics Cards
                _buildStatisticsCards(context, loc),
                const SizedBox(height: 24),
                
                // Filters
                _buildFiltersSection(context, loc),
                const SizedBox(height: 24),
                
                // Timeline
                _buildTimelineSection(context, loc),
                const SizedBox(height: 16),
                
                // Pagination
                _buildPagination(context, loc),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildStatisticsCards(BuildContext context, AppLocalizations loc) {
    if (_isLoadingSummary) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_summaryError != null) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Icon(Icons.error, color: AppColors.destructive, size: 48),
              const SizedBox(height: 8),
              Text(
                loc.translate('error_loading') ?? 'Erro ao carregar',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              ElevatedButton(
                onPressed: _fetchAuditSummary,
                child: Text(loc.translate('try_again') ?? 'Tentar Novamente'),
              ),
            ],
          ),
        ),
      );
    }

    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      mainAxisSpacing: 16,
      crossAxisSpacing: 16,
      childAspectRatio: 1.5,
      children: [
        _buildStatCard(
          context,
          loc.translate('total_logs') ?? 'Total de Logs',
          _auditSummary?.totalLogs.toString() ?? '0',
          Icons.list_alt,
          AppColors.primary,
        ),
        _buildStatCard(
          context,
          loc.translate('today_logs') ?? 'Logs de Hoje',
          _auditSummary?.todayLogs.toString() ?? '0',
          Icons.today,
          AppColors.chart2,
        ),
        _buildStatCard(
          context,
          loc.translate('week_logs') ?? 'Logs da Semana',
          _auditSummary?.weekLogs.toString() ?? '0',
          Icons.date_range,
          AppColors.chart5,
        ),
        _buildStatCard(
          context,
          loc.translate('critical_actions') ?? 'Ações Críticas',
          _auditSummary?.criticalActions.toString() ?? '0',
          Icons.warning,
          AppColors.destructive,
        ),
      ],
    );
  }

  Widget _buildStatCard(
    BuildContext context,
    String title,
    String value,
    IconData icon,
    Color color,
  ) {
    return Card(
      elevation: 3,
      shadowColor: color.withOpacity(0.2),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: color.withOpacity(0.2), width: 1),
      ),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              color.withOpacity(0.08),
              Colors.white,
            ],
          ),
        ),
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: TextStyle(
                      fontSize: 11,
                      color: AppColors.mutedForeground,
                      fontWeight: FontWeight.w500,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(icon, color: color, size: 20),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.bold,
                color: color,
                letterSpacing: -0.5,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFiltersSection(BuildContext context, AppLocalizations loc) {
    return Card(
      child: ExpansionTile(
        leading: const Icon(Icons.filter_list),
        title: Text(
          loc.translate('filters') ?? 'Filtros',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Entity Type Filter
                Text(
                  loc.translate('entity_type') ?? 'Tipo de Entidade',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _buildFilterChip(
                      context,
                      loc.translate('entity_service_order') ?? 'Ordem de Serviço',
                      'Service Order',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_budget') ?? 'Orçamento',
                      'Budget',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_client') ?? 'Cliente',
                      'Client',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_user') ?? 'Usuário',
                      'User',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_payment_request') ?? 'Solicitação de Pagamento',
                      'Payment Request',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_financial_record') ?? 'Registro Financeiro',
                      'Financial Record',
                    ),
                    _buildFilterChip(
                      context,
                      loc.translate('entity_system') ?? 'Sistema',
                      'System',
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                
                // Action Type Filter
                Text(
                  loc.translate('action_type') ?? 'Tipo de Ação',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _buildActionFilterChip(context, loc.translate('action_created') ?? 'Criado', 'Created'),
                    _buildActionFilterChip(context, loc.translate('action_updated') ?? 'Atualizado', 'Updated'),
                    _buildActionFilterChip(context, loc.translate('action_deleted') ?? 'Excluído', 'Deleted'),
                    _buildActionFilterChip(context, loc.translate('action_status_changed') ?? 'Status Alterado', 'Status Changed'),
                    _buildActionFilterChip(context, loc.translate('action_approved') ?? 'Aprovado', 'Approved'),
                    _buildActionFilterChip(context, loc.translate('action_rejected') ?? 'Rejeitado', 'Rejected'),
                    _buildActionFilterChip(context, loc.translate('action_login') ?? 'Login', 'Login'),
                    _buildActionFilterChip(context, loc.translate('action_logout') ?? 'Logout', 'Logout'),
                  ],
                ),
                const SizedBox(height: 16),
                
                // User Filter
                Text(
                  loc.translate('user_filter') ?? 'Filtrar por Usuário',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                DropdownButtonFormField<int>(
                  value: _selectedUserId,
                  decoration: InputDecoration(
                    hintText: loc.translate('all') ?? 'Todos',
                    border: const OutlineInputBorder(),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  ),
                  items: [
                    DropdownMenuItem<int>(
                      value: null,
                      child: Text(loc.translate('all') ?? 'Todos'),
                    ),
                    ..._users.map((user) => DropdownMenuItem<int>(
                      value: user.id,
                      child: Text(user.name),
                    )),
                  ],
                  onChanged: (value) {
                    setState(() {
                      _selectedUserId = value;
                    });
                  },
                ),
                const SizedBox(height: 16),
                
                // Critical Only
                SwitchListTile(
                  title: Text(loc.translate('show_critical_only') ?? 'Somente Críticos'),
                  value: _showCriticalOnly,
                  onChanged: (value) {
                    setState(() {
                      _showCriticalOnly = value;
                    });
                  },
                  activeColor: AppColors.destructive,
                ),
                const SizedBox(height: 16),
                
                // Action Buttons
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: _applyFilters,
                        icon: const Icon(Icons.check),
                        label: Text(loc.translate('apply_filters') ?? 'Aplicar Filtros'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          foregroundColor: AppColors.primaryForeground,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _clearFilters,
                        icon: const Icon(Icons.clear),
                        label: Text(loc.translate('clear_filters') ?? 'Limpar'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip(BuildContext context, String label, String value) {
    final isSelected = _selectedEntityType == value;
    return FilterChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (selected) {
        setState(() {
          _selectedEntityType = selected ? value : null;
        });
      },
      selectedColor: AppColors.primary.withOpacity(0.2),
      checkmarkColor: AppColors.primary,
    );
  }

  Widget _buildActionFilterChip(BuildContext context, String label, String value) {
    final isSelected = _selectedAction == value;
    return FilterChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (selected) {
        setState(() {
          _selectedAction = selected ? value : null;
        });
      },
      selectedColor: AppColors.primary.withOpacity(0.2),
      checkmarkColor: AppColors.primary,
    );
  }

  Widget _buildTimelineSection(BuildContext context, AppLocalizations loc) {
    if (_isLoadingLogs) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: CircularProgressIndicator(),
        ),
      );
    }

    if (_logsError != null) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Icon(Icons.error, color: AppColors.destructive, size: 48),
              const SizedBox(height: 8),
              Text(
                loc.translate('error_loading') ?? 'Erro ao carregar',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              ElevatedButton(
                onPressed: _fetchAuditLogs,
                child: Text(loc.translate('try_again') ?? 'Tentar Novamente'),
              ),
            ],
          ),
        ),
      );
    }

    if (_auditLogs.isEmpty) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Center(
            child: Column(
              children: [
                Icon(
                  Icons.history,
                  size: 64,
                  color: AppColors.mutedForeground,
                ),
                const SizedBox(height: 16),
                Text(
                  loc.translate('no_audit_logs') ?? 'Nenhum log disponível',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppColors.mutedForeground,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          loc.translate('audit_timeline') ?? 'Linha do Tempo',
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 16),
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: _auditLogs.length,
          itemBuilder: (context, index) {
            return _buildTimelineItem(context, loc, _auditLogs[index], index);
          },
        ),
      ],
    );
  }

  Widget _buildTimelineItem(
    BuildContext context,
    AppLocalizations loc,
    AuditLog log,
    int index,
  ) {
    final isExpanded = _expandedCards.contains(log.id);
    final actionColor = _getActionColor(log.action);
    final actionIcon = _getActionIcon(log.action);
    final entityIcon = _getEntityIcon(log.entityType);
    final dateFormat = DateFormat('dd/MM/yyyy HH:mm');
    
    // Determine if this is a critical action
    final isCritical = log.action.toLowerCase() == 'deleted' || 
                       log.action.toLowerCase() == 'rejected';

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Timeline indicator
          Column(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: actionColor,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: actionColor.withOpacity(0.3),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Icon(
                  actionIcon,
                  color: Colors.white,
                  size: 22,
                ),
              ),
              if (index < _auditLogs.length - 1)
                Expanded(
                  child: Container(
                    width: 3,
                    margin: const EdgeInsets.symmetric(vertical: 4),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          actionColor.withOpacity(0.5),
                          AppColors.border,
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(width: 14),
          
          // Timeline content
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Card(
                elevation: 3,
                shadowColor: actionColor.withOpacity(0.1),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(
                    color: actionColor.withOpacity(0.2),
                    width: 1,
                  ),
                ),
                child: InkWell(
                  onTap: () {
                    setState(() {
                      if (isExpanded) {
                        _expandedCards.remove(log.id);
                      } else {
                        _expandedCards.add(log.id);
                      }
                    });
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Header
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: actionColor.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Icon(
                                entityIcon,
                                color: actionColor,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Flexible(
                                        child: Text(
                                          _getEntityTypeTranslation(context, log.entityType),
                                          style: const TextStyle(
                                            fontWeight: FontWeight.bold,
                                            fontSize: 15,
                                          ),
                                        ),
                                      ),
                                      if (isCritical) ...[
                                        const SizedBox(width: 6),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 6,
                                            vertical: 2,
                                          ),
                                          decoration: BoxDecoration(
                                            color: AppColors.destructive,
                                            borderRadius: BorderRadius.circular(4),
                                            boxShadow: [
                                              BoxShadow(
                                                color: AppColors.destructive.withOpacity(0.3),
                                                blurRadius: 4,
                                                offset: const Offset(0, 2),
                                              ),
                                            ],
                                          ),
                                          child: Text(
                                            loc.translate('critical') ?? 'CRÍTICO',
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 9,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: actionColor.withOpacity(0.15),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(
                                      _getActionTypeTranslation(context, log.action),
                                      style: TextStyle(
                                        color: actionColor,
                                        fontWeight: FontWeight.bold,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Icon(
                              isExpanded
                                  ? Icons.keyboard_arrow_up
                                  : Icons.keyboard_arrow_down,
                              color: AppColors.mutedForeground,
                              size: 22,
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        
                        // Info
                        _buildInfoRow(
                          Icons.person,
                          log.userName ?? loc.translate('unknown') ?? 'Desconhecido',
                        ),
                        const SizedBox(height: 4),
                        _buildInfoRow(
                          Icons.access_time,
                          dateFormat.format(log.createdAt),
                        ),
                        const SizedBox(height: 4),
                        _buildInfoRow(
                          Icons.tag,
                          '${loc.translate('entity_id') ?? 'ID'}: ${log.entityId}',
                        ),
                        
                        // Description
                        if (log.description.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: AppColors.muted.withOpacity(0.3),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              log.description,
                              style: TextStyle(
                                color: AppColors.mutedForeground,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ],
                        
                        // Expanded content
                        if (isExpanded) ...[
                          const Divider(height: 24),
                          _buildExpandedContent(context, loc, log),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 16, color: AppColors.mutedForeground),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: TextStyle(
              fontSize: 13,
              color: AppColors.mutedForeground,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildExpandedContent(
    BuildContext context,
    AppLocalizations loc,
    AuditLog log,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // User details
        if (log.userRole != null) ...[
          Text(
            loc.translate('user_details') ?? 'Detalhes do Usuário',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Text('${loc.translate('role') ?? 'Função'}: ${log.userRole}'),
          if (log.ipAddress != null)
            Text('IP: ${log.ipAddress}'),
          const SizedBox(height: 16),
        ],
        
        // Changes
        if (log.changes != null && log.changes!.isNotEmpty) ...[
          Text(
            loc.translate('changes') ?? 'Alterações',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.secondary,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.border),
            ),
            child: Text(
              _prettifyJson(log.changes!),
              style: const TextStyle(
                fontFamily: 'monospace',
                fontSize: 12,
              ),
            ),
          ),
          const SizedBox(height: 16),
        ],
        
        // Metadata
        if (log.metadata != null && log.metadata!.isNotEmpty) ...[
          Text(
            loc.translate('metadata') ?? 'Metadados',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.secondary,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.border),
            ),
            child: Text(
              _prettifyJson(log.metadata!),
              style: const TextStyle(
                fontFamily: 'monospace',
                fontSize: 12,
              ),
            ),
          ),
        ],
      ],
    );
  }

  String _prettifyJson(String jsonString) {
    try {
      final decoded = json.decode(jsonString);
      const encoder = JsonEncoder.withIndent('  ');
      return encoder.convert(decoded);
    } catch (e) {
      return jsonString;
    }
  }

  Widget _buildPagination(BuildContext context, AppLocalizations loc) {
    if (_auditLogs.isEmpty) return const SizedBox.shrink();
    
    final totalPages = (_totalLogs / _itemsPerPage).ceil();
    final currentPageDisplay = _currentPage + 1;
    
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            // Previous button
            ElevatedButton.icon(
              onPressed: _currentPage > 0 ? _goToPreviousPage : null,
              icon: const Icon(Icons.chevron_left),
              label: Text(loc.translate('previous') ?? 'Anterior'),
            ),
            
            // Page indicator
            Text(
              '${loc.translate('page') ?? 'Página'} $currentPageDisplay ${loc.translate('of') ?? 'de'} $totalPages',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            
            // Next button
            ElevatedButton.icon(
              onPressed: currentPageDisplay < totalPages ? _goToNextPage : null,
              icon: const Icon(Icons.chevron_right),
              label: Text(loc.translate('next') ?? 'Próximo'),
            ),
          ],
        ),
      ),
    );
  }
}
