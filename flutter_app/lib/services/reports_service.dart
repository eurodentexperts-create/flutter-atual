import '../models/report_summary.dart';
import '../models/technician_performance.dart';
import '../models/audit_log.dart';
import 'api_service.dart';

class ReportsService {
  // Singleton pattern
  ReportsService._privateConstructor();
  static final ReportsService _instance = ReportsService._privateConstructor();
  factory ReportsService() => _instance;

  /// Fetches report summary for a given period
  /// 
  /// [period] - The period for the report (e.g., 'day', 'week', 'month', 'year')
  /// [startDate] - Optional start date for custom period
  /// [endDate] - Optional end date for custom period
  Future<ReportSummary> fetchReportSummary(
    String period, {
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    try {
      // Build query parameters
      String endpoint = '/api/reports/summary?period=$period';
      
      if (startDate != null) {
        endpoint += '&startDate=${startDate.toIso8601String()}';
      }
      
      if (endDate != null) {
        endpoint += '&endDate=${endDate.toIso8601String()}';
      }

      // Make API call
      final response = await ApiService.get(endpoint);
      
      // Parse response
      final data = ApiService.handleResponse(response);
      
      // Convert to ReportSummary
      return ReportSummary.fromJson(data as Map<String, dynamic>);
    } catch (e) {
      throw Exception('Erro ao buscar resumo de relatórios: $e');
    }
  }

  /// Fetches technician performance data for a given period
  /// 
  /// [period] - The period for the report (e.g., 'day', 'week', 'month', 'year')
  Future<List<TechnicianPerformance>> fetchTechnicianPerformance(String period) async {
    try {
      // Build endpoint
      final endpoint = '/api/reports/technicians?period=$period';

      // Make API call
      final response = await ApiService.get(endpoint);
      
      // Parse response
      final data = ApiService.handleResponse(response);
      
      // Extract list from response
      final list = ApiService.extractList(data);
      
      // Convert to TechnicianPerformance objects
      return list
          .map((item) => TechnicianPerformance.fromJson(item as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw Exception('Erro ao buscar performance dos técnicos: $e');
    }
  }

  /// Fetches audit logs with optional filters
  /// 
  /// [limit] - Maximum number of logs to return
  /// [offset] - Number of logs to skip (for pagination)
  /// [entityType] - Filter by entity type
  /// [action] - Filter by action type
  /// [userId] - Filter by user ID
  /// [critical] - Filter by critical flag
  Future<AuditLogPage> fetchAuditLogs({
    int? limit,
    int? offset,
    String? entityType,
    String? action,
    int? userId,
    bool? critical,
  }) async {
    try {
      // Build query parameters
      final params = <String>[];
      
      if (limit != null) {
        params.add('limit=$limit');
      }
      
      if (offset != null) {
        params.add('offset=$offset');
      }
      
      if (entityType != null && entityType.isNotEmpty) {
        params.add('entityType=$entityType');
      }
      
      if (action != null && action.isNotEmpty) {
        params.add('action=$action');
      }
      
      if (userId != null) {
        params.add('userId=$userId');
      }
      
      if (critical != null) {
        params.add('critical=$critical');
      }

      // Build endpoint
      final queryString = params.isNotEmpty ? '?${params.join('&')}' : '';
      final endpoint = '/api/reports/audit$queryString';

      // Make API call
      final response = await ApiService.get(endpoint);
      
      // Parse response
      final data = ApiService.handleResponse(response);
      
      // Convert to AuditLogPage (containing logs and total)
      return AuditLogPage.fromJson(data as Map<String, dynamic>);
    } catch (e) {
      throw Exception('Erro ao buscar logs de auditoria: $e');
    }
  }

  /// Fetches audit summary statistics
  Future<AuditSummary> fetchAuditSummary() async {
    try {
      // Build endpoint
      const endpoint = '/api/reports/audit/summary';

      // Make API call
      final response = await ApiService.get(endpoint);
      
      // Parse response
      final data = ApiService.handleResponse(response);
      
      // Convert to AuditSummary
      return AuditSummary.fromJson(data as Map<String, dynamic>);
    } catch (e) {
      throw Exception('Erro ao buscar resumo de auditoria: $e');
    }
  }
}
