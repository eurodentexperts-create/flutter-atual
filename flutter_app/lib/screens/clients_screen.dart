import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/client_provider.dart';
import '../models/client.dart';
import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../utils/app_localizations.dart';
import '../widgets/skeleton_loading.dart';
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
    final localizations = AppLocalizations.of(context)!;
    final nameController = TextEditingController(text: client?.name ?? '');
    final locationController = TextEditingController(text: client?.location ?? '');
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          client == null 
            ? localizations.translate('clients_new_client')
            : localizations.translate('clients_edit_client')
        ),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: nameController,
                decoration: InputDecoration(
                  labelText: localizations.translate('clients_name'),
                  border: const OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return localizations.translate('clients_please_enter_name');
                  }
                  return null;
                },
              ),
              AppSpacing.vGapMd,
              TextFormField(
                controller: locationController,
                decoration: InputDecoration(
                  labelText: localizations.translate('clients_location'),
                  border: const OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return localizations.translate('clients_please_enter_location');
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
            child: Text(localizations.translate('cancel')),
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
                              ? localizations.translate('clients_created_success')
                              : localizations.translate('clients_updated_success'),
                        ),
                      ),
                    );
                  }
                } catch (e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('${localizations.translate('error')}: $e'),
                        backgroundColor: Colors.red,
                      ),
                    );
                  }
                }
              }
            },
            child: Text(
              client == null 
                ? localizations.translate('save')
                : localizations.translate('save')
            ),
          ),
        ],
      ),
    );
  }

  void _deleteClient(Client client) {
    final localizations = AppLocalizations.of(context)!;
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(localizations.translate('clients_delete_client')),
        content: Text(
          '${localizations.translate('clients_confirm_delete')} ${client.name}?'
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(localizations.translate('cancel')),
          ),
          ElevatedButton(
            onPressed: () async {
              try {
                await context.read<ClientProvider>().deleteClient(client.id);
                
                if (context.mounted) {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        localizations.translate('clients_deleted_success')
                      ),
                    ),
                  );
                }
              } catch (e) {
                if (context.mounted) {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('${localizations.translate('error')}: $e'),
                      backgroundColor: Colors.red,
                    ),
                  );
                }
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: Text(localizations.translate('delete')),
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
    final localizations = AppLocalizations.of(context)!;
    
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
                      hintText: localizations.translate('clients_search_placeholder'),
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
                          ? Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    Icons.people_outline,
                                    size: 80,
                                    color: Colors.grey[400],
                                  ),
                                  AppSpacing.vGapMd,
                                  Text(
                                    _searchQuery.isNotEmpty
                                        ? localizations.translate('clients_no_clients_found')
                                        : localizations.translate('clients_no_clients_registered'),
                                    style: TextStyle(
                                      fontSize: 16,
                                      color: Colors.grey[600],
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                  if (allClients.isEmpty) ...[
                                    AppSpacing.vGapLg,
                                    ElevatedButton.icon(
                                      onPressed: () => _showClientDialog(),
                                      icon: const Icon(Icons.add, size: 24),
                                      label: Text(
                                        localizations.translate('clients_add_first_client')
                                      ),
                                      style: ElevatedButton.styleFrom(
                                        minimumSize: const Size(0, 48),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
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
                                        return _buildClientCard(client, localizations);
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
                                          localizations.translate('page_of')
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

  Widget _buildClientCard(Client client, AppLocalizations localizations) {
    // Format the creation date
    final dateFormat = DateFormat('dd/MM/yyyy');
    final createdDate = dateFormat.format(client.createdAt);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 1,
      child: InkWell(
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => ClientDetailsScreen(clientId: client.id),
            ),
          );
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header row
              Row(
                children: [
                  // Client avatar
                  CircleAvatar(
                    backgroundColor: AppColors.primary,
                    child: Text(
                      client.name[0].toUpperCase(),
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  
                  // Client name and location
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          client.name,
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Icon(
                              Icons.location_on,
                              size: 14,
                              color: Colors.grey[600],
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                client.location,
                                style: TextStyle(
                                  fontSize: 13,
                                  color: Colors.grey[600],
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  
                  // Action buttons
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        icon: const Icon(Icons.edit, size: 24),
                        onPressed: () => _showClientDialog(client: client),
                        tooltip: localizations.translate('edit'),
                        iconSize: 24,
                        padding: const EdgeInsets.all(12),
                      ),
                      IconButton(
                        icon: const Icon(Icons.delete, size: 24, color: Colors.red),
                        onPressed: () => _deleteClient(client),
                        tooltip: localizations.translate('delete'),
                        iconSize: 24,
                        padding: const EdgeInsets.all(12),
                      ),
                    ],
                  ),
                ],
              ),
              
              // Client since date
              const SizedBox(height: 8),
              Divider(color: Colors.grey[300], height: 1),
              const SizedBox(height: 8),
              Row(
                children: [
                  Icon(
                    Icons.calendar_today,
                    size: 14,
                    color: Colors.grey[600],
                  ),
                  const SizedBox(width: 6),
                  Text(
                    '${localizations.translate('clients_client_since')}: $createdDate',
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.grey[600],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
