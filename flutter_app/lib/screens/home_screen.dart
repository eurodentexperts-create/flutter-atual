import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import 'dashboard_screen.dart';
import 'clients_screen.dart';
import 'service_orders_screen.dart';
import 'budgets_screen.dart';
import 'scheduling_screen.dart';
import 'invoices_screen.dart';
import 'financial_screen.dart';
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
    const FinanceiroModule(),
    const RelatoriosModule(),
    const SettingsModule(),
  ];

  void _onItemTapped(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  Future<void> _handleLogout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sair'),
        content: const Text('Tem certeza que deseja sair?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pop(true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: const Text('Sair'),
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
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('GSA Automotive'),
        actions: [
          IconButton(
            icon: CircleAvatar(
              radius: 16,
              backgroundColor: Theme.of(context).colorScheme.primaryContainer,
              child: Text(
                user?.name.substring(0, 1).toUpperCase() ?? 'U',
                style: TextStyle(
                  fontSize: 14,
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            onPressed: () => _handleLogout(),
            tooltip: 'Sair',
          ),
        ],
      ),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            UserAccountsDrawerHeader(
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary,
              ),
              currentAccountPicture: CircleAvatar(
                backgroundColor: Colors.white,
                child: Text(
                  user?.name.substring(0, 1).toUpperCase() ?? 'U',
                  style: TextStyle(
                    fontSize: 24,
                    color: Theme.of(context).colorScheme.primary,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              accountName: Text(user?.name ?? 'Usuário'),
              accountEmail: Text(_getRoleLabel(user?.role ?? '')),
            ),
            ListTile(
              leading: Icon(Icons.home, color: _selectedIndex == 0 ? Theme.of(context).colorScheme.primary : null),
              title: Text('Home', style: TextStyle(fontWeight: _selectedIndex == 0 ? FontWeight.bold : FontWeight.normal)),
              selected: _selectedIndex == 0,
              onTap: () {
                _onItemTapped(0);
                Navigator.pop(context);
              },
            ),
            ListTile(
              leading: Icon(Icons.build, color: _selectedIndex == 1 ? Theme.of(context).colorScheme.primary : null),
              title: Text('Produção', style: TextStyle(fontWeight: _selectedIndex == 1 ? FontWeight.bold : FontWeight.normal)),
              selected: _selectedIndex == 1,
              onTap: () {
                _onItemTapped(1);
                Navigator.pop(context);
              },
            ),
            ListTile(
              leading: Icon(Icons.attach_money, color: _selectedIndex == 2 ? Theme.of(context).colorScheme.primary : null),
              title: Text('Financeiro', style: TextStyle(fontWeight: _selectedIndex == 2 ? FontWeight.bold : FontWeight.normal)),
              selected: _selectedIndex == 2,
              onTap: () {
                _onItemTapped(2);
                Navigator.pop(context);
              },
            ),
            ListTile(
              leading: Icon(Icons.bar_chart, color: _selectedIndex == 3 ? Theme.of(context).colorScheme.primary : null),
              title: Text('Relatórios', style: TextStyle(fontWeight: _selectedIndex == 3 ? FontWeight.bold : FontWeight.normal)),
              selected: _selectedIndex == 3,
              onTap: () {
                _onItemTapped(3);
                Navigator.pop(context);
              },
            ),
            const Divider(),
            ListTile(
              leading: Icon(Icons.settings, color: _selectedIndex == 4 ? Theme.of(context).colorScheme.primary : null),
              title: Text('Configurações', style: TextStyle(fontWeight: _selectedIndex == 4 ? FontWeight.bold : FontWeight.normal)),
              selected: _selectedIndex == 4,
              onTap: () {
                _onItemTapped(4);
                Navigator.pop(context);
              },
            ),
            const Divider(),
            ListTile(
              leading: const Icon(Icons.logout, color: Colors.red),
              title: const Text('Sair', style: TextStyle(color: Colors.red)),
              onTap: () {
                Navigator.pop(context);
                _handleLogout();
              },
            ),
          ],
        ),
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
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.home),
            label: 'Home',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.build),
            label: 'Produção',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.attach_money),
            label: 'Financeiro',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.bar_chart),
            label: 'Relatórios',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.settings),
            label: 'Settings',
          ),
        ],
      ),
    );
  }

  String _getRoleLabel(String role) {
    switch (role) {
      case 'administrator':
        return 'Administrador';
      case 'technician':
        return 'Técnico';
      case 'manager':
        return 'Gerente';
      default:
        return role;
    }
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
    return Column(
      children: [
        Material(
          color: Theme.of(context).colorScheme.surface,
          elevation: 1,
          child: TabBar(
            controller: _tabController,
            isScrollable: true,
            labelColor: Theme.of(context).colorScheme.primary,
            tabs: const [
              Tab(icon: Icon(Icons.people), text: 'Clientes'),
              Tab(icon: Icon(Icons.build), text: 'Serviços'),
              Tab(icon: Icon(Icons.description), text: 'Orçamentos'),
              Tab(icon: Icon(Icons.calendar_month), text: 'Agenda'),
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

// MÓDULO FINANCEIRO - Com sub-navegação
class FinanceiroModule extends StatefulWidget {
  const FinanceiroModule({super.key});

  @override
  State<FinanceiroModule> createState() => _FinanceiroModuleState();
}

class _FinanceiroModuleState extends State<FinanceiroModule> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Material(
          color: Theme.of(context).colorScheme.surface,
          elevation: 1,
          child: TabBar(
            controller: _tabController,
            isScrollable: true,
            labelColor: Theme.of(context).colorScheme.primary,
            tabs: const [
              Tab(icon: Icon(Icons.account_balance_wallet), text: 'Registros'),
              Tab(icon: Icon(Icons.payment), text: 'Pagamentos'),
              Tab(icon: Icon(Icons.receipt_long), text: 'Faturas'),
            ],
          ),
        ),
        Expanded(
          child: TabBarView(
        controller: _tabController,
        children: [
          const FinancialScreen(),
          // Payment Management será implementado depois
          Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.payment, size: 64, color: Colors.grey[400]),
                const SizedBox(height: 16),
                Text(
                  'Gestão de Pagamentos',
                  style: TextStyle(fontSize: 20, color: Colors.grey[600]),
                ),
                const SizedBox(height: 8),
                Text(
                  'Em desenvolvimento',
                  style: TextStyle(color: Colors.grey[500]),
                ),
              ],
            ),
          ),
          const InvoicesScreen(),
          ],
          ),
        ),
      ],
    );
  }
}

