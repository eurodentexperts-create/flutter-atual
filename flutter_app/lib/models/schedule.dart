import '../utils/json_helper.dart';

class Schedule {
  final int id;
  final int technicianId;
  final int clientId;
  final DateTime date;
  final String period; // 'morning', 'afternoon', 'full_day'
  final String serviceType; // 'amassado', 'granizo', 'outros'
  final String vehicle;
  final String? plate;
  final String? location;
  final String? notes;
  final String status; // 'scheduled', 'confirmed', 'completed', 'cancelled'
  final int createdBy;
  final DateTime createdAt;
  final DateTime updatedAt;
  
  // Relations
  final String? technicianName;
  final String? clientName;
  final String? clientLocation;
  final String? createdByName;

  Schedule({
    required this.id,
    required this.technicianId,
    required this.clientId,
    required this.date,
    required this.period,
    required this.serviceType,
    required this.vehicle,
    this.plate,
    this.location,
    this.notes,
    required this.status,
    required this.createdBy,
    required this.createdAt,
    required this.updatedAt,
    this.technicianName,
    this.clientName,
    this.clientLocation,
    this.createdByName,
  });

  factory Schedule.fromJson(Map<String, dynamic> json) {
    // Helper to extract relation field (handles both nested objects and direct strings)
    String? extractRelationField(dynamic field, String propertyName, String? fallbackKey) {
      if (field == null) {
        // Try fallback key if main field is null
        return fallbackKey != null ? JsonHelper.parseStringNullable(json[fallbackKey]) : null;
      }
      
      // If it's already a string, return it directly
      if (field is String) {
        return field;
      }
      
      // If it's a Map, extract the property
      if (field is Map<String, dynamic>) {
        return JsonHelper.parseStringNullable(field[propertyName]);
      }
      
      // Try fallback key as last resort
      return fallbackKey != null ? JsonHelper.parseStringNullable(json[fallbackKey]) : null;
    }
    
    return Schedule(
      id: JsonHelper.parseInt(json['id']),
      technicianId: JsonHelper.parseInt(json['technicianId']),
      clientId: JsonHelper.parseInt(json['clientId']),
      date: JsonHelper.parseDateTime(json['date']),
      period: JsonHelper.parseString(json['period']),
      serviceType: JsonHelper.parseString(json['serviceType']),
      vehicle: JsonHelper.parseString(json['vehicle']),
      plate: JsonHelper.parseStringNullable(json['plate']),
      location: JsonHelper.parseStringNullable(json['location']),
      notes: JsonHelper.parseStringNullable(json['notes']),
      status: JsonHelper.parseString(json['status']),
      createdBy: JsonHelper.parseInt(json['createdBy']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
      updatedAt: JsonHelper.parseDateTime(json['updatedAt']),
      technicianName: extractRelationField(json['technician'], 'name', 'technicianName'),
      clientName: extractRelationField(json['client'], 'name', 'clientName'),
      clientLocation: extractRelationField(json['client'], 'location', 'clientLocation'),
      createdByName: extractRelationField(json['createdByUser'], 'name', 'createdByName'),
    );
  }

  String get periodDisplayName {
    switch (period) {
      case 'morning':
        return 'Manhã';
      case 'afternoon':
        return 'Tarde';
      case 'full_day':
        return 'Dia Inteiro';
      default:
        return period;
    }
  }

  String get serviceTypeDisplayName {
    switch (serviceType) {
      case 'amassado':
        return 'Amassado';
      case 'granizo':
        return 'Granizo';
      case 'outros':
        return 'Outros';
      default:
        return serviceType;
    }
  }

  String get statusDisplayName {
    switch (status) {
      case 'scheduled':
        return 'Agendado';
      case 'confirmed':
        return 'Confirmado';
      case 'completed':
        return 'Concluído';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  }
}
