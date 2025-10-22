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
      id: json['id'] as int,
      date: DateTime.parse(json['date'] as String),
      clientId: json['clientId'] as int,
      vehicle: json['vehicle'] as String,
      plate: json['plate'] as String?,
      chassis: json['chassis'] as String?,
      vehicleDamage: json['vehicleDamage'] as String?,
      vehicleImage: json['vehicleImage'] as String?,
      images: json['images'] as String?,
      totalValue: json['totalValue'] != null ? (json['totalValue'] as num).toDouble() : null,
      totalAW: json['totalAW'] != null ? (json['totalAW'] as num).toDouble() : null,
      status: json['status'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
      clientName: json['clientName'] as String?,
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
