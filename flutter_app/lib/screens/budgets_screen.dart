import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/budget_provider.dart';
import '../providers/auth_provider.dart';
import 'budget_details_screen.dart';
import 'add_budget_screen.dart';

class BudgetsScreen extends StatefulWidget {
  const BudgetsScreen({super.key});

  @override
  State<BudgetsScreen> createState() => _BudgetsScreenState();
}

class _BudgetsScreenState extends State<BudgetsScreen> {
  String _statusFilter = 'all';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<BudgetProvider>().fetchBudgets();
    });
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
    return Stack(
      children: [
        Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildFilterChip('Todos', 'all'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Rascunho', 'draft'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Enviado', 'sent'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Aprovado', 'approved'),
                  const SizedBox(width: 8),
                  _buildFilterChip('Rejeitado', 'rejected'),
                ],
              ),
            ),
          ),
          Expanded(
            child: Consumer<BudgetProvider>(
              builder: (context, provider, child) {
                if (provider.isLoading) {
                  return const Center(child: CircularProgressIndicator());
                }

                var budgets = provider.budgets;
                if (_statusFilter != 'all') {
                  budgets = budgets.where((b) => b.status == _statusFilter).toList();
                }

                if (budgets.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.description_outlined,
                          size: 80,
                          color: Colors.grey[400],
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Nenhum orçamento',
                          style: TextStyle(
                            fontSize: 18,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () => provider.fetchBudgets(),
                  child: ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: budgets.length,
                    itemBuilder: (context, index) {
                      final budget = budgets[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          leading: Icon(
                            Icons.description,
                            color: _getStatusColor(budget.status),
                            size: 32,
                          ),
                          title: Text(
                            budget.vehicle,
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(budget.clientName ?? 'Cliente não encontrado'),
                              Text(
                                DateFormat('dd/MM/yyyy').format(budget.date),
                                style: const TextStyle(fontSize: 12),
                              ),
                              if (budget.totalValue != null)
                                Text(
                                  'Total: € ${budget.totalValue!.toStringAsFixed(2)}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w500,
                                    fontSize: 13,
                                  ),
                                ),
                            ],
                          ),
                          trailing: Chip(
                            label: Text(
                              budget.statusDisplayName,
                              style: const TextStyle(fontSize: 11),
                            ),
                            backgroundColor: _getStatusColor(budget.status).withOpacity(0.2),
                          ),
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (context) => BudgetDetailsScreen(budgetId: budget.id),
                              ),
                            ).then((result) {
                              if (result == true) {
                                provider.fetchBudgets();
                              }
                            });
                          },
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
        ),
        Positioned(
          right: 16,
          bottom: 16,
          child: Consumer<AuthProvider>(
            builder: (context, authProvider, _) {
              // Only show FAB for admin and technician
              if (authProvider.user?.role == 'manager') {
                return const SizedBox.shrink();
              }
              
              return FloatingActionButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => const AddBudgetScreen(),
                    ),
                  ).then((result) {
                    if (result == true) {
                      context.read<BudgetProvider>().fetchBudgets();
                    }
                  });
                },
                child: const Icon(Icons.add),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String label, String value) {
    return FilterChip(
      label: Text(label),
      selected: _statusFilter == value,
      onSelected: (selected) {
        setState(() {
          _statusFilter = value;
        });
      },
    );
  }
}
