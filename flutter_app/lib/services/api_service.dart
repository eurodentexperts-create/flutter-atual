import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiService {
  static const String baseUrl = 'https://eurodentexperts.replit.app';
  static const Duration _timeout = Duration(seconds: 30);
  
  static FlutterSecureStorage? _storageInstance;
  
  static FlutterSecureStorage get _storage {
    _storageInstance ??= const FlutterSecureStorage(
      aOptions: AndroidOptions(
        encryptedSharedPreferences: true,
      ),
    );
    return _storageInstance!;
  }

  static Future<String?> getAccessToken() async {
    return await _storage.read(key: 'accessToken');
  }

  static Future<String?> getRefreshToken() async {
    return await _storage.read(key: 'refreshToken');
  }

  static Future<void> saveTokens(String accessToken, String refreshToken) async {
    await _storage.write(key: 'accessToken', value: accessToken);
    await _storage.write(key: 'refreshToken', value: refreshToken);
  }

  static Future<void> clearTokens() async {
    await _storage.delete(key: 'accessToken');
    await _storage.delete(key: 'refreshToken');
  }

  static Future<Map<String, String>> getHeaders({bool includeAuth = true}) async {
    final headers = {
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      final token = await getAccessToken();
      if (token != null) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    return headers;
  }

  static Future<http.Response> get(String endpoint, {bool includeAuth = true}) async {
    try {
      final headers = await getHeaders(includeAuth: includeAuth);
      final response = await http.get(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
      ).timeout(_timeout);

      // Only try to refresh token if this request requires authentication
      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth);
          return await http.get(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
          ).timeout(_timeout);
        }
      }

      return response;
    } on SocketException {
      throw Exception('Sem conexão com a internet');
    } on TimeoutException {
      throw Exception('Tempo de requisição esgotado');
    } catch (e) {
      throw Exception('Erro na requisição: $e');
    }
  }

  static Future<http.Response> post(
    String endpoint,
    Map<String, dynamic> body, {
    bool includeAuth = true,
  }) async {
    try {
      final headers = await getHeaders(includeAuth: includeAuth);
      final response = await http.post(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
        body: jsonEncode(body),
      ).timeout(_timeout);

      // Only try to refresh token if this request requires authentication
      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth);
          return await http.post(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
        }
      }

      return response;
    } on SocketException {
      throw Exception('Sem conexão com a internet');
    } on TimeoutException {
      throw Exception('Tempo de requisição esgotado');
    } catch (e) {
      throw Exception('Erro na requisição: $e');
    }
  }

  static Future<http.Response> put(
    String endpoint,
    Map<String, dynamic> body, {
    bool includeAuth = true,
  }) async {
    try {
      final headers = await getHeaders(includeAuth: includeAuth);
      final response = await http.put(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
        body: jsonEncode(body),
      ).timeout(_timeout);

      // Only try to refresh token if this request requires authentication
      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth);
          return await http.put(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
        }
      }

      return response;
    } on SocketException {
      throw Exception('Sem conexão com a internet');
    } on TimeoutException {
      throw Exception('Tempo de requisição esgotado');
    } catch (e) {
      throw Exception('Erro na requisição: $e');
    }
  }

  static Future<http.Response> delete(String endpoint, {bool includeAuth = true}) async {
    try {
      final headers = await getHeaders(includeAuth: includeAuth);
      final response = await http.delete(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
      ).timeout(_timeout);

      // Only try to refresh token if this request requires authentication
      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth);
          return await http.delete(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
          ).timeout(_timeout);
        }
      }

      return response;
    } on SocketException {
      throw Exception('Sem conexão com a internet');
    } on TimeoutException {
      throw Exception('Tempo de requisição esgotado');
    } catch (e) {
      throw Exception('Erro na requisição: $e');
    }
  }

  static Future<bool> refreshAccessToken() async {
    try {
      final refreshToken = await getRefreshToken();
      if (refreshToken == null) return false;

      final response = await http.post(
        Uri.parse('$baseUrl/api/auth/refresh'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'refreshToken': refreshToken}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        await _storage.write(key: 'accessToken', value: data['accessToken']);
        return true;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  static dynamic handleResponse(http.Response response) {
    try {
      if (response.statusCode >= 200 && response.statusCode < 300) {
        if (response.body.isEmpty) return null;
        return jsonDecode(response.body);
      } else {
        try {
          final error = jsonDecode(response.body);
          throw Exception(error['message'] ?? 'Erro desconhecido');
        } catch (e) {
          throw Exception('Erro na resposta do servidor: ${response.statusCode}');
        }
      }
    } catch (e) {
      if (e is Exception) rethrow;
      throw Exception('Erro ao processar resposta: $e');
    }
  }
}
