import 'package:flutter/material.dart';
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
  final String? managerName;
  final double subtotal;
  final String? items;
  final String? pdfPath;
  final DateTime? paymentDate;
  final int? createdBy;
  final DateTime? updatedAt;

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
    this.managerName,
    required this.subtotal,
    this.items,
    this.pdfPath,
    this.paymentDate,
    this.createdBy,
    this.updatedAt,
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
      managerName: JsonHelper.parseStringNullable(json['managerName']),
      subtotal: JsonHelper.parseDouble(json['subtotal'] ?? json['total'] - json['vatAmount']),
      items: JsonHelper.parseStringNullable(json['items']),
      pdfPath: JsonHelper.parseStringNullable(json['pdfPath']),
      paymentDate: JsonHelper.parseDateTimeNullable(json['paymentDate']),
      createdBy: JsonHelper.parseIntNullable(json['createdBy']),
      updatedAt: JsonHelper.parseDateTimeNullable(json['updatedAt']),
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

  List<int> getServiceOrderIds() {
    try {
      return serviceOrderIds
          .split(',')
          .where((id) => id.trim().isNotEmpty)
          .map((id) => int.parse(id.trim()))
          .toList();
    } catch (e) {
      return [];
    }
  }

  Color getStatusColor() {
    switch (status) {
      case 'draft':
        return Colors.grey;
      case 'issued':
        return Colors.blue;
      case 'paid':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  IconData getStatusIcon() {
    switch (status) {
      case 'draft':
        return Icons.edit_document;
      case 'issued':
        return Icons.receipt_long;
      case 'paid':
        return Icons.check_circle;
      case 'cancelled':
        return Icons.cancel;
      default:
        return Icons.receipt;
    }
  }

  bool get isDraft => status == 'draft';
  
  bool get canEdit => status == 'draft';
  
  bool get canCancel => status == 'draft' || status == 'issued';
}
