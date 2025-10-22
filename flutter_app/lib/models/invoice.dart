import '../utils/json_helper.dart';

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
      id: JsonHelper.parseInt(json['id']),
      invoiceNumber: JsonHelper.parseString(json['invoiceNumber']),
      serie: JsonHelper.parseString(json['serie']),
      issueDate: JsonHelper.parseDateTime(json['issueDate']),
      dueDate: JsonHelper.parseDateTimeNullable(json['dueDate']),
      total: JsonHelper.parseDouble(json['total']),
      vatAmount: JsonHelper.parseDouble(json['vatAmount']),
      vatRate: JsonHelper.parseDouble(json['vatRate']),
      vatExemptionReason: JsonHelper.parseStringNullable(json['vatExemptionReason']),
      status: JsonHelper.parseString(json['status']),
      managerId: JsonHelper.parseInt(json['managerId']),
      managerFiscalName: JsonHelper.parseString(json['managerFiscalName']),
      managerNif: JsonHelper.parseString(json['managerNif']),
      serviceOrderIds: JsonHelper.parseString(json['serviceOrderIds']),
      notes: JsonHelper.parseStringNullable(json['notes']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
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
