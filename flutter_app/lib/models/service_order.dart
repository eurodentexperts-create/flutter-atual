import '../utils/json_helper.dart';

class ServiceOrder {
  final int id;
  final int clientId;
  final int technicianId;
  final String vehicle;
  final String? plate;
  final String? chassis;
  final String serviceType;
  final String? workedParts;
  final double? awCount;
  final double? serviceValue;
  final double adminValue;
  final String status;
  final DateTime date;
  final String? images;
  final String? notes;
  final DateTime createdAt;
  
  final String? clientName;
  final String? technicianName;
  final int? managerId;
  final String? managerName;

  ServiceOrder({
    required this.id,
    required this.clientId,
    required this.technicianId,
    required this.vehicle,
    this.plate,
    this.chassis,
    required this.serviceType,
    this.workedParts,
    this.awCount,
    this.serviceValue,
    required this.adminValue,
    required this.status,
    required this.date,
    this.images,
    this.notes,
    required this.createdAt,
    this.clientName,
    this.technicianName,
    this.managerId,
    this.managerName,
  });

  factory ServiceOrder.fromJson(Map<String, dynamic> json) {
    return ServiceOrder(
      id: JsonHelper.parseInt(json['id']),
      clientId: JsonHelper.parseInt(json['clientId']),
      technicianId: JsonHelper.parseInt(json['technicianId']),
      vehicle: JsonHelper.parseString(json['vehicle']),
      plate: JsonHelper.parseStringNullable(json['plate']),
      chassis: JsonHelper.parseStringNullable(json['chassis']),
      serviceType: JsonHelper.parseString(json['serviceType']),
      workedParts: JsonHelper.parseStringNullable(json['workedParts']),
      awCount: JsonHelper.parseDoubleNullable(json['awCount']),
      serviceValue: JsonHelper.parseDoubleNullable(json['serviceValue']),
      adminValue: JsonHelper.parseDouble(json['adminValue']),
      status: JsonHelper.parseString(json['status']),
      date: JsonHelper.parseDateTime(json['date']),
      images: JsonHelper.parseStringNullable(json['images']),
      notes: JsonHelper.parseStringNullable(json['notes']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
      clientName: JsonHelper.parseStringNullable(json['clientName']),
      technicianName: JsonHelper.parseStringNullable(json['technicianName']),
      managerId: JsonHelper.parseIntNullable(json['managerId']),
      managerName: JsonHelper.parseStringNullable(json['managerName']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'clientId': clientId,
      'technicianId': technicianId,
      'vehicle': vehicle,
      'plate': plate,
      'chassis': chassis,
      'serviceType': serviceType,
      'workedParts': workedParts,
      'awCount': awCount,
      'serviceValue': serviceValue,
      'adminValue': adminValue,
      'status': status,
      'date': date.toIso8601String(),
      'images': images,
      'notes': notes,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  String get statusDisplayName {
    switch (status) {
      case 'in_progress':
        return 'Em Progresso';
      case 'completed':
        return 'Concluído';
      case 'pending_approval':
        return 'Pendente Aprovação';
      case 'approved':
        return 'Aprovado';
      case 'invoiced':
        return 'Faturado';
      case 'paid':
        return 'Pago';
      default:
        return status;
    }
  }
}
