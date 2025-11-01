import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../theme/app_colors.dart';
import 'analytics_dashboard_screen.dart';
import 'detailed_reports_screen.dart';
import 'audit_trail_screen.dart';

class ReportsModuleScreen extends StatefulWidget {
  const ReportsModuleScreen({super.key});

  @override
  State<ReportsModuleScreen> createState() => _ReportsModuleScreenState();
}

class _ReportsModuleScreenState extends State<ReportsModuleScreen> {
  int _selectedIndex = 0;
  bool _isAdmin = false;

  @override
  void initState() {
    super.initState();
    _checkUserRole();
  }

  void _checkUserRole() {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final user = authProvider.user;
    
    setState(() {
      _isAdmin = user?.isAdmin ?? false;
    });
  }

  void _onMenuItemSelected(int index) {
    setState(() {
      _selectedIndex = index;
    });
    Navigator.of(context).pop();
  }

  Widget _buildDrawer() {
    final loc = AppLocalizations.of(context)!;

    return Drawer(
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(16, 48, 16, 24),
            decoration: BoxDecoration(
              color: AppColors.primary,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.menu_book,
                  size: 40,
                  color: AppColors.primaryForeground,
                ),
                const SizedBox(height: 12),
                Text(
                  loc.reportsNavigation ?? 'Navegação',
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primaryForeground,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  loc.reports ?? 'Relatórios',
                  style: TextStyle(
                    fontSize: 14,
                    color: AppColors.primaryForeground.withOpacity(0.8),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: EdgeInsets.zero,
              children: [
                ListTile(
                  leading: Icon(
                    Icons.analytics_outlined,
                    color: _selectedIndex == 0 ? AppColors.primary : null,
                  ),
                  title: Text(
                    loc.reportsAnalytics ?? 'Analytics',
                    style: TextStyle(
                      fontWeight: _selectedIndex == 0 ? FontWeight.bold : FontWeight.normal,
                    ),
                  ),
                  selected: _selectedIndex == 0,
                  selectedTileColor: AppColors.primary.withOpacity(0.1),
                  onTap: () => _onMenuItemSelected(0),
                ),
                ListTile(
                  leading: Icon(
                    Icons.summarize_outlined,
                    color: _selectedIndex == 1 ? AppColors.primary : null,
                  ),
                  title: Text(
                    loc.reportsDetailed ?? 'Detalhado',
                    style: TextStyle(
                      fontWeight: _selectedIndex == 1 ? FontWeight.bold : FontWeight.normal,
                    ),
                  ),
                  selected: _selectedIndex == 1,
                  selectedTileColor: AppColors.primary.withOpacity(0.1),
                  onTap: () => _onMenuItemSelected(1),
                ),
                if (_isAdmin)
                  ListTile(
                    leading: Icon(
                      Icons.history_outlined,
                      color: _selectedIndex == 2 ? AppColors.primary : null,
                    ),
                    title: Text(
                      loc.reportsAudit ?? 'Auditoria',
                      style: TextStyle(
                        fontWeight: _selectedIndex == 2 ? FontWeight.bold : FontWeight.normal,
                      ),
                    ),
                    selected: _selectedIndex == 2,
                    selectedTileColor: AppColors.primary.withOpacity(0.1),
                    onTap: () => _onMenuItemSelected(2),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Scaffold(
      drawer: _buildDrawer(),
      body: NestedScrollView(
        headerSliverBuilder: (context, innerBoxIsScrolled) => [
          SliverAppBar(
            floating: true,
            snap: true,
            pinned: false,
            title: Text(
              loc.reports,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            toolbarHeight: 48,
            backgroundColor: AppColors.primary,
            foregroundColor: AppColors.primaryForeground,
            elevation: 2,
          ),
        ],
        body: IndexedStack(
          index: _selectedIndex,
          children: [
            const AnalyticsDashboardScreen(),
            const DetailedReportsScreen(),
            if (_isAdmin)
              const AuditTrailScreen(),
          ],
        ),
      ),
    );
  }
}
