import 'package:flutter/material.dart';
import '../models/client.dart';
import '../services/api_service.dart';

class ClientProvider with ChangeNotifier {
  List<Client> _clients = [];
  bool _isLoading = false;

  List<Client> get clients => _clients;
  bool get isLoading => _isLoading;

  Future<void> fetchClients() async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await ApiService.get('/api/clients');
      final data = ApiService.handleResponse(response);
      
      // Handle both formats: direct array OR paginated {data: {items: [...]}}
      List<dynamic> clientsList;
      if (data is List) {
        clientsList = data;
      } else if (data is Map) {
        if (data.containsKey('data')) {
          final dataField = data['data'];
          if (dataField is List) {
            clientsList = dataField;
          } else if (dataField is Map && dataField.containsKey('items')) {
            clientsList = dataField['items'] as List;
          } else {
            clientsList = [];
          }
        } else {
          clientsList = [];
        }
      } else {
        clientsList = [];
      }
      
      _clients = clientsList.map((json) => Client.fromJson(json)).toList();
    } catch (e) {
      rethrow;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> createClient(String name, String location) async {
    try {
      final response = await ApiService.post(
        '/api/clients',
        {'name': name, 'location': location},
      );
      
      final data = ApiService.handleResponse(response);
      final newClient = Client.fromJson(data);
      
      _clients.add(newClient);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateClient(int id, String name, String location) async {
    try {
      final response = await ApiService.put(
        '/api/clients/$id',
        {'name': name, 'location': location},
      );
      
      final data = ApiService.handleResponse(response);
      final updatedClient = Client.fromJson(data);
      
      final index = _clients.indexWhere((c) => c.id == id);
      if (index != -1) {
        _clients[index] = updatedClient;
        notifyListeners();
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> deleteClient(int id) async {
    try {
      await ApiService.delete('/api/clients/$id');
      
      _clients.removeWhere((c) => c.id == id);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
}
