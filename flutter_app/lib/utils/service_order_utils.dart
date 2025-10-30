import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import '../theme/app_colors.dart';

/// Utilitários para tipos de serviço e status de ordens
/// Sincronizado com client/src/lib/service-order-status.ts

class ServiceOrderUtils {
  // ========================================
  // TIPOS DE SERVIÇO
  // ========================================

  static const Map<String, Color> serviceTypeColors = {
    'amassado': AppColors.serviceAmassado,
    'granizo': AppColors.serviceGranizo,
    'outros': AppColors.serviceOutros,
  };

  static String getServiceTypeName(BuildContext context, String serviceType) {
    final l10n = AppLocalizations.of(context)!;
    switch (serviceType) {
      case 'amassado':
        return l10n.soTypeAmassado;
      case 'granizo':
        return l10n.soTypeGranizo;
      case 'outros':
        return l10n.soTypeOutros;
      default:
        return serviceType;
    }
  }

  static Color getServiceTypeColor(String serviceType) {
    return serviceTypeColors[serviceType] ?? AppColors.muted;
  }

  // ========================================
  // STATUS DAS ORDENS
  // ========================================

  static const Map<String, Color> statusColors = {
    'in_progress': AppColors.statusInProgress,
    'completed': AppColors.statusCompleted,
    'pending_approval': AppColors.statusPendingApproval,
    'approved': AppColors.statusApproved,
    'invoiced': AppColors.statusInvoiced,
    'paid': AppColors.statusPaid,
  };

  static String getStatusName(BuildContext context, String status) {
    final l10n = AppLocalizations.of(context)!;
    switch (status) {
      case 'in_progress':
        return l10n.soStatusInProgress;
      case 'completed':
        return l10n.soStatusCompleted;
      case 'pending_approval':
        return l10n.soStatusPendingApproval;
      case 'approved':
        return l10n.soStatusApproved;
      case 'invoiced':
        return l10n.soStatusInvoiced;
      case 'paid':
        return l10n.soStatusPaid;
      default:
        return status;
    }
  }

  static Color getStatusColor(String status) {
    return statusColors[status] ?? AppColors.muted;
  }

  // ========================================
  // HELPERS
  // ========================================
  
  /// Verifica se o status é final (paid)
  static bool isFinalStatus(String status) {
    return status == 'paid';
  }

  /// Verifica se o status é pendente (não está em estados finais)
  static bool isPendingStatus(String status) {
    return !['completed', 'invoiced', 'paid'].contains(status);
  }
}
