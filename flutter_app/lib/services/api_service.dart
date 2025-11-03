import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import '../utils/logger.dart';
import '../utils/error_messages.dart';

// Custom exception for warm-up/HTML responses
class _WarmupException implements Exception {
  final String message;
  _WarmupException(this.message);
  
  @override
  String toString() => message;
}

class ApiService {
  // F-S1 FIX: API URL now loaded from environment variables instead of hardcoded
  static String get baseUrl {
    try {
      if (dotenv.isInitialized) {
        return dotenv.env['API_BASE_URL'] ?? 'https://eurodentexpert.replit.app';
      }
    } catch (e) {
      // Fallback if dotenv is not initialized
    }
    return 'https://eurodentexpert.replit.app';
  }
  static const Duration _timeout = Duration(seconds: 15);
  static const int _maxRetries = 3;
  static const Duration _retryDelay = Duration(seconds: 2);
  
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
  
  static Future<String?> getCsrfToken() async {
    return await _storage.read(key: 'csrfToken');
  }
  
  static Future<String?> getCsrfCookie() async {
    return await _storage.read(key: 'csrfCookie');
  }

  static Future<void> saveTokens(String accessToken, String refreshToken) async {
    await _storage.write(key: 'accessToken', value: accessToken);
    await _storage.write(key: 'refreshToken', value: refreshToken);
  }
  
  static Future<void> saveCsrfToken(String csrfToken) async {
    await _storage.write(key: 'csrfToken', value: csrfToken);
  }
  
  static Future<void> saveCsrfCookie(String csrfCookie) async {
    await _storage.write(key: 'csrfCookie', value: csrfCookie);
  }
  
  // Cookie Jar - stores ALL cookies received from server
  static Future<Map<String, String>> getAllCookies() async {
    final cookiesJson = await _storage.read(key: 'cookieJar');
    if (cookiesJson == null || cookiesJson.isEmpty) return {};
    try {
      final decoded = jsonDecode(cookiesJson);
      return Map<String, String>.from(decoded);
    } catch (e) {
      return {};
    }
  }
  
  static Future<void> saveCookie(String cookieName, String cookieValue) async {
    final cookies = await getAllCookies();
    cookies[cookieName] = cookieValue;
    await _storage.write(key: 'cookieJar', value: jsonEncode(cookies));
  }
  
  static Future<void> saveCookiesFromResponse(http.Response response) async {
    final setCookieHeader = response.headers['set-cookie'];
    if (setCookieHeader == null) return;
    
    // Split multiple cookies (can be comma-separated)
    final cookieStrings = setCookieHeader.split(RegExp(r',(?=[^;]+;)'));
    
    for (final cookieString in cookieStrings) {
      final parts = cookieString.split(';');
      if (parts.isEmpty) continue;
      
      // CRITICAL FIX: Store only the value, not name=value
      final cookiePair = parts[0].trim().split('=');
      if (cookiePair.length >= 2) {
        final name = cookiePair[0];
        // Join remaining parts in case value contains '='
        final value = cookiePair.sublist(1).join('=');
        await saveCookie(name, value);
      }
    }
  }
  
  static String _buildCookieHeader(Map<String, String> cookies) {
    // Build proper cookie header: name1=value1; name2=value2
    return cookies.entries.map((e) => '${e.key}=${e.value}').join('; ');
  }

  static Future<void> clearTokens() async {
    await _storage.delete(key: 'accessToken');
    await _storage.delete(key: 'refreshToken');
    await _storage.delete(key: 'csrfToken');
    await _storage.delete(key: 'csrfCookie');
    await _storage.delete(key: 'cookieJar');
  }
  
  static String? _extractCookieFromResponse(http.Response response, String cookieName) {
    final cookies = response.headers['set-cookie'];
    if (cookies == null) return null;
    
    final cookieList = cookies.split(',');
    for (final cookie in cookieList) {
      if (cookie.trim().startsWith('$cookieName=')) {
        final cookieValue = cookie.split(';')[0];
        return cookieValue;
      }
    }
    return null;
  }
  
