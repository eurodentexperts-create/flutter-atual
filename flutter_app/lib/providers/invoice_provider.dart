import 'dart:io';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import '../models/invoice.dart';
import '../models/service_order.dart';
import '../models/user.dart';
import '../services/api_service.dart';

class InvoiceProvider with ChangeNotifier {
  List<Invoice> _invoices = [];
  bool _isLoading = false;
  String _searchText = '';
  String _statusFilter = 'all';
  int _currentPage = 1;
  int _itemsPerPage = 20;
  bool _isDownloadingPdf = false;
  bool _isExportingSaft = false;
  List<ServiceOrder> _approvedServiceOrders = [];
  List<User> _managers = [];

  List<Invoice> get invoices => _invoices;
  bool get isLoading => _isLoading;
  String get searchText => _searchText;
  String get statusFilter => _statusFilter;
  int get currentPage => _currentPage;
  int get itemsPerPage => _itemsPerPage;
  bool get isDownloadingPdf => _isDownloadingPdf;
  bool get isExportingSaft => _isExportingSaft;
  List<ServiceOrder> get approvedServiceOrders => _approvedServiceOrders;
  List<User> get managers => _managers;

  Future<void> fetchInvoices() async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await ApiService.get('/api/invoices');
      final data = ApiService.handleResponse(response) as List;
      
      _invoices = data.map((json) => Invoice.fromJson(json)).toList();
    } catch (e) {
      rethrow;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> createInvoice(Map<String, dynamic> invoiceData) async {
    try {
      await ApiService.post(
        '/api/invoices/create-from-service-orders',
        invoiceData,
      );
      
      await fetchInvoices();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateInvoice(int id, Map<String, dynamic> data) async {
    try {
      await ApiService.post('/api/invoices/$id/update', data);
      await fetchInvoices();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> cancelInvoice(int id) async {
    try {
      await ApiService.post('/api/invoices/$id/cancel', {});
      await fetchInvoices();
    } catch (e) {
      rethrow;
    }
  }

  Future<String> downloadInvoicePdf(int id, String lang) async {
    _isDownloadingPdf = true;
    notifyListeners();

    try {
      final response = await ApiService.get('/api/invoices/$id/pdf?lang=$lang');
      
      if (response.statusCode == 200) {
        final bytes = response.bodyBytes;
        
        // Generate filename from response headers or use default
        String filename = 'invoice_$id.pdf';
        final contentDisposition = response.headers['content-disposition'];
        if (contentDisposition != null) {
          final filenameMatch = RegExp(r'filename="?([^";\n]+)"?').firstMatch(contentDisposition);
          if (filenameMatch != null && filenameMatch.groupCount >= 1) {
            filename = filenameMatch.group(1) ?? filename;
          }
        }
        
        // Replace invalid characters (/, \, :, etc.) with underscores
        // to avoid creating subdirectories or invalid filenames
        filename = filename.replaceAll(RegExp(r'[/\\:*?"<>|]'), '_');
        
        // Save file to device downloads directory
        final directory = await getApplicationDocumentsDirectory();
        final file = File('${directory.path}/$filename');
        await file.writeAsBytes(bytes);
        
        // Return file path for sharing/opening
        return file.path;
      } else {
        throw Exception('Failed to download PDF: ${response.statusCode}');
      }
    } catch (e) {
      rethrow;
    } finally {
      _isDownloadingPdf = false;
      notifyListeners();
    }
  }

  Future<String> exportSaft(Map<String, String> params) async {
    _isExportingSaft = true;
    notifyListeners();

    try {
      final queryParams = params.entries
          .map((e) => '${e.key}=${Uri.encodeComponent(e.value)}')
          .join('&');
      
      final response = await ApiService.get('/api/invoices/export/saft?$queryParams');
      
      if (response.statusCode == 200) {
        final bytes = response.bodyBytes;
        
        // Generate filename from response headers or use default
        String filename = 'SAFT_export.xml';
        final contentDisposition = response.headers['content-disposition'];
        if (contentDisposition != null) {
          final filenameMatch = RegExp(r'filename="?([^";\n]+)"?').firstMatch(contentDisposition);
          if (filenameMatch != null && filenameMatch.groupCount >= 1) {
            filename = filenameMatch.group(1) ?? filename;
          }
        }
        
        // Replace invalid characters with underscores
        filename = filename.replaceAll(RegExp(r'[/\\:*?"<>|]'), '_');
        
        // Save XML file to device documents directory
        final directory = await getApplicationDocumentsDirectory();
        final file = File('${directory.path}/$filename');
        await file.writeAsBytes(bytes);
        
        // Return file path for sharing/opening
        return file.path;
      } else {
        throw Exception('Failed to export SAF-T: ${response.statusCode}');
      }
    } catch (e) {
      rethrow;
    } finally {
      _isExportingSaft = false;
      notifyListeners();
    }
  }

  Future<void> fetchApprovedServiceOrders() async {
    try {
      final response = await ApiService.get('/api/invoices/service-orders/approved');
      final data = ApiService.handleResponse(response) as List;
      
      _approvedServiceOrders = data.map((json) => ServiceOrder.fromJson(json)).toList();
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> fetchManagers() async {
    try {
      final response = await ApiService.get('/api/users');
      final data = ApiService.handleResponse(response) as List;
      
      _managers = data
          .map((json) => User.fromJson(json))
          .where((user) => user.role == 'manager')
          .toList();
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }

  void setSearchText(String text) {
    _searchText = text;
    _currentPage = 1; // Reset to first page when searching
    notifyListeners();
  }

  void setStatusFilter(String status) {
    _statusFilter = status;
    _currentPage = 1; // Reset to first page when filtering
    notifyListeners();
  }

  void setCurrentPage(int page) {
    _currentPage = page;
    notifyListeners();
  }

  List<Invoice> get filteredInvoices {
    var filtered = _invoices;

    // Apply status filter
    if (_statusFilter != 'all') {
      filtered = filtered.where((invoice) => invoice.status == _statusFilter).toList();
    }

    // Apply search filter
    if (_searchText.isNotEmpty) {
      final searchLower = _searchText.toLowerCase();
      filtered = filtered.where((invoice) {
        return invoice.invoiceNumber.toLowerCase().contains(searchLower) ||
            invoice.managerFiscalName.toLowerCase().contains(searchLower) ||
            invoice.managerNif.toLowerCase().contains(searchLower);
      }).toList();
    }

    return filtered;
  }

  List<Invoice> get paginatedInvoices {
    final filtered = filteredInvoices;
    final startIndex = (_currentPage - 1) * _itemsPerPage;
    final endIndex = (startIndex + _itemsPerPage).clamp(0, filtered.length);

    if (startIndex >= filtered.length) {
      return [];
    }

    return filtered.sublist(startIndex, endIndex);
  }

  int get totalPages {
    final filtered = filteredInvoices;
    return (filtered.length / _itemsPerPage).ceil().clamp(1, double.infinity).toInt();
  }
}
