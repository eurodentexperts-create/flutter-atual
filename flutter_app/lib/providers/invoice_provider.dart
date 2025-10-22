import 'package:flutter/material.dart';
import '../models/invoice.dart';
import '../services/api_service.dart';

class InvoiceProvider with ChangeNotifier {
  List<Invoice> _invoices = [];
  bool _isLoading = false;

  List<Invoice> get invoices => _invoices;
  bool get isLoading => _isLoading;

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
      final response = await ApiService.post(
        '/api/invoices/create-from-service-orders',
        invoiceData,
      );
      final data = ApiService.handleResponse(response);
      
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
}
