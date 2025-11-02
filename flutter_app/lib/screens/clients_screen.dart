import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
import '../providers/client_provider.dart';
import '../models/client.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../widgets/skeleton_loading.dart';
import '../widgets/empty_state.dart';
import 'client_details_screen.dart';

class ClientsScreen extends StatefulWidget {
  const ClientsScreen({super.key});

  @override
  State<ClientsScreen> createState() => _ClientsScreenState();
}

class _ClientsScreenState extends State<ClientsScreen> {
  // Filter states
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();
  
  // Pagination
  final int _itemsPerPage = 20;
  int _currentPage = 1;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ClientProvider>().fetchClients();
    });
  }

  void _clearSearch() {
    setState(() {
      _searchQuery = '';
      _searchController.clear();
      _currentPage = 1;
    });
  }

  List<Client> _getFilteredClients(List<Client> clients) {
    // Apply search filter
    if (_searchQuery.isEmpty) {
      return clients;
    }

    final searchLower = _searchQuery.toLowerCase();
    return clients.where((client) {
      final searchableText = [
        client.name,
        client.location,
      ].join(' ').toLowerCase();
      
      return searchableText.contains(searchLower);
    }).toList();
  }

  void _showClientDialog({Client? client}) {
    final l10n = AppLocalizations.of(context)!;
    final nameController = TextEditingController(text: client?.name ?? '');
    final locationController = TextEditingController(text: client?.location ?? '');
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          client == null 
            ? l10n.clientsNewClient
            : l10n.clientsEditClient
        ),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: nameController,
                decoration: InputDecoration(
                  labelText: l10n.clientsName,
                  border: const OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return l10n.clientsPleaseEnterName;
                  }
                  return null;
                },
              ),
              AppSpacing.vGapMd,
              TextFormField(
                controller: locationController,
                decoration: InputDecoration(
                  labelText: l10n.clientsLocation,
                  border: const OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return l10n.clientsPleaseEnterLocation;
                  }
                  return null;
                },
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(l10n.cancel),
          ),
          ElevatedButton(
            onPressed: () async {
              if (formKey.currentState!.validate()) {
                try {
                  final provider = context.read<ClientProvider>();
                  
                  if (client == null) {
                    await provider.createClient(
                      nameController.text,
                      locationController.text,
                    );
                  } else {
                    await provider.updateClient(
                      client.id,
                      nameController.text,
                      locationController.text,
                    );
                  }

                  if (context.mounted) {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          client == null
                              ? l10n.clientsCreatedSuccess
                              : l10n.clientsUpdatedSuccess,
                        ),
                      ),
                    );
                  }
                } catch (e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('${l10n.error}: $e'),
                        backgroundColor: Colors.red,
                      ),
                    );
                  }
                }
              }
            },
            child: Text(l10n.save),
          ),
        ],
      ),
    );
  }

  void _deleteClient(Client client) {
    final l10n = AppLocalizations.of(context)!;
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.clientsDeleteClient),
        content: Text(
          '${l10n.clientsConfirmDelete} ${client.name}?'
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(l10n.cancel),
          ),
          ElevatedButton(
            onPressed: () async {
              try {
                await context.read<ClientProvider>().deleteClient(client.id);
                
                if (context.mounted) {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(l10n.clientsDeletedSuccess),
                    ),
                  );
                }
              } catch (e) {
                if (context.mounted) {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('${l10n.error}: $e'),
                      backgroundColor: Colors.red,
                    ),
                  );
                }
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: Text(l10n.delete),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    
    return Consumer<ClientProvider>(
      builder: (context, clientProvider, child) {
        final allClients = clientProvider.clients;
        
        // Apply filters
        final filteredClients = _getFilteredClients(allClients);
        
        // Apply pagination with page clamping
        final totalPages = filteredClients.isEmpty ? 1 : (filteredClients.length / _itemsPerPage).ceil();
        
        // Clamp current page to valid range to prevent RangeError
        if (_currentPage > totalPages && totalPages > 0) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted && _currentPage > totalPages) {
              setState(() {
                _currentPage = totalPages;
              });
            }
          });
        }
        
        final startIndex = (_currentPage - 1) * _itemsPerPage;
        final endIndex = (startIndex + _itemsPerPage).clamp(0, filteredClients.length);
        final paginatedClients = filteredClients.isEmpty ? <Client>[] : filteredClients.sublist(
          startIndex.clamp(0, filteredClients.length),
          endIndex,
        );

        return Stack(
          children: [
            Column(
              children: [
                // Search bar
                Padding(
                  padding: AppSpacing.paddingMd,
                  child: TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: l10n.clientsSearchPlaceholder,
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: _searchQuery.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear, size: 24),
                              onPressed: _clearSearch,
                              padding: const EdgeInsets.all(12),
                            )
                          : null,
                      border: OutlineInputBorder(
                        borderRadius: AppSpacing.borderRadiusMd,
                      ),
                    ),
                    onChanged: (value) {
                      setState(() {
                        _searchQuery = value;
                        _currentPage = 1;
                      });
                    },
                  ),
                ),

                // Client list
                Expanded(
                  child: clientProvider.isLoading
                      ? SkeletonLoading.list(itemCount: 5)
                      : filteredClients.isEmpty
                          ? EmptyState(
                              icon: Icons.people_outline,
                              message: _searchQuery.isNotEmpty
                                  ? l10n.clientsNoClientsFound
                                  : l10n.clientsNoClientsRegistered,
                              description: _searchQuery.isNotEmpty
                                  ? l10n.clientsClearSearch
                                  : allClients.isEmpty 
                                      ? l10n.clientsAddFirstClientDesc
                                      : null,
                              actionLabel: allClients.isEmpty
                                  ? l10n.clientsAddFirstClient
                                  : null,
                              onAction: allClients.isEmpty
                                  ? () => _showClientDialog()
                                  : null,
                            )
                          : Column(
                              children: [
                                Expanded(
                                  child: RefreshIndicator(
                                    onRefresh: () => clientProvider.fetchClients(),
                                    child: ListView.builder(
                                      padding: const EdgeInsets.symmetric(horizontal: 16),
                                      itemCount: paginatedClients.length,
                                      itemBuilder: (context, index) {
                                        final client = paginatedClients[index];
                                        return _buildClientCard(client, l10n);
                                      },
                                    ),
                                  ),
                                ),

                                // Pagination controls
                                if (totalPages > 1)
                                  Padding(
                                    padding: const EdgeInsets.all(16),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          l10n.pageOf
                                            .replaceFirst('%s', _currentPage.toString())
                                            .replaceFirst('%s', totalPages.toString())
                                            .replaceFirst('%s', filteredClients.length.toString()),
                                          style: const TextStyle(fontSize: 12),
                                        ),
                                        Row(
                                          children: [
                                            IconButton(
                                              onPressed: _currentPage > 1
                                                  ? () => setState(() => _currentPage--)
                                                  : null,
                                              icon: const Icon(Icons.chevron_left, size: 24),
                                              padding: const EdgeInsets.all(12),
                                            ),
                                            Text('$_currentPage'),
                                            IconButton(
                                              onPressed: _currentPage < totalPages
                                                  ? () => setState(() => _currentPage++)
                                                  : null,
                                              icon: const Icon(Icons.chevron_right, size: 24),
                                              padding: const EdgeInsets.all(12),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                ),
              ],
            ),

            // FAB
            Positioned(
              right: 16,
              bottom: 80,
              child: FloatingActionButton(
                onPressed: () => _showClientDialog(),
                child: const Icon(Icons.add),
              ),
            ),
          ],
        );
      },
    );
  }

  void _showClientDetailsModal(Client client) {
    final l10n = AppLocalizations.of(context)!;
    final dateFormat = DateFormat('dd/MM/yyyy');
    final createdDate = dateFormat.format(client.createdAt);
    
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _ClientDetailsModal(
        client: client,
        createdDate: createdDate,
        onEdit: () {
          Navigator.pop(context);
          _showClientDialog(client: client);
        },
        onDelete: () {
          Navigator.pop(context);
          _deleteClient(client);
        },
      ),
    );
  }

  Widget _buildClientCard(Client client, AppLocalizations l10n) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 1,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: CircleAvatar(
          backgroundColor: AppColors.primary,
          child: Text(
            client.name[0].toUpperCase(),
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        title: Text(
          client.name,
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 16,
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        subtitle: Text(
          client.location,
          style: TextStyle(
            fontSize: 13,
            color: Colors.grey[600],
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        trailing: ElevatedButton.icon(
          onPressed: () => _showClientDetailsModal(client),
          icon: const Icon(Icons.visibility, size: 18),
          label: Text(l10n.view ?? 'Visualizar'),
          style: ElevatedButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          ),
        ),
      ),
    );
  }
}

