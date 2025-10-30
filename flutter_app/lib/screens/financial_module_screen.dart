import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import 'package:provider/provider.dart';
import 'financial_records_screen.dart';
import 'payment_management_screen.dart';
import 'invoices_screen.dart';

class FinancialModuleScreen extends StatefulWidget {
  const FinancialModuleScreen({super.key});

  @override
  State<FinancialModuleScreen> createState() => _FinancialModuleScreenState();
}

class _FinancialModuleScreenState extends State<FinancialModuleScreen> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    final authProvider = Provider.of<AuthProvider>(context);
    final user = authProvider.user;
    final isAdmin = user?.role == 'administrator';

    // Tabs disponíveis
    final List<Widget> screens = [
      const FinancialRecordsScreen(),
      const PaymentManagementScreen(),
      if (isAdmin) const InvoicesScreen(),
    ];

    // BottomNavigationBar items
    final List<BottomNavigationBarItem> navItems = [
      BottomNavigationBarItem(
        icon: const Icon(Icons.account_balance_wallet),
        label: loc.translate('financial_records_title'),
      ),
      BottomNavigationBarItem(
        icon: const Icon(Icons.payment),
        label: loc.translate('payment_management_title'),
      ),
      if (isAdmin)
        BottomNavigationBarItem(
          icon: const Icon(Icons.receipt),
          label: loc.translate('invoices'),
        ),
    ];

    // Clamp selected index to prevent out-of-range errors if tabs change
    final safeIndex = _selectedIndex >= screens.length ? 0 : _selectedIndex;

    return Scaffold(
      body: IndexedStack(
        index: safeIndex,
        children: screens,
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: safeIndex,
        onTap: (index) {
          setState(() {
            _selectedIndex = index;
          });
        },
        items: navItems,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Theme.of(context).colorScheme.primary,
        unselectedItemColor: Colors.grey,
      ),
    );
  }
}
