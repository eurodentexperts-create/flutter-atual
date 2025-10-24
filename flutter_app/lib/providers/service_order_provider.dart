import 'package:flutter/material.dart';
import '../models/service_order.dart';
import '../services/api_service.dart';

class ServiceOrderProvider with ChangeNotifier {
  List<ServiceOrder> _serviceOrders = [];
  bool _isLoading = false;

  List<ServiceOrder> get serviceOrders => _serviceOrders;
  bool get isLoading => _isLoading;

  Future<void> fetchServiceOrders() async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await ApiService.get('/api/service-orders');
      final data = ApiService.handleResponse(response);
      
      // Handle both formats: direct array OR paginated {data: {items: [...]}}
      List<dynamic> ordersList;
      if (data is List) {
        ordersList = data;
      } else if (data is Map) {
        if (data.containsKey('data')) {
          final dataField = data['data'];
          if (dataField is List) {
            ordersList = dataField;
          } else if (dataField is Map && dataField.containsKey('items')) {
            ordersList = dataField['items'] as List;
          } else {
            ordersList = [];
          }
        } else {
          ordersList = [];
        }
      } else {
        ordersList = [];
      }
      
      _serviceOrders = ordersList.map((json) => ServiceOrder.fromJson(json)).toList();
    } catch (e) {
      rethrow;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> createServiceOrder(Map<String, dynamic> orderData) async {
    try {
      final response = await ApiService.post('/api/service-orders', orderData);
      final data = ApiService.handleResponse(response);
      final newOrder = ServiceOrder.fromJson(data);
      
      _serviceOrders.insert(0, newOrder);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateServiceOrder(int id, Map<String, dynamic> orderData) async {
    try {
      final response = await ApiService.put('/api/service-orders/$id', orderData);
      final data = ApiService.handleResponse(response);
      final updatedOrder = ServiceOrder.fromJson(data);
      
      final index = _serviceOrders.indexWhere((o) => o.id == id);
      if (index != -1) {
        _serviceOrders[index] = updatedOrder;
        notifyListeners();
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateStatus(int id, String status) async {
    try {
      await ApiService.put('/api/service-orders/$id/status', {'status': status});
      
      final index = _serviceOrders.indexWhere((o) => o.id == id);
      if (index != -1) {
        await fetchServiceOrders();
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> deleteServiceOrder(int id) async {
    try {
      await ApiService.delete('/api/service-orders/$id');
      
      _serviceOrders.removeWhere((o) => o.id == id);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
}