  static Future<String> _fetchCsrfToken() async {
    try {
      Logger.log('Fetching CSRF token from $baseUrl/api/csrf-token', tag: 'API');
      final response = await http.get(
        Uri.parse('$baseUrl/api/csrf-token'),
        headers: await getHeaders(includeAuth: false, includeCsrf: false),
      ).timeout(_timeout);
      
      Logger.log('CSRF token response: ${response.statusCode}', tag: 'API');
      
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final token = data['csrfToken'];
        await saveCsrfToken(token);
        Logger.log('CSRF token saved successfully', tag: 'API');
        
        // CRITICAL FIX: Save ALL cookies from response to cookie jar
        await saveCookiesFromResponse(response);
        
        final csrfCookie = _extractCookieFromResponse(response, '_csrf');
        if (csrfCookie != null) {
          await saveCsrfCookie(csrfCookie); // Keep for legacy compatibility
          Logger.log('CSRF cookie saved to jar successfully', tag: 'API');
        } else {
          Logger.log('No CSRF cookie found in response', tag: 'API');
        }
        
        return token;
      }
    } catch (e) {
      Logger.error('Failed to fetch CSRF token', error: e, tag: 'API');
    }
    return '';
  }

  static Future<Map<String, String>> getHeaders({bool includeAuth = true, bool includeCsrf = false}) async {
    final headers = {
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      final token = await getAccessToken();
      if (token != null) {
        headers['Authorization'] = 'Bearer $token';
      }
    }
    
    if (includeCsrf) {
      var csrfToken = await getCsrfToken();
      
      if (csrfToken == null || csrfToken.isEmpty) {
        csrfToken = await _fetchCsrfToken();
      }
      
      if (csrfToken != null && csrfToken.isNotEmpty) {
        headers['X-CSRF-Token'] = csrfToken;
      }
    }
    
    // CRITICAL FIX: Load cookies AFTER fetching CSRF to include fresh cookies
    final allCookies = await getAllCookies();
    
    // Build complete cookie header from all stored cookies
    if (allCookies.isNotEmpty) {
      headers['Cookie'] = _buildCookieHeader(allCookies);
    }

    return headers;
  }

  static Future<T> _retryRequest<T>(
    Future<T> Function() request, {
    bool shouldRetry = true,
  }) async {
    if (!shouldRetry) return await request();

    int attempts = 0;
    while (attempts < _maxRetries) {
      try {
        return await request();
      } on SocketException {
        attempts++;
        if (attempts >= _maxRetries) {
          throw Exception('Sem conexão com a internet');
        }
        await Future.delayed(_retryDelay * attempts);
      } on TimeoutException {
        attempts++;
        if (attempts >= _maxRetries) {
          throw Exception('Tempo de requisição esgotado');
        }
        await Future.delayed(_retryDelay * attempts);
      } catch (e) {
        if (e is _WarmupException) {
          attempts++;
          if (attempts >= _maxRetries) rethrow;
          await Future.delayed(_retryDelay * attempts);
        } else {
          rethrow;
        }
      }
    }
    throw Exception('Falha após $attempts tentativas');
  }

  static Future<http.Response> get(String endpoint, {bool includeAuth = true}) async {
    return _retryRequest(() async {
      final headers = await getHeaders(includeAuth: includeAuth);
      final response = await http.get(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
      ).timeout(_timeout);

      // Save cookies from response
      await saveCookiesFromResponse(response);

      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth);
          final retryResponse = await http.get(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
          ).timeout(_timeout);
          await saveCookiesFromResponse(retryResponse);
          return retryResponse;
        }
      }

      return response;
    });
  }

  static Future<http.Response> post(
    String endpoint,
    Map<String, dynamic> body, {
    bool includeAuth = true,
  }) async {
    return _retryRequest(() async {
      try {
        final needsCsrf = includeAuth && !endpoint.contains('/login') && !endpoint.contains('/auth/');
        Logger.log('POST $endpoint - needsCsrf: $needsCsrf', tag: 'API');
        
        final headers = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
        Logger.log('POST $endpoint - headers ready, making request', tag: 'API');
        
        var response = await http.post(
          Uri.parse('$baseUrl$endpoint'),
          headers: headers,
          body: jsonEncode(body),
        ).timeout(_timeout);
        
        Logger.log('POST $endpoint - response: ${response.statusCode}', tag: 'API');
        
        // Save cookies from response
        await saveCookiesFromResponse(response);
        
        // Retry with new CSRF token if invalid
        if (response.statusCode == 403 && response.body.contains('csrf')) {
          Logger.log('POST $endpoint - 403 CSRF error, retrying', tag: 'API');
          final newCsrfToken = await _fetchCsrfToken();
          if (newCsrfToken.isNotEmpty) {
            final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
            response = await http.post(
              Uri.parse('$baseUrl$endpoint'),
              headers: newHeaders,
              body: jsonEncode(body),
            ).timeout(_timeout);
            await saveCookiesFromResponse(response);
          }
        }

        if (response.statusCode == 401 && includeAuth) {
          final refreshed = await refreshAccessToken();
          if (refreshed) {
            final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
            response = await http.post(
              Uri.parse('$baseUrl$endpoint'),
              headers: newHeaders,
              body: jsonEncode(body),
            ).timeout(_timeout);
            await saveCookiesFromResponse(response);
          }
        }

        return response;
      } catch (e) {
        Logger.error('POST $endpoint failed', error: e, tag: 'API');
        rethrow;
      }
    }, shouldRetry: endpoint != '/api/login');
  }

  static Future<http.Response> put(
    String endpoint,
    Map<String, dynamic> body, {
    bool includeAuth = true,
  }) async {
    return _retryRequest(() async {
      final needsCsrf = includeAuth;
      final headers = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
      var response = await http.put(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
        body: jsonEncode(body),
      ).timeout(_timeout);
      
      // Save cookies from response
      await saveCookiesFromResponse(response);
      
      // Retry with new CSRF token if invalid
      if (response.statusCode == 403 && response.body.contains('csrf')) {
        final newCsrfToken = await _fetchCsrfToken();
        if (newCsrfToken.isNotEmpty) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.put(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.put(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      return response;
    });
  }

  static Future<http.Response> patch(
    String endpoint,
    Map<String, dynamic> body, {
    bool includeAuth = true,
  }) async {
    return _retryRequest(() async {
      final needsCsrf = includeAuth;
      final headers = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
      var response = await http.patch(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
        body: jsonEncode(body),
      ).timeout(_timeout);
      
      // Save cookies from response
      await saveCookiesFromResponse(response);
      
      // Retry with new CSRF token if invalid
      if (response.statusCode == 403 && response.body.contains('csrf')) {
        final newCsrfToken = await _fetchCsrfToken();
        if (newCsrfToken.isNotEmpty) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.patch(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.patch(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
            body: jsonEncode(body),
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      return response;
    });
  }

  static Future<http.Response> delete(String endpoint, {bool includeAuth = true}) async {
    return _retryRequest(() async {
      final needsCsrf = includeAuth;
      final headers = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
      var response = await http.delete(
        Uri.parse('$baseUrl$endpoint'),
        headers: headers,
      ).timeout(_timeout);
      
      // Save cookies from response
      await saveCookiesFromResponse(response);
      
      // Retry with new CSRF token if invalid
      if (response.statusCode == 403 && response.body.contains('csrf')) {
        final newCsrfToken = await _fetchCsrfToken();
        if (newCsrfToken.isNotEmpty) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.delete(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      if (response.statusCode == 401 && includeAuth) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          final newHeaders = await getHeaders(includeAuth: includeAuth, includeCsrf: needsCsrf);
          response = await http.delete(
            Uri.parse('$baseUrl$endpoint'),
            headers: newHeaders,
          ).timeout(_timeout);
          await saveCookiesFromResponse(response);
          return response;
        }
      }

      return response;
    });
  }

  static Future<bool> refreshAccessToken() async {
    try {
      final refreshToken = await getRefreshToken();
      if (refreshToken == null) return false;

      // CRITICAL: Send cookies with refresh request
      final allCookies = await getAllCookies();
      final headers = {'Content-Type': 'application/json'};
      if (allCookies.isNotEmpty) {
        headers['Cookie'] = _buildCookieHeader(allCookies);
      }

      final response = await http.post(
        Uri.parse('$baseUrl/api/auth/refresh'),
        headers: headers,
        body: jsonEncode({'refreshToken': refreshToken}),
      );

      // Save cookies from refresh response
      await saveCookiesFromResponse(response);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // CRITICAL: Save BOTH tokens - backend uses token rotation
        await _storage.write(key: 'accessToken', value: data['accessToken']);
        if (data['refreshToken'] != null) {
          await _storage.write(key: 'refreshToken', value: data['refreshToken']);
        }
        return true;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  static dynamic handleResponse(http.Response response) {
    try {
      // Check if response body is empty
      if (response.body.isEmpty) {
        if (response.statusCode >= 200 && response.statusCode < 300) {
          return null;
        }
        throw Exception('Resposta vazia do servidor (${response.statusCode})');
      }

      // Check content-type header to detect HTML responses (Replit warm-up pages)
      final contentType = response.headers['content-type'] ?? '';
      if (contentType.contains('text/html')) {
        // This happens during Replit cold-start - throw specific error for retry
        throw _WarmupException('Servidor em inicialização - tente novamente');
      }

      // Check if response is HTML (error page)
      final trimmedBody = response.body.trim();
      if (trimmedBody.startsWith('<') || trimmedBody.startsWith('<!DOCTYPE')) {
        throw _WarmupException('Servidor em inicialização - tente novamente');
      }

      // Try to parse JSON
      dynamic data;
      try {
        data = jsonDecode(response.body);
      } on FormatException {
        // If JSON parsing fails, use the plain text as error message
        if (response.statusCode >= 200 && response.statusCode < 300) {
          // Success status with non-JSON body is unusual, but return the text
          return response.body;
        } else {
          // Error status with plain text - use it as error message
          throw Exception('Erro (${response.statusCode}): ${response.body.length > 100 ? response.body.substring(0, 100) + "..." : response.body}');
        }
      }

      // Check status code
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return data;
      } else {
        // Extract backend message if available
        final backendMessage = data is Map ? (data['message'] ?? data['error']) : null;
        // Use ErrorMessages utility to get user-friendly message
        final errorMessage = ErrorMessages.getMessageByStatusCode(
          response.statusCode,
          backendMessage: backendMessage,
        );
        throw Exception(errorMessage);
      }
    } catch (e) {
      if (e is Exception) rethrow;
      throw Exception('Erro ao processar resposta: $e');
    }
  }

  /// Extracts a list from API response data that can be in multiple formats:
  /// - Direct array: [...]
  /// - Paginated object: {data: [...]}
  /// - Paginated object with items: {data: {items: [...]}}
  /// 
  /// Returns an empty list if the format doesn't match any expected pattern.
  static List<dynamic> extractList(dynamic data) {
    if (data is List) {
      return data;
    } else if (data is Map) {
      if (data.containsKey('data')) {
        final dataField = data['data'];
        if (dataField is List) {
          return dataField;
        } else if (dataField is Map && dataField.containsKey('items')) {
          return dataField['items'] as List;
        }
      }
    }
    return [];
  }

  /// Extracts data from HTTP response
  static dynamic extractData(http.Response response) {
    if (response.statusCode == 200) {
      final body = response.body;
      if (body.isEmpty) return null;
      
      try {
        return jsonDecode(body);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  /// Parses JSON string safely
  static dynamic parseJson(String jsonString) {
    try {
      return jsonDecode(jsonString);
    } catch (e) {
      return null;
    }
  }

  /// Upload image to Cloudinary via API
  static Future<http.Response> uploadImage(
    File imageFile, {
    String folder = 'gsa_uploads',
  }) async {
    return await _retryRequest(() async {
      final uri = Uri.parse('$baseUrl/api/upload-image');
      final request = http.MultipartRequest('POST', uri);
      
      // Add headers (auth + CSRF)
      final headers = await getHeaders(includeAuth: true, includeCsrf: true);
      request.headers.addAll(headers);
      
      // Add folder field
      request.fields['folder'] = folder;
      
      // Add image file
      request.files.add(
        await http.MultipartFile.fromPath(
          'image',
          imageFile.path,
        ),
      );
      
      Logger.log('Uploading image to $folder', tag: 'API');
      
      final streamedResponse = await request.send().timeout(_timeout);
      final response = await http.Response.fromStream(streamedResponse);
      
      // Save cookies from response
      await saveCookiesFromResponse(response);
      
      // Handle 401 - try to refresh token
      if (response.statusCode == 401) {
        final refreshed = await refreshAccessToken();
        if (refreshed) {
          // Retry with new token
          final newHeaders = await getHeaders(includeAuth: true, includeCsrf: true);
          final retryRequest = http.MultipartRequest('POST', uri);
          retryRequest.headers.addAll(newHeaders);
          retryRequest.fields['folder'] = folder;
          retryRequest.files.add(
            await http.MultipartFile.fromPath('image', imageFile.path),
          );
          final retryStreamedResponse = await retryRequest.send().timeout(_timeout);
          final retryResponse = await http.Response.fromStream(retryStreamedResponse);
          await saveCookiesFromResponse(retryResponse);
          return retryResponse;
        }
      }
      
      return response;
    });
  }
}
