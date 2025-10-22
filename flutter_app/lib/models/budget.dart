import '../utils/json_helper.dart';

class Budget {
  final int id;
  final DateTime date;
  final int clientId;
  final String vehicle;
  final String? plate;
  final String? chassis;
  final String? vehicleDamage;
  final String? vehicleImage;
  final String? images;
  final double? totalValue;
  final double? totalAW;
  final String status;
  final DateTime createdAt;
  
  final String? clientName;

  Budget({
    required this.id,
    required this.date,
    required this.clientId,
    required this.vehicle,
    this.plate,
    this.chassis,
    this.vehicleDamage,
    this.vehicleImage,
    this.images,
    this.totalValue,
    this.totalAW,
    required this.status,
    required this.createdAt,
    this.clientName,
  });

  factory Budget.fromJson(Map<String, dynamic> json) {
    return Budget(
      id: JsonHelper.parseInt(json['id']),
      date: JsonHelper.parseDateTime(json['date']),
      clientId: JsonHelper.parseInt(json['clientId']),
      vehicle: JsonHelper.parseString(json['vehicle']),
      plate: JsonHelper.parseStringNullable(json['plate']),
      chassis: JsonHelper.parseStringNullable(json['chassis']),
      vehicleDamage: JsonHelper.parseStringNullable(json['vehicleDamage']),
      vehicleImage: JsonHelper.parseStringNullable(json['vehicleImage']),
      images: JsonHelper.parseStringNullable(json['images']),
      totalValue: JsonHelper.parseDoubleNullable(json['totalValue']),
      totalAW: JsonHelper.parseDoubleNullable(json['totalAW']),
      status: JsonHelper.parseString(json['status']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
      clientName: JsonHelper.parseStringNullable(json['clientName']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'date': date.toIso8601String(),
      'clientId': clientId,
      'vehicle': vehicle,
      'plate': plate,
      'chassis': chassis,
      'vehicleDamage': vehicleDamage,
      'vehicleImage': vehicleImage,
      'images': images,
      'totalValue': totalValue,
      'totalAW': totalAW,
      'status': status,
    };
  }

  String get statusDisplayName {
    switch (status) {
      case 'draft':
        return 'Rascunho';
      case 'sent':
        return 'Enviado';
      case 'approved':
        return 'Aprovado';
      case 'rejected':
        return 'Rejeitado';
      default:
        return status;
    }
  }
}
