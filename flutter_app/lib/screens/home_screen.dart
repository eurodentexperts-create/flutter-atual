import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import 'dashboard_screen.dart';
import 'clients_screen.dart';
import 'service_orders_screen.dart';
import 'budgets_screen.dart';
import 'scheduling_screen.dart';
import 'financial_module_screen.dart';
import 'reports_module_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _selectedIndex = 0;

  // Módulos principais
  final List<Widget> _mainScreens = [
    const DashboardScreen(),
    const ProducaoModule(),
    const FinancialModuleScreen(),
    const ReportsModuleScreen(),
    const SettingsModule(),
  ];

  void _onItemTapped(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  Future<void> _handleLogout() async {
    final l = AppLocalizations.of(context)!;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l.logoutDialogTitle),
        content: Text(l.logoutDialogMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(l.logoutDialogCancel),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pop(true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: Text(l.logoutDialogConfirm),
          ),
        ],
      ),
    );

    if (confirm == true && mounted) {
      await context.read<AuthProvider>().logout();
      if (!mounted) return;
      Navigator.of(context).pushReplacementNamed('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final l = AppLocalizations.of(context)!;
    
    return Scaffold(
      appBar: AppBar(
        title: Text(l.appName),
        actions: [
          IconButton(
            icon: CircleAvatar(
              radius: 18,
              backgroundColor: Theme.of(context).colorScheme.primaryContainer,
              child: Text(
                user?.name.substring(0, 1).toUpperCase() ?? 'U',
                style: TextStyle(
                  fontSize: 16,
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            onPressed: () => _handleLogout(),
            tooltip: l.logoutDialogTitle,
            iconSize: 36,
            padding: const EdgeInsets.all(6),
          ),
        ],
      ),
      body: IndexedStack(
        index: _selectedIndex,
        children: _mainScreens,
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Theme.of(context).colorScheme.primary,
        unselectedItemColor: Colors.grey,
        items: [
          BottomNavigationBarItem(
            icon: const Icon(Icons.home),
            label: l.navHome,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.build),
            label: l.navProduction,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.attach_money),
            label: l.navFinancial,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.bar_chart),
            label: l.navReports,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.settings),
            label: l.navSettings,
          ),
        ],
      ),
    );
  }

}

// MÓDULO PRODUÇÃO - Com sub-navegação
class ProducaoModule extends StatefulWidget {
  const ProducaoModule({super.key});

  @override
  State<ProducaoModule> createState() => _ProducaoModuleState();
}

class _ProducaoModuleState extends State<ProducaoModule> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    
    return Column(
      children: [
        Material(
          color: Theme.of(context).colorScheme.surface,
          elevation: 1,
          child: TabBar(
            controller: _tabController,
            isScrollable: true,
            labelColor: Theme.of(context).colorScheme.primary,
            tabs: [
              Tab(icon: const Icon(Icons.people), text: l.navProductionClients),
              Tab(icon: const Icon(Icons.build), text: l.navProductionServices),
              Tab(icon: const Icon(Icons.description), text: l.navProductionBudgets),
              Tab(icon: const Icon(Icons.calendar_month), text: l.navProductionScheduling),
            ],
          ),
        ),
        Expanded(
          child: TabBarView(
        controller: _tabController,
        children: const [
          ClientsScreen(),
          ServiceOrdersScreen(),
          BudgetsScreen(),
          SchedulingScreen(),
          ],
          ),
        ),
      ],
    );
  }
}

// MÓDULO SETTINGS
class SettingsModule extends StatelessWidget {
  const SettingsModule({super.key});

  @override
  Widget build(BuildContext context) {
    return const SettingsScreen();
  }
}
