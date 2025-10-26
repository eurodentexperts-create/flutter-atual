import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../theme/app_colors.dart';
import '../utils/app_localizations.dart';
import 'analytics_dashboard_screen.dart';
import 'detailed_reports_screen.dart';
import 'audit_trail_screen.dart';

class ReportsModuleScreen extends StatefulWidget {
  const ReportsModuleScreen({super.key});

  @override
  State<ReportsModuleScreen> createState() => _ReportsModuleScreenState();
}

class _ReportsModuleScreenState extends State<ReportsModuleScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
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

    final tabCount = _isAdmin ? 3 : 2;
    _tabController = TabController(length: tabCount, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(
        title: Text(loc.translate('reports')),
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.primaryForeground,
        elevation: 0,
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppColors.primaryForeground,
          labelColor: AppColors.primaryForeground,
          unselectedLabelColor: AppColors.primaryForeground.withOpacity(0.7),
          tabs: [
            Tab(
              icon: const Icon(Icons.analytics),
              text: loc.translate('reports_analytics'),
            ),
            Tab(
              icon: const Icon(Icons.summarize),
              text: loc.translate('reports_detailed'),
            ),
            if (_isAdmin)
              Tab(
                icon: const Icon(Icons.history),
                text: loc.translate('reports_audit'),
              ),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          const AnalyticsDashboardScreen(),
          const DetailedReportsScreen(),
          if (_isAdmin)
            const AuditTrailScreen(),
        ],
      ),
    );
  }
}