// MÓDULO RELATÓRIOS - Com sub-navegação
class RelatoriosModule extends StatefulWidget {
  const RelatoriosModule({super.key});

  @override
  State<RelatoriosModule> createState() => _RelatoriosModuleState();
}

class _RelatoriosModuleState extends State<RelatoriosModule> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Material(
          color: Theme.of(context).colorScheme.surface,
          elevation: 1,
          child: TabBar(
            controller: _tabController,
            labelColor: Theme.of(context).colorScheme.primary,
            tabs: const [
              Tab(icon: Icon(Icons.analytics), text: 'Analytics'),
              Tab(icon: Icon(Icons.summarize), text: 'Detalhados'),
              Tab(icon: Icon(Icons.history), text: 'Auditoria'),
            ],
          ),
        ),
        Expanded(
          child: TabBarView(
        controller: _tabController,
        children: [
          // Analytics será implementado depois
          Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.analytics, size: 64, color: Colors.grey[400]),
                const SizedBox(height: 16),
                Text(
                  'Dashboard Analytics',
                  style: TextStyle(fontSize: 20, color: Colors.grey[600]),
                ),
                const SizedBox(height: 8),
                Text(
                  'Em desenvolvimento',
                  style: TextStyle(color: Colors.grey[500]),
                ),
              ],
            ),
          ),
          // Detailed Reports
          Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.summarize, size: 64, color: Colors.grey[400]),
                const SizedBox(height: 16),
                Text(
                  'Relatórios Detalhados',
                  style: TextStyle(fontSize: 20, color: Colors.grey[600]),
                ),
                const SizedBox(height: 8),
                Text(
                  'Em desenvolvimento',
                  style: TextStyle(color: Colors.grey[500]),
                ),
              ],
            ),
          ),
          // Audit Trail
          Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.history, size: 64, color: Colors.grey[400]),
                const SizedBox(height: 16),
                Text(
                  'Trilha de Auditoria',
                  style: TextStyle(fontSize: 20, color: Colors.grey[600]),
                ),
                const SizedBox(height: 8),
                Text(
                  'Em desenvolvimento',
                  style: TextStyle(color: Colors.grey[500]),
                ),
              ],
            ),
          ),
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
