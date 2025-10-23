import 'package:flutter/material.dart';
import '../models/user.dart';
import '../services/api_service.dart';

class AuthProvider with ChangeNotifier {
  User? _user;
  bool _isLoading = false;
  bool _isAuthenticated = false;

  User? get user => _user;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _isAuthenticated;

  Future<void> checkAuth() async {
    _isLoading = true;
    notifyListeners();

    try {
      final token = await ApiService.getAccessToken();
      if (token != null) {
        await fetchCurrentUser();
      }
    } catch (e) {
      _isAuthenticated = false;
    }

    _isLoading = false;
    notifyListeners();
  }

  Future<bool> login(String username, String password) async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await ApiService.post(
        '/api/login',
        {'username': username, 'password': password},
        includeAuth: false,
      );

      final data = ApiService.handleResponse(response);
      
      // Validate tokens before saving (prevent null→String cast errors)
      final accessToken = data['accessToken'] as String?;
      final refreshToken = data['refreshToken'] as String?;
      
      if (accessToken == null || accessToken.isEmpty) {
        throw Exception('Resposta inválida: token de acesso ausente');
      }
      if (refreshToken == null || refreshToken.isEmpty) {
        throw Exception('Resposta inválida: token de atualização ausente');
      }
      
      await ApiService.saveTokens(accessToken, refreshToken);

      _user = User.fromJson(data['user']);
      _isAuthenticated = true;
      
      _isLoading = false;
      notifyListeners();
      
      return true;
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> fetchCurrentUser() async {
    try {
      final response = await ApiService.get('/api/user');
      final data = ApiService.handleResponse(response);
      
      _user = User.fromJson(data);
      _isAuthenticated = true;
      notifyListeners();
    } catch (e) {
      _isAuthenticated = false;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> logout() async {
    try {
      await ApiService.post('/api/logout', {});
    } catch (e) {
      // Ignore logout errors, continue with local cleanup
    }

    await ApiService.clearTokens();
    _user = null;
    _isAuthenticated = false;
    notifyListeners();
  }
}
