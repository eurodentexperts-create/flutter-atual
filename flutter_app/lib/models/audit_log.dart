import 'dart:convert';
import '../utils/json_helper.dart';

class AuditLog {
  final int id;
  final String entityType;
  final int entityId;
  final String action;
  final int userId;
  final String? userName;
  final String? userRole;
  final String? changes;  // JSON string
  final String description;
  final String? metadata;  // JSON string
  final String? ipAddress;
  final String? userAgent;
  final DateTime createdAt;

  AuditLog({
    required this.id,
    required this.entityType,
    required this.entityId,
    required this.action,
    required this.userId,
    this.userName,
    this.userRole,
    this.changes,
    required this.description,
    this.metadata,
    this.ipAddress,
    this.userAgent,
    required this.createdAt,
  });

  factory AuditLog.fromJson(Map<String, dynamic> json) {
    return AuditLog(
      id: JsonHelper.parseInt(json['id']),
      entityType: JsonHelper.parseString(json['entityType']),
      entityId: JsonHelper.parseInt(json['entityId']),
      action: JsonHelper.parseString(json['action']),
      userId: JsonHelper.parseInt(json['userId']),
      userName: JsonHelper.parseStringNullable(json['userName']),
      userRole: JsonHelper.parseStringNullable(json['userRole']),
      changes: JsonHelper.parseStringNullable(json['changes']),
      description: JsonHelper.parseString(json['description']),
      metadata: JsonHelper.parseStringNullable(json['metadata']),
      ipAddress: JsonHelper.parseStringNullable(json['ipAddress']),
      userAgent: JsonHelper.parseStringNullable(json['userAgent']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
    );
  }

  // Helper methods to parse JSON strings when needed
  Map<String, dynamic>? get changesAsMap {
    if (changes == null || changes!.isEmpty) return null;
    try {
      final decoded = json.decode(changes!);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (e) {
      return null;
    }
  }

  Map<String, dynamic>? get metadataAsMap {
    if (metadata == null || metadata!.isEmpty) return null;
    try {
      final decoded = json.decode(metadata!);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (e) {
      return null;
    }
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'entityType': entityType,
      'entityId': entityId,
      'action': action,
      'userId': userId,
      'userName': userName,
      'userRole': userRole,
      'changes': changes,
      'description': description,
      'metadata': metadata,
      'ipAddress': ipAddress,
      'userAgent': userAgent,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}

class AuditLogPage {
  final List<AuditLog> logs;
  final int total;

  AuditLogPage({
    required this.logs,
    required this.total,
  });

  factory AuditLogPage.fromJson(Map<String, dynamic> json) {
    final dataList = json['data'] as List<dynamic>? ?? [];
    return AuditLogPage(
      logs: dataList
          .map((item) => AuditLog.fromJson(item as Map<String, dynamic>))
          .toList(),
      total: JsonHelper.parseInt(json['total']),
    );
  }
}

class AuditSummary {
  final int totalLogs;
  final int todayLogs;
  final int weekLogs;
  final List<Map<String, dynamic>> topUsers;
  final List<Map<String, dynamic>> topActions;
  final List<Map<String, dynamic>> topEntities;
  final int criticalActions;
  final List<AuditLog> recentAlerts;

  AuditSummary({
    required this.totalLogs,
    required this.todayLogs,
    required this.weekLogs,
    required this.topUsers,
    required this.topActions,
    required this.topEntities,
    required this.criticalActions,
    required this.recentAlerts,
  });

  factory AuditSummary.fromJson(Map<String, dynamic> json) {
    return AuditSummary(
      totalLogs: JsonHelper.parseInt(json['totalLogs']),
      todayLogs: JsonHelper.parseInt(json['todayLogs']),
      weekLogs: JsonHelper.parseInt(json['weekLogs']),
      topUsers: (json['topUsers'] as List<dynamic>?)
              ?.map((e) => e as Map<String, dynamic>)
              .toList() ??
          [],
      topActions: (json['topActions'] as List<dynamic>?)
              ?.map((e) => e as Map<String, dynamic>)
              .toList() ??
          [],
      topEntities: (json['topEntities'] as List<dynamic>?)
              ?.map((e) => e as Map<String, dynamic>)
              .toList() ??
          [],
      criticalActions: JsonHelper.parseInt(json['criticalActions']),
      recentAlerts: (json['recentAlerts'] as List<dynamic>?)
              ?.map((e) => AuditLog.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }
}
