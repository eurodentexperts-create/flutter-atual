import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:path_provider/path_provider.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../providers/auth_provider.dart';
import '../providers/theme_provider.dart';
import '../providers/locale_provider.dart';
import '../services/api_service.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> with SingleTickerProviderStateMixin {
  TabController? _tabController;
  String? _lastUserRole;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final currentRole = authProvider.user?.role;
    
    if (_lastUserRole != currentRole) {
      _lastUserRole = currentRole;
      final isAdmin = currentRole == 'administrator';
      _tabController?.dispose();
      _tabController = TabController(length: isAdmin ? 6 : 2, vsync: this);
    }
  }

  @override
  void dispose() {
    _tabController?.dispose();
    super.dispose();
  }

  String _getCurrentLanguageCode(LocaleProvider localeProvider) {
    if (localeProvider.locale == null) {
      return 'auto';
    }
    final locale = localeProvider.locale!;
    return '${locale.languageCode}_${locale.countryCode}';
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final isAdmin = authProvider.user?.role == 'administrator';
    final l = AppLocalizations.of(context)!;
    
    if (_tabController == null) {
      return const Center(child: CircularProgressIndicator());
    }

    return Column(
      children: [
        Consumer<ThemeProvider>(
          builder: (context, themeProvider, _) => Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: Theme.of(context).colorScheme.surfaceVariant,
            child: Row(
              children: [
                const Icon(Icons.brightness_6),
                const SizedBox(width: 12),
                Text(l.settingsDarkMode, style: const TextStyle(fontSize: 16)),
                const Spacer(),
                Switch(
                  value: themeProvider.isDarkMode,
                  onChanged: (_) => themeProvider.toggleTheme(),
                ),
              ],
            ),
          ),
        ),
        Consumer<LocaleProvider>(
          builder: (context, localeProvider, _) => Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: Theme.of(context).colorScheme.surfaceVariant.withOpacity(0.5),
            child: Row(
              children: [
                const Icon(Icons.language),
                const SizedBox(width: 12),
                Text(l.settingsLanguage, style: const TextStyle(fontSize: 16)),
                const Spacer(),
                DropdownButton<String>(
                  value: _getCurrentLanguageCode(localeProvider),
                  underline: const SizedBox(),
                  items: [
                    DropdownMenuItem(
                      value: 'auto',
                      child: Row(
                        children: [
                          const Icon(Icons.settings_suggest, size: 20),
                          const SizedBox(width: 8),
                          Text(l.settingsLanguageAuto),
                        ],
                      ),
                    ),
                    DropdownMenuItem(
                      value: 'pt_BR',
                      child: Row(
                        children: [
                          Text('🇧🇷', style: TextStyle(fontSize: 20)),
                          const SizedBox(width: 8),
                          Text(l.settingsLanguagePt),
                        ],
                      ),
                    ),
                    DropdownMenuItem(
                      value: 'de_DE',
                      child: Row(
                        children: [
                          Text('🇩🇪', style: TextStyle(fontSize: 20)),
                          const SizedBox(width: 8),
                          Text(l.settingsLanguageDe),
                        ],
                      ),
                    ),
                    DropdownMenuItem(
                      value: 'es_ES',
                      child: Row(
                        children: [
                          Text('🇪🇸', style: TextStyle(fontSize: 20)),
                          const SizedBox(width: 8),
                          Text(l.settingsLanguageEs),
                        ],
                      ),
                    ),
                  ],
                  onChanged: (value) {
                    if (value == 'auto') {
                      localeProvider.clearLocale();
                    } else {
                      final parts = value!.split('_');
                      localeProvider.setLocale(Locale(parts[0], parts[1]));
                    }
                  },
                ),
              ],
            ),
          ),
        ),
        Material(
          color: Theme.of(context).colorScheme.surface,
          elevation: 1,
          child: TabBar(
            controller: _tabController,
            isScrollable: true,
            labelColor: Theme.of(context).colorScheme.primary,
            tabs: [
              Tab(icon: Icon(Icons.person), text: l.settingsTabProfile),
              Tab(icon: Icon(Icons.lock), text: l.settingsTabPassword),
              if (isAdmin) ...[
                Tab(icon: Icon(Icons.people), text: l.settingsTabUsers),
                Tab(icon: Icon(Icons.account_box), text: l.settingsTabManagers),
                Tab(icon: Icon(Icons.business), text: l.settingsTabCompany),
                Tab(icon: Icon(Icons.backup), text: l.settingsTabBackup),
              ],
            ],
          ),
        ),
        Expanded(
          child: TabBarView(
            controller: _tabController,
            children: [
              const ProfileTab(),
              const PasswordTab(),
              if (isAdmin) ...[
                const UsersTab(),
                const ManagersTab(),
                const CompanyTab(),
                const BackupTab(),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class ProfileTab extends StatefulWidget {
  const ProfileTab({super.key});

  @override
  State<ProfileTab> createState() => _ProfileTabState();
}

class _ProfileTabState extends State<ProfileTab> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameController;
  late TextEditingController _usernameController;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    _nameController = TextEditingController(text: authProvider.user?.name ?? '');
    _usernameController = TextEditingController(text: authProvider.user?.username ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _usernameController.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      final l = AppLocalizations.of(context)!;
      final authProvider = Provider.of<AuthProvider>(context, listen: false);

      final response = await ApiService.put('/api/users/profile', {
        'name': _nameController.text.trim(),
        'username': _usernameController.text.trim(),
      });
      
      if (response.statusCode != 200) {
        throw Exception(l.settingsProfileUpdateFailed);
      }

      await authProvider.fetchCurrentUser();

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsProfileSuccess)),
        );
      }
    } catch (e) {
      if (mounted) {
        final l = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsProfileUpdateError}: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final authProvider = Provider.of<AuthProvider>(context);
    final user = authProvider.user;

    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.person, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        l.settingsProfileTitle,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  ListTile(
                    leading: const Icon(Icons.badge),
                    title: Text(l.settingsProfileRole),
                    subtitle: Text(user?.role ?? l.settingsUsersNA),
                  ),
                  const Divider(),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _nameController,
                    decoration: InputDecoration(
                      labelText: l.settingsProfileName,
                      border: OutlineInputBorder(),
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return l.settingsProfileNameRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _usernameController,
                    decoration: InputDecoration(
                      labelText: l.settingsProfileUsername,
                      border: OutlineInputBorder(),
                      prefixIcon: Icon(Icons.account_circle),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return l.settingsProfileUsernameRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: _isSaving ? null : _saveProfile,
                    icon: const Icon(Icons.save),
                    label: Text(_isSaving ? l.settingsProfileSaving : l.settingsProfileSaveButton),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                      minimumSize: const Size(double.infinity, 50),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class PasswordTab extends StatefulWidget {
  const PasswordTab({super.key});

  @override
  State<PasswordTab> createState() => _PasswordTabState();
}

class _PasswordTabState extends State<PasswordTab> {
  final _formKey = GlobalKey<FormState>();
  final _currentPasswordController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  bool _showCurrentPassword = false;
  bool _showNewPassword = false;
  bool _showConfirmPassword = false;
  bool _isSaving = false;

  @override
  void dispose() {
    _currentPasswordController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _changePassword() async {
    if (!_formKey.currentState!.validate()) return;

    final l = AppLocalizations.of(context)!;
    if (_newPasswordController.text != _confirmPasswordController.text) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.settingsPasswordMismatch), backgroundColor: Colors.red),
      );
      return;
    }

    setState(() => _isSaving = true);

    try {
      final response = await ApiService.put('/api/users/change-password', {
        'currentPassword': _currentPasswordController.text,
        'newPassword': _newPasswordController.text,
      });
      
      if (response.statusCode != 200) {
        throw Exception(l.settingsPasswordChangeFailed);
      }

      if (mounted) {
        _currentPasswordController.clear();
        _newPasswordController.clear();
        _confirmPasswordController.clear();
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsPasswordSuccess)),
        );
      }
    } catch (e) {
      if (mounted) {
        final l = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsPasswordChangeError}: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.lock, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        l.settingsPasswordTitle,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _currentPasswordController,
                    obscureText: !_showCurrentPassword,
                    decoration: InputDecoration(
                      labelText: l.settingsPasswordCurrent,
                      border: const OutlineInputBorder(),
                      suffixIcon: IconButton(
                        icon: Icon(_showCurrentPassword ? Icons.visibility_off : Icons.visibility),
                        onPressed: () => setState(() => _showCurrentPassword = !_showCurrentPassword),
                      ),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return l.settingsPasswordFieldRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _newPasswordController,
                    obscureText: !_showNewPassword,
                    decoration: InputDecoration(
                      labelText: l.settingsPasswordNew,
                      border: const OutlineInputBorder(),
                      suffixIcon: IconButton(
                        icon: Icon(_showNewPassword ? Icons.visibility_off : Icons.visibility),
                        onPressed: () => setState(() => _showNewPassword = !_showNewPassword),
                      ),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return l.settingsPasswordFieldRequired;
                      }
                      if (value.length < 6) {
                        return l.settingsPasswordMinLength;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _confirmPasswordController,
                    obscureText: !_showConfirmPassword,
                    decoration: InputDecoration(
                      labelText: l.settingsPasswordConfirm,
                      border: const OutlineInputBorder(),
                      suffixIcon: IconButton(
                        icon: Icon(_showConfirmPassword ? Icons.visibility_off : Icons.visibility),
                        onPressed: () => setState(() => _showConfirmPassword = !_showConfirmPassword),
                      ),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return l.settingsPasswordFieldRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: _isSaving ? null : _changePassword,
                    icon: const Icon(Icons.check),
                    label: Text(_isSaving ? l.settingsPasswordChanging : l.settingsPasswordTitle),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                      minimumSize: const Size(double.infinity, 50),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class UsersTab extends StatefulWidget {
  const UsersTab({super.key});

  @override
  State<UsersTab> createState() => _UsersTabState();
}

class _UsersTabState extends State<UsersTab> {
  List<Map<String, dynamic>> _users = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadUsers();
  }

  Future<void> _loadUsers() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _isLoading = true);

    try {
      final response = await ApiService.get('/api/users');
      final responseData = jsonDecode(response.body);
      
      // Extract list from response - handle both direct list and paginated responses
      final List usersList;
      if (responseData is List) {
        usersList = responseData;
      } else if (responseData is Map) {
        final dataField = responseData['data'];
        if (dataField is List) {
          usersList = dataField;
        } else {
          usersList = [];
        }
      } else {
        usersList = [];
      }
      
      setState(() {
        _users = usersList
            .map((u) => u as Map<String, dynamic>)
            .where((user) => user['role'] == 'administrator' || user['role'] == 'technician')
            .map((user) {
              // Ensure clientAccess is properly handled even for non-manager users
              if (user['clientAccess'] != null && user['clientAccess'] is String) {
                try {
                  user['clientAccess'] = jsonDecode(user['clientAccess']);
                } catch (e) {
                  user['clientAccess'] = null;
                }
              }
              return user;
            })
            .toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsUsersLoadError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _deleteUser(int userId) async {
    final l = AppLocalizations.of(context)!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l.settingsUsersConfirmDelete),
        content: Text(l.settingsUsersConfirmMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l.settingsUsersCancel),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: Text(l.settingsUsersDelete),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    try {
      final response = await ApiService.delete('/api/users/$userId');
      
      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception(l.settingsUsersDeleteFailed);
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsUsersDeleteSuccess)),
        );
        _loadUsers();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsUsersDeleteError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showUserForm({Map<String, dynamic>? user}) {
    final l = AppLocalizations.of(context)!;
    final isEdit = user != null;
    final nameController = TextEditingController(text: user?['name'] ?? '');
    final usernameController = TextEditingController(text: user?['username'] ?? '');
    final passwordController = TextEditingController();
    String selectedRole = user?['role'] ?? 'technician';

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setState) => AlertDialog(
          title: Text(isEdit ? l.settingsUsersEditTitle : l.settingsUsersNewTitle),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameController,
                  decoration: InputDecoration(
                    labelText: l.settingsProfileName,
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: usernameController,
                  decoration: InputDecoration(
                    labelText: l.settingsProfileUsername,
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: passwordController,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: isEdit ? l.settingsUsersNewPasswordHint : l.settingsTabPassword,
                    border: const OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  value: selectedRole,
                  decoration: InputDecoration(
                    labelText: l.settingsProfileRole,
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    DropdownMenuItem(value: 'administrator', child: Text(l.settingsUsersRoleAdmin)),
                    DropdownMenuItem(value: 'technician', child: Text(l.settingsUsersRoleTech)),
                  ],
                  onChanged: (value) {
                    if (value != null) {
                      setState(() => selectedRole = value);
                    }
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(l.settingsUsersCancel),
            ),
            ElevatedButton(
              onPressed: () async {
                final data = {
                  'name': nameController.text.trim(),
                  'username': usernameController.text.trim(),
                  'role': selectedRole,
                };

                if (!isEdit || passwordController.text.isNotEmpty) {
                  data['password'] = passwordController.text;
                }

                try {
                  final response = isEdit
                      ? await ApiService.put('/api/users/${user['id']}', data)
                      : await ApiService.post('/api/users', data);
                  
                  if (response.statusCode != 200 && response.statusCode != 201) {
                    throw Exception(l.settingsUsersSaveFailed);
                  }

                  if (context.mounted) {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(isEdit ? 'Usuário atualizado com sucesso' : 'Usuário criado com sucesso')),
                    );
                    _loadUsers();
                  }
                } catch (e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('${l.settingsCompanySaveError}: $e'), backgroundColor: Colors.red),
                    );
                  }
                }
              },
              child: Text(isEdit ? l.settingsUpdate : l.settingsBackupCreateButton),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Text(
                l.settingsTabUsers,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const Spacer(),
              ElevatedButton.icon(
                onPressed: () => _showUserForm(),
                icon: const Icon(Icons.add, size: 20),
                label: Text('Novo'),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _isLoading
              ? const Center(child: CircularProgressIndicator())
              : _users.isEmpty
                  ? Center(child: Text(l.settingsUsersNoUsers))
                  : ListView.builder(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: _users.length,
                      itemBuilder: (context, index) {
                        final user = _users[index];
                        return Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            leading: CircleAvatar(
                              child: Text(user['name'][0].toUpperCase()),
                            ),
                            title: Text(user['name']),
                            subtitle: Text('${user['username']} • ${user['role']}'),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(
                                  icon: const Icon(Icons.edit, size: 20),
                                  onPressed: () => _showUserForm(user: user),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.delete, size: 20, color: Colors.red),
                                  onPressed: () => _deleteUser(user['id']),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
        ),
      ],
    );
  }
}

class ManagersTab extends StatefulWidget {
  const ManagersTab({super.key});

  @override
  State<ManagersTab> createState() => _ManagersTabState();
}

class _ManagersTabState extends State<ManagersTab> {
  List<Map<String, dynamic>> _managers = [];
  List<Map<String, dynamic>> _clients = [];
  bool _isLoading = true;

  List<int> _parseClientAccess(dynamic clientAccess) {
    if (clientAccess == null) return [];
    
    try {
      if (clientAccess is String) {
        final decoded = jsonDecode(clientAccess);
        if (decoded is List) {
          return decoded.map((e) => e is int ? e : int.parse(e.toString())).toList();
        }
      } else if (clientAccess is List) {
        return clientAccess.map((e) => e is int ? e : int.parse(e.toString())).toList();
      }
    } catch (e) {
      debugPrint('Error parsing clientAccess: $e');
    }
    
    return [];
  }

  @override
  void initState() {
    super.initState();
    _loadManagers();
    _loadClients();
  }

  Future<void> _loadManagers() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _isLoading = true);

    try {
      final response = await ApiService.get('/api/users');
      final responseData = jsonDecode(response.body);
      
      // Extract list from response - handle both direct list and paginated responses
      final List usersList;
      if (responseData is List) {
        usersList = responseData;
      } else if (responseData is Map) {
        final dataField = responseData['data'];
        if (dataField is List) {
          usersList = dataField;
        } else {
          usersList = [];
        }
      } else {
        usersList = [];
      }
      
      setState(() {
        _managers = usersList
            .map((u) => u as Map<String, dynamic>)
            .where((user) => user['role'] == 'manager')
            .map((manager) {
              // Parse clientAccess if it's a string
              if (manager['clientAccess'] != null && manager['clientAccess'] is String) {
                try {
                  manager['clientAccess'] = jsonDecode(manager['clientAccess']);
                } catch (e) {
                  manager['clientAccess'] = [];
                }
              } else if (manager['clientAccess'] == null) {
                manager['clientAccess'] = [];
              }
              return manager;
            })
            .toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsManagersLoadError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _loadClients() async {
    try {
      final response = await ApiService.get('/api/clients');
      final responseData = jsonDecode(response.body);
      final clientsList = (responseData['data'] ?? responseData) as List;
      
      setState(() {
        _clients = clientsList.map((c) => c as Map<String, dynamic>).toList();
      });
    } catch (e) {
      // Silently fail - clients list is optional for display
    }
  }

  Future<void> _deleteManager(int managerId) async {
    final l = AppLocalizations.of(context)!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l.settingsUsersConfirmDelete),
        content: Text(l.settingsManagersConfirmMessage),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l.settingsUsersCancel),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: Text(l.settingsUsersDelete),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    try {
      final response = await ApiService.delete('/api/users/$managerId');
      
      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception(l.settingsManagersDeleteFailed);
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsManagersDeleteSuccess)),
        );
        _loadManagers();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsManagersDeleteError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showManagerForm({Map<String, dynamic>? manager}) {
    final l = AppLocalizations.of(context)!;
    debugPrint('[DEBUG] _showManagerForm called. Manager: ${manager != null ? jsonEncode(manager) : 'NULL'}');
    final isEdit = manager != null;
    final nameController = TextEditingController(text: manager?['name'] ?? '');
    final usernameController = TextEditingController(text: manager?['username'] ?? '');
    final passwordController = TextEditingController();
    final fiscalNameController = TextEditingController(text: manager?['fiscalName'] ?? '');
    final nifController = TextEditingController(text: manager?['nif'] ?? '');
    final fiscalAddressController = TextEditingController(text: manager?['fiscalAddress'] ?? '');
    final postalCodeController = TextEditingController(text: manager?['postalCode'] ?? '');
    final cityController = TextEditingController(text: manager?['city'] ?? '');
    final countryController = TextEditingController(text: manager?['country'] ?? 'PT');
    final phoneController = TextEditingController(text: manager?['phone'] ?? '');
    final invoiceEmailController = TextEditingController(text: manager?['invoiceEmail'] ?? '');
    
    // Client access selection - parse if string
    List<int> selectedClientIds = [];
    if (manager?['clientAccess'] != null) {
      if (manager!['clientAccess'] is String) {
        try {
          final parsed = jsonDecode(manager['clientAccess']);
          selectedClientIds = List<int>.from(parsed);
        } catch (e) {
          selectedClientIds = [];
        }
      } else if (manager['clientAccess'] is List) {
        selectedClientIds = List<int>.from(manager['clientAccess']);
      }
    }

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: Text(isEdit ? 'Editar Gestor' : l.settingsManagersNew),
          content: SizedBox(
            width: double.maxFinite,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(l.settingsCredentials, style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: nameController,
                    decoration: InputDecoration(
                      labelText: 'Nome *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: usernameController,
                    decoration: InputDecoration(
                      labelText: 'Usuário *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: passwordController,
                    obscureText: true,
                    decoration: InputDecoration(
                      labelText: isEdit ? 'Senha (deixe em branco para manter)' : 'Senha *',
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 20),
                  const Divider(),
                  const SizedBox(height: 12),
                  Text(l.settingsCompanyFiscalTitle, style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: fiscalNameController,
                    decoration: InputDecoration(
                      labelText: 'Razão Social / Nome Fiscal *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: nifController,
                    decoration: InputDecoration(
                      labelText: 'NIF / VAT *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: fiscalAddressController,
                    decoration: InputDecoration(
                      labelText: 'Morada Fiscal *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: postalCodeController,
                          decoration: InputDecoration(
                            labelText: 'Código Postal *',
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: cityController,
                          decoration: InputDecoration(
                            labelText: 'Cidade *',
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: countryController,
                    decoration: InputDecoration(
                      labelText: 'País *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: phoneController,
                    decoration: InputDecoration(
                      labelText: 'Telefone *',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: invoiceEmailController,
                    decoration: InputDecoration(
                      labelText: 'Email para Faturas *',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.emailAddress,
                  ),
                  const SizedBox(height: 20),
                  const Divider(),
                  const SizedBox(height: 12),
                  Text(l.settingsManagersClientAccess, style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Container(
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.grey.shade300),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    padding: const EdgeInsets.all(8),
                    constraints: const BoxConstraints(maxHeight: 200),
                    child: _clients.isEmpty
                        ? Center(child: Text(l.settingsManagersNoClients))
                        : ListView.builder(
                            shrinkWrap: true,
                            itemCount: _clients.length,
                            itemBuilder: (context, index) {
                              final client = _clients[index];
                              final clientId = client['id'] as int;
                              final isSelected = selectedClientIds.contains(clientId);
                              
                              return CheckboxListTile(
                                dense: true,
                                contentPadding: EdgeInsets.zero,
                                value: isSelected,
                                title: Text('${client['name']} - ${client['location'] ?? l.settingsUsersNA}', 
                                  style: const TextStyle(fontSize: 14)),
                                onChanged: (checked) {
                                  setDialogState(() {
                                    if (checked == true) {
                                      selectedClientIds.add(clientId);
                                    } else {
                                      selectedClientIds.remove(clientId);
                                    }
                                  });
                                },
                              );
                            },
                          ),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(l.settingsUsersCancel),
            ),
            ElevatedButton(
              onPressed: () async {
                final data = {
                  'name': nameController.text.trim(),
                  'username': usernameController.text.trim(),
                  'role': 'manager',
                  'fiscalName': fiscalNameController.text.trim(),
                  'nif': nifController.text.trim(),
                  'fiscalAddress': fiscalAddressController.text.trim(),
                  'postalCode': postalCodeController.text.trim(),
                  'city': cityController.text.trim(),
                  'country': countryController.text.trim(),
                  'phone': phoneController.text.trim(),
                  'invoiceEmail': invoiceEmailController.text.trim(),
                  'clientAccess': jsonEncode(selectedClientIds),
                };

                if (!isEdit || passwordController.text.isNotEmpty) {
                  data['password'] = passwordController.text;
                }

                try {
                  final response = isEdit
                      ? await ApiService.put('/api/users/${manager['id']}', data)
                      : await ApiService.post('/api/users', data);
                  
                  if (response.statusCode != 200 && response.statusCode != 201) {
                    throw Exception(l.settingsManagersSaveFailed);
                  }

                  if (context.mounted) {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(isEdit ? 'Gestor atualizado com sucesso' : 'Gestor criado com sucesso')),
                    );
                    _loadManagers();
                  }
                } catch (e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('${l.settingsCompanySaveError}: $e'), backgroundColor: Colors.red),
                    );
                  }
                }
              },
              child: Text(isEdit ? l.settingsUpdate : l.settingsBackupCreateButton),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Text(
                l.settingsTabManagers,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const Spacer(),
              ElevatedButton.icon(
                onPressed: () => _showManagerForm(),
                icon: const Icon(Icons.add, size: 20),
                label: Text(l.settingsManagersNew),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _isLoading
              ? const Center(child: CircularProgressIndicator())
              : _managers.isEmpty
                  ? Center(child: Text(l.settingsManagersNoManagers))
                  : ListView.builder(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: _managers.length,
                      itemBuilder: (context, index) {
                        final manager = _managers[index];
                        final clientAccess = _parseClientAccess(manager['clientAccess']);
                        
                        return Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ExpansionTile(
                            leading: CircleAvatar(
                              child: Text(manager['name'][0].toUpperCase()),
                            ),
                            title: Text(manager['name']),
                            subtitle: Text(manager['username']),
                            children: [
                              Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('NIF: ${manager['nif'] ?? l.settingsUsersNA}'),
                                    Text('Razão Social: ${manager['fiscalName'] ?? l.settingsUsersNA}'),
                                    Text('Morada: ${manager['fiscalAddress'] ?? l.settingsUsersNA}'),
                                    Text('Cidade: ${manager['city'] ?? l.settingsUsersNA}'),
                                    Text('Email Faturas: ${manager['invoiceEmail'] ?? l.settingsUsersNA}'),
                                    Text('Telefone: ${manager['phone'] ?? l.settingsUsersNA}'),
                                    
                                    if (clientAccess.isNotEmpty) ...[
                                      const SizedBox(height: 12),
                                      Text('Acesso aos clientes:', 
                                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                                      const SizedBox(height: 4),
                                      Wrap(
                                        spacing: 6,
                                        runSpacing: 6,
                                        children: clientAccess.map((clientId) {
                                          final client = _clients.firstWhere(
                                            (c) => c['id'] == clientId,
                                            orElse: () => {'name': 'Cliente #$clientId'},
                                          );
                                          return Chip(
                                            label: Text(client['name'] ?? l.settingsUsersNA,
                                              style: const TextStyle(fontSize: 11)),
                                            visualDensity: VisualDensity.compact,
                                            padding: const EdgeInsets.symmetric(horizontal: 4),
                                          );
                                        }).toList(),
                                      ),
                                    ],
                                    
                                    const SizedBox(height: 12),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.end,
                                      children: [
                                        GestureDetector(
                                          behavior: HitTestBehavior.opaque,
                                          onTap: () {
                                            debugPrint('[DEBUG] Editar gestor clicado: ${manager['name']}');
                                            debugPrint('[DEBUG] Manager data: ${jsonEncode(manager)}');
                                            _showManagerForm(manager: manager);
                                          },
                                          child: Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                            decoration: BoxDecoration(
                                              color: Colors.blue.withOpacity(0.1),
                                              borderRadius: BorderRadius.circular(8),
                                            ),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Icon(Icons.edit, size: 18, color: Colors.blue),
                                                SizedBox(width: 4),
                                                Text(l.settingsManagersEdit, style: TextStyle(color: Colors.blue)),
                                              ],
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        GestureDetector(
                                          behavior: HitTestBehavior.opaque,
                                          onTap: () {
                                            debugPrint('[DEBUG] Excluir gestor clicado: ${manager['name']}');
                                            _deleteManager(manager['id']);
                                          },
                                          child: Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                            decoration: BoxDecoration(
                                              color: Colors.red.withOpacity(0.1),
                                              borderRadius: BorderRadius.circular(8),
                                            ),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Icon(Icons.delete, size: 18, color: Colors.red),
                                                SizedBox(width: 4),
                                                Text(l.settingsUsersDelete, style: TextStyle(color: Colors.red)),
                                              ],
                                            ),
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
                      },
                    ),
        ),
      ],
    );
  }
}

class CompanyTab extends StatefulWidget {
  const CompanyTab({super.key});

  @override
  State<CompanyTab> createState() => _CompanyTabState();
}

class _CompanyTabState extends State<CompanyTab> {
  final _formKey = GlobalKey<FormState>();
  final _companyNameController = TextEditingController();
  final _tradeNameController = TextEditingController();
  final _nifController = TextEditingController();
  final _addressController = TextEditingController();
  final _postalCodeController = TextEditingController();
  final _cityController = TextEditingController();
  final _countryController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _websiteController = TextEditingController();
  final _invoicePrefixController = TextEditingController();
  final _defaultVatRateController = TextEditingController();
  final _vatExemptionReasonController = TextEditingController();
  final _atcudValidationCodeFTController = TextEditingController();
  final _atcudSeriesFTController = TextEditingController();
  final _atcudValidationCodeFRController = TextEditingController();
  final _atcudSeriesFRController = TextEditingController();
  final _atcudValidationCodeNCController = TextEditingController();
  final _atcudSeriesNCController = TextEditingController();
  final _atcudValidationCodeNDController = TextEditingController();
  final _atcudSeriesNDController = TextEditingController();
  final _bankNameController = TextEditingController();
  final _ibanController = TextEditingController();
  bool _isLoading = true;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _loadCompanySettings();
  }

  @override
  void dispose() {
    _companyNameController.dispose();
    _tradeNameController.dispose();
    _nifController.dispose();
    _addressController.dispose();
    _postalCodeController.dispose();
    _cityController.dispose();
    _countryController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _websiteController.dispose();
    _invoicePrefixController.dispose();
    _defaultVatRateController.dispose();
    _vatExemptionReasonController.dispose();
    _atcudValidationCodeFTController.dispose();
    _atcudSeriesFTController.dispose();
    _atcudValidationCodeFRController.dispose();
    _atcudSeriesFRController.dispose();
    _atcudValidationCodeNCController.dispose();
    _atcudSeriesNCController.dispose();
    _atcudValidationCodeNDController.dispose();
    _atcudSeriesNDController.dispose();
    _bankNameController.dispose();
    _ibanController.dispose();
    super.dispose();
  }

  Future<void> _loadCompanySettings() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _isLoading = true);

    try {
      final response = await ApiService.get('/api/company-settings');
      final responseData = jsonDecode(response.body);
      
      if (responseData != null && responseData is Map) {
        setState(() {
          _companyNameController.text = responseData['companyName'] ?? '';
          _tradeNameController.text = responseData['tradeName'] ?? '';
          _nifController.text = responseData['nif'] ?? '';
          _addressController.text = responseData['fiscalAddress'] ?? '';
          _postalCodeController.text = responseData['postalCode'] ?? '';
          _cityController.text = responseData['city'] ?? '';
          _countryController.text = responseData['country'] ?? 'PT';
          _emailController.text = responseData['email'] ?? '';
          _phoneController.text = responseData['phone'] ?? '';
          _websiteController.text = responseData['website'] ?? '';
          _invoicePrefixController.text = responseData['invoicePrefix'] ?? '';
          _defaultVatRateController.text = (responseData['defaultVatRate'] ?? 0).toString();
          _vatExemptionReasonController.text = responseData['vatExemptionReason'] ?? l.settingsCompanyFiscalReason;
          _atcudValidationCodeFTController.text = responseData['atcudValidationCodeFT'] ?? '';
          _atcudSeriesFTController.text = responseData['atcudSeriesFT'] ?? 'GSA-FT2025';
          _atcudValidationCodeFRController.text = responseData['atcudValidationCodeFR'] ?? '';
          _atcudSeriesFRController.text = responseData['atcudSeriesFR'] ?? 'GSA-FR2025';
          _atcudValidationCodeNCController.text = responseData['atcudValidationCodeNC'] ?? '';
          _atcudSeriesNCController.text = responseData['atcudSeriesNC'] ?? 'GSA-NC2025';
          _atcudValidationCodeNDController.text = responseData['atcudValidationCodeND'] ?? '';
          _atcudSeriesNDController.text = responseData['atcudSeriesND'] ?? 'GSA-ND2025';
          _bankNameController.text = responseData['bankName'] ?? '';
          _ibanController.text = responseData['iban'] ?? '';
        });
      }
    } catch (e) {
      // OK se não existir ainda
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _saveSettings() async {
    final l = AppLocalizations.of(context)!;
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      final data = {
        'companyName': _companyNameController.text.trim(),
        'tradeName': _tradeNameController.text.trim(),
        'nif': _nifController.text.trim(),
        'fiscalAddress': _addressController.text.trim(),
        'postalCode': _postalCodeController.text.trim(),
        'city': _cityController.text.trim(),
        'country': _countryController.text.trim(),
        'email': _emailController.text.trim(),
        'phone': _phoneController.text.trim(),
        'website': _websiteController.text.trim(),
        'invoicePrefix': _invoicePrefixController.text.trim(),
        'defaultVatRate': double.tryParse(_defaultVatRateController.text) ?? 0,
        'vatExemptionReason': _vatExemptionReasonController.text.trim(),
        'atcudValidationCodeFT': _atcudValidationCodeFTController.text.trim(),
        'atcudSeriesFT': _atcudSeriesFTController.text.trim(),
        'atcudValidationCodeFR': _atcudValidationCodeFRController.text.trim(),
        'atcudSeriesFR': _atcudSeriesFRController.text.trim(),
        'atcudValidationCodeNC': _atcudValidationCodeNCController.text.trim(),
        'atcudSeriesNC': _atcudSeriesNCController.text.trim(),
        'atcudValidationCodeND': _atcudValidationCodeNDController.text.trim(),
        'atcudSeriesND': _atcudSeriesNDController.text.trim(),
        'bankName': _bankNameController.text.trim(),
        'iban': _ibanController.text.trim(),
      };

      final response = await ApiService.post('/api/company-settings', data);
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception(l.settingsCompanySaveFailed);
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsCompanySaveSuccess)),
        );
        _loadCompanySettings();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsCompanySaveError}: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.business, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        l.settingsCompanyTitle,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _companyNameController,
                    decoration: InputDecoration(
                      labelText: 'Nome da Empresa (Razão Social) *',
                      border: OutlineInputBorder(),
                    ),
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return l.settingsPasswordFieldRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _tradeNameController,
                    decoration: InputDecoration(
                      labelText: 'Nome Comercial',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _nifController,
                    decoration: InputDecoration(
                      labelText: 'NIF *',
                      border: OutlineInputBorder(),
                    ),
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return l.settingsPasswordFieldRequired;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _addressController,
                    decoration: InputDecoration(
                      labelText: 'Morada Fiscal',
                      border: OutlineInputBorder(),
                    ),
                    maxLines: 2,
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          controller: _postalCodeController,
                          decoration: InputDecoration(
                            labelText: l.settingsManagersPostalCode,
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextFormField(
                          controller: _cityController,
                          decoration: InputDecoration(
                            labelText: l.settingsManagersCity,
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _countryController,
                    decoration: InputDecoration(
                      labelText: 'País',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _emailController,
                    decoration: InputDecoration(
                      labelText: 'Email',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.emailAddress,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _phoneController,
                    decoration: InputDecoration(
                      labelText: l.settingsManagersPhone,
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.phone,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _websiteController,
                    decoration: InputDecoration(
                      labelText: 'Website',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.url,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.receipt_long, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        'Configurações Fiscais',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _invoicePrefixController,
                    decoration: InputDecoration(
                      labelText: 'Prefixo da Fatura',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _defaultVatRateController,
                    decoration: InputDecoration(
                      labelText: 'Taxa de IVA Padrão (%)',
                      border: OutlineInputBorder(),
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _vatExemptionReasonController,
                    decoration: InputDecoration(
                      labelText: 'Motivo de Isenção de IVA',
                      border: OutlineInputBorder(),
                    ),
                    maxLines: 2,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.verified_user, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        l.settingsCompanyAtcudTitle,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Fatura (FT)',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _atcudValidationCodeFTController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudValidationFT,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _atcudSeriesFTController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudSeriesFT,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Fatura Recibo (FR)',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _atcudValidationCodeFRController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudValidationFR,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _atcudSeriesFRController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudSeriesFR,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Nota de Crédito (NC)',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _atcudValidationCodeNCController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudValidationNC,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _atcudSeriesNCController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudSeriesNC,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Nota de Débito (ND)',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _atcudValidationCodeNDController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudValidationND,
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _atcudSeriesNDController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyAtcudSeriesND,
                      border: OutlineInputBorder(),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.account_balance, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        l.settingsCompanyBankData,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _bankNameController,
                    decoration: InputDecoration(
                      labelText: 'Nome do Banco',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _ibanController,
                    decoration: InputDecoration(
                      labelText: l.settingsCompanyIBAN,
                      border: OutlineInputBorder(),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          ElevatedButton.icon(
            onPressed: _isSaving ? null : _saveSettings,
            icon: const Icon(Icons.save),
            label: Text(_isSaving ? l.settingsProfileSaving : l.settingsCompanySaveButton),
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.all(16),
              minimumSize: const Size(double.infinity, 50),
            ),
          ),
        ],
      ),
    );
  }
}

class BackupTab extends StatefulWidget {
  const BackupTab({super.key});

  @override
  State<BackupTab> createState() => _BackupTabState();
}

class _BackupTabState extends State<BackupTab> {
  List<Map<String, dynamic>> _backups = [];
  bool _isLoading = true;
  bool _isCreating = false;

  @override
  void initState() {
    super.initState();
    _loadBackups();
  }

  Future<void> _loadBackups() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _isLoading = true);

    try {
      final response = await ApiService.get('/api/backups');
      final responseData = jsonDecode(response.body);
      
      if (responseData is List) {
        setState(() {
          _backups = responseData.map((b) => b as Map<String, dynamic>).toList();
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsBackupLoadError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _createBackup() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _isCreating = true);

    try {
      final response = await ApiService.post('/api/backups', {});
      
      if (response.statusCode != 200 && response.statusCode != 201) {
        throw Exception(l.settingsBackupCreateFailed);
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l.settingsBackupCreateSuccess)),
        );
        _loadBackups();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsBackupCreateError}: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      setState(() => _isCreating = false);
    }
  }

  Future<void> _downloadBackup(String filename) async {
    final l = AppLocalizations.of(context)!;
    try {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.settingsBackupDownloadStart)),
      );

      // Get backup file from API
      final response = await ApiService.get('/api/backups/$filename');
      
      if (response.statusCode != 200) {
        throw Exception('Falha ao baixar backup');
      }

      // Get downloads directory
      final directory = await getDownloadsDirectory() ?? await getApplicationDocumentsDirectory();
      final filePath = '${directory.path}/$filename';
      
      // Save file
      final file = File(filePath);
      await file.writeAsBytes(response.bodyBytes);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Backup salvo em: ${directory.path}')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l.settingsBackupDownloadError}: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  String _formatFileSize(int bytes) {
    if (bytes < 1024) return '$bytes B';
    if (bytes < 1024 * 1024) return '${(bytes / 1024).toStringAsFixed(1)} KB';
    return '${(bytes / (1024 * 1024)).toStringAsFixed(1)} MB';
  }

  String _formatDate(String dateStr) {
    try {
      final date = DateTime.parse(dateStr);
      return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
    } catch (e) {
      return dateStr;
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.backup, size: 20),
                    const SizedBox(width: 8),
                    Text(
                      l.settingsBackupAutoTitle,
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l.settingsBackupAutoDaily, style: TextStyle(fontWeight: FontWeight.w500)),
                          const SizedBox(height: 4),
                          Text(
                            'Próximo backup: 23:00',
                            style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.green.withOpacity(0.1),
                        border: Border.all(color: Colors.green),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        l.settingsCompanyFiscalActive,
                        style: TextStyle(color: Colors.green, fontSize: 12),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                ElevatedButton.icon(
                  onPressed: _isCreating ? null : _createBackup,
                  icon: const Icon(Icons.add),
                  label: Text(_isCreating ? l.settingsBackupCreating : l.settingsBackupManualTitle),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.all(16),
                    minimumSize: const Size(double.infinity, 50),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l.settingsBackupAvailable,
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 16),
                if (_isLoading)
                  const Center(child: CircularProgressIndicator())
                else if (_backups.isEmpty)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(32),
                      child: Column(
                        children: [
                          Icon(Icons.backup, size: 48, color: Colors.grey[400]),
                          const SizedBox(height: 16),
                          Text(l.settingsBackupNoBackups),
                          const SizedBox(height: 8),
                          Text(
                            l.settingsBackupFirstCreate,
                            style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                          ),
                        ],
                      ),
                    ),
                  )
                else
                  ...List.generate(_backups.length, (index) {
                    final backup = _backups[index];
                    return Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        border: Border.all(color: Colors.grey[300]!),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  backup['filename'] ?? 'backup.db',
                                  style: const TextStyle(fontWeight: FontWeight.w500),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${_formatDate(backup['date'] ?? '')} • ${_formatFileSize(backup['size'] ?? 0)}',
                                  style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.download, size: 20),
                            onPressed: () => _downloadBackup(backup['filename']),
                          ),
                        ],
                      ),
                    );
                  }),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