class _ClientDetailsModal extends StatelessWidget {
  final Client client;
  final String createdDate;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  const _ClientDetailsModal({
    required this.client,
    required this.createdDate,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(20),
          topRight: Radius.circular(20),
        ),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.6,
        minChildSize: 0.4,
        maxChildSize: 0.9,
        expand: false,
        builder: (context, scrollController) {
          return Column(
            children: [
              // Handle bar
              Container(
                margin: const EdgeInsets.symmetric(vertical: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey[300],
                  borderRadius: BorderRadius.circular(2),
                ),
              ),

              // Header
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        l10n.clientsClientDetails ?? 'Detalhes do Cliente',
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),

              const Divider(),

              // Content
              Expanded(
                child: SingleChildScrollView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Client avatar and name
                      Center(
                        child: Column(
                          children: [
                            CircleAvatar(
                              backgroundColor: AppColors.primary,
                              radius: 40,
                              child: Text(
                                client.name[0].toUpperCase(),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 32,
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                            Text(
                              client.name,
                              style: const TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.bold,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 24),
                      const Divider(),
                      const SizedBox(height: 16),

                      // Information sections
                      _buildInfoRow(
                        icon: Icons.location_on,
                        label: l10n.clientsLocation,
                        value: client.location,
                      ),
                      
                      const SizedBox(height: 16),
                      
                      _buildInfoRow(
                        icon: Icons.calendar_today,
                        label: '${l10n.clientsClientSince}',
                        value: createdDate,
                      ),

                      const SizedBox(height: 16),
                      
                      _buildInfoRow(
                        icon: Icons.badge,
                        label: 'ID',
                        value: client.id.toString(),
                      ),

                      const SizedBox(height: 32),
                    ],
                  ),
                ),
              ),

              // Action buttons
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.grey[50],
                  border: Border(
                    top: BorderSide(color: Colors.grey[300]!),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: onDelete,
                        icon: const Icon(Icons.delete, color: Colors.red),
                        label: Text(
                          l10n.delete,
                          style: const TextStyle(color: Colors.red),
                        ),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          side: const BorderSide(color: Colors.red),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: onEdit,
                        icon: const Icon(Icons.edit),
                        label: Text(l10n.edit),
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildInfoRow({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 20, color: AppColors.primary),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  color: Colors.grey[600],
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
