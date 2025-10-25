import 'package:flutter/material.dart';
import '../models/budget.dart';
import '../services/api_service.dart';

class BudgetProvider with ChangeNotifier {
  List<Budget> _budgets = [];
  bool _isLoading = false;

  List<Budget> get budgets => _budgets;
  bool get isLoading => _isLoading;

  Future<void> fetchBudgets() async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await ApiService.get('/api/budgets');
      final responseData = ApiService.handleResponse(response);
      final data = ApiService.extractList(responseData);
      
      _budgets = data.map((json) => Budget.fromJson(json)).toList();
    } catch (e) {
      rethrow;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<Budget> getBudgetById(int id) async {
    try {
      final response = await ApiService.get('/api/budgets/$id');
      final data = ApiService.handleResponse(response);
      return Budget.fromJson(data);
    } catch (e) {
      rethrow;
    }
  }

  Future<void> createBudget(Map<String, dynamic> budgetData) async {
    try {
      final response = await ApiService.post('/api/budgets', budgetData);
      final data = ApiService.handleResponse(response);
      final newBudget = Budget.fromJson(data);
      
      _budgets.insert(0, newBudget);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateBudget(int id, Map<String, dynamic> budgetData) async {
    try {
      final response = await ApiService.patch('/api/budgets/$id', budgetData);
      final data = ApiService.handleResponse(response);
      final updatedBudget = Budget.fromJson(data);
      
      final index = _budgets.indexWhere((b) => b.id == id);
      if (index != -1) {
        _budgets[index] = updatedBudget;
        notifyListeners();
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> deleteBudget(int id) async {
    try {
      await ApiService.delete('/api/budgets/$id');
      
      _budgets.removeWhere((b) => b.id == id);
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
}
