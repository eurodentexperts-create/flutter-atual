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
    this.managerName,
  });

  factory ServiceOrder.fromJson(Map<String, dynamic> json) {
    return ServiceOrder(
      id: json['id'] as int,
      clientId: json['clientId'] as int,
      technicianId: json['technicianId'] as int,
      vehicle: json['vehicle'] as String,
      plate: json['plate'] as String?,
      chassis: json['chassis'] as String?,
      serviceType: json['serviceType'] as String,
      workedParts: json['workedParts'] as String?,
      awCount: json['awCount'] != null ? (json['awCount'] as num).toDouble() : null,
      serviceValue: json['serviceValue'] != null ? (json['serviceValue'] as num).toDouble() : null,
      adminValue: (json['adminValue'] as num).toDouble(),
      status: json['status'] as String,
      date: DateTime.parse(json['date'] as String),
      images: json['images'] as String?,
      notes: json['notes'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
      clientName: json['clientName'] as String?,
      technicianName: json['technicianName'] as String?,
      managerName: json['managerName'] as String?,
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
