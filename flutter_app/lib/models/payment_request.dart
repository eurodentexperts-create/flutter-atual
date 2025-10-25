import '../utils/json_helper.dart';

class PaymentRequest {
  final int id;
  final int technicianId;
  final String? technicianName;
  final String serviceOrderIds;
  final double totalAmount;
  final String status;
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;

  PaymentRequest({
    required this.id,
    required this.technicianId,
    this.technicianName,
    required this.serviceOrderIds,
    required this.totalAmount,
    required this.status,
    this.notes,
    required this.createdAt,
    required this.updatedAt,
  });

  factory PaymentRequest.fromJson(Map<String, dynamic> json) {
    // Helper to extract relation field (handles both nested objects and direct strings)
    String? extractRelationField(dynamic field, String propertyName, String? fallbackKey) {
      if (field == null) {
        return fallbackKey != null ? JsonHelper.parseStringNullable(json[fallbackKey]) : null;
      }
      
      if (field is String) {
        return field;
      }
      
      if (field is Map<String, dynamic>) {
        return JsonHelper.parseStringNullable(field[propertyName]);
      }
      
      return fallbackKey != null ? JsonHelper.parseStringNullable(json[fallbackKey]) : null;
    }
    
    return PaymentRequest(
      id: JsonHelper.parseInt(json['id']),
      technicianId: JsonHelper.parseInt(json['technicianId']),
      technicianName: extractRelationField(json['technician'], 'name', 'technicianName'),
      serviceOrderIds: JsonHelper.parseString(json['serviceOrderIds']),
      totalAmount: JsonHelper.parseDouble(json['totalAmount']),
      status: JsonHelper.parseString(json['status']),
      notes: JsonHelper.parseStringNullable(json['notes']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
      updatedAt: JsonHelper.parseDateTime(json['updatedAt']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'technicianId': technicianId,
      'serviceOrderIds': serviceOrderIds,
      'totalAmount': totalAmount,
      'notes': notes,
    };
  }
}
