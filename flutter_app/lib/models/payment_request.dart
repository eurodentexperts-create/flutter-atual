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
    return PaymentRequest(
      id: JsonHelper.parseInt(json['id']),
      technicianId: JsonHelper.parseInt(json['technicianId']),
      technicianName: json['technician'] != null 
          ? JsonHelper.parseStringNullable(json['technician']['name'])
          : null,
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

  String get statusDisplayName {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'approved':
        return 'Aprovado';
      case 'invoiced':
        return 'Faturado';
      case 'paid':
        return 'Pago';
      case 'rejected':
        return 'Rejeitado';
      default:
        return status;
    }
  }

  String getStatusColor() {
    switch (status) {
      case 'pending':
        return 'yellow';
      case 'approved':
        return 'blue';
      case 'invoiced':
        return 'purple';
      case 'paid':
        return 'green';
      case 'rejected':
        return 'red';
      default:
        return 'gray';
    }
  }
}
