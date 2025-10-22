class Invoice {
  final int id;
  final String invoiceNumber;
  final String serie;
  final DateTime issueDate;
  final DateTime? dueDate;
  final double total;
  final double vatAmount;
  final double vatRate;
  final String? vatExemptionReason;
  final String status;
  final int managerId;
  final String managerFiscalName;
  final String managerNif;
  final String serviceOrderIds;
  final String? notes;
  final DateTime createdAt;

  Invoice({
    required this.id,
    required this.invoiceNumber,
    required this.serie,
    required this.issueDate,
    this.dueDate,
    required this.total,
    required this.vatAmount,
    required this.vatRate,
    this.vatExemptionReason,
    required this.status,
    required this.managerId,
    required this.managerFiscalName,
    required this.managerNif,
    required this.serviceOrderIds,
    this.notes,
    required this.createdAt,
  });

  factory Invoice.fromJson(Map<String, dynamic> json) {
    return Invoice(
      id: json['id'] as int,
      invoiceNumber: json['invoiceNumber'] as String,
      serie: json['serie'] as String,
      issueDate: DateTime.parse(json['issueDate'] as String),
      dueDate: json['dueDate'] != null ? DateTime.parse(json['dueDate'] as String) : null,
      total: (json['total'] as num).toDouble(),
      vatAmount: (json['vatAmount'] as num).toDouble(),
      vatRate: (json['vatRate'] as num).toDouble(),
      vatExemptionReason: json['vatExemptionReason'] as String?,
      status: json['status'] as String,
      managerId: json['managerId'] as int,
      managerFiscalName: json['managerFiscalName'] as String,
      managerNif: json['managerNif'] as String,
      serviceOrderIds: json['serviceOrderIds'] as String,
      notes: json['notes'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }

  String get statusDisplayName {
    switch (status) {
      case 'draft':
        return 'Rascunho';
      case 'issued':
        return 'Emitida';
      case 'paid':
        return 'Paga';
      case 'cancelled':
        return 'Cancelada';
      default:
        return status;
    }
  }
}
