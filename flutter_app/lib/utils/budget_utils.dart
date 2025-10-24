import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

class BudgetUtils {
  static Color getStatusColor(String status) {
    switch (status) {
      case 'draft':
        return Colors.grey;
      case 'sent':
        return Colors.blue;
      case 'approved':
        return AppColors.success;
      case 'rejected':
        return AppColors.destructive;
      default:
        return Colors.grey;
    }
  }

  static String getStatusName(String status) {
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

  static List<String> getAllStatuses() {
    return ['draft', 'sent', 'approved', 'rejected'];
  }

  static String getStatusDisplayName(String status) {
    return getStatusName(status);
  }
}
