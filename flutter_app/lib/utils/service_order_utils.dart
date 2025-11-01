import 'package:flutter/material.dart';
import 'package:gsa_automotive/l10n/app_localizations.dart';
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

  /// Retorna o nome localizado de uma peça do veículo
  static String getVehiclePartLabel(BuildContext context, String partKey) {
    final l10n = AppLocalizations.of(context)!;
    
    // Map part keys to localized strings
    switch (partKey) {
      case 'budgetPartFrontFenderLeft': return l10n.budgetPartFrontFenderLeft;
      case 'budgetPartHood': return l10n.budgetPartHood;
      case 'budgetPartFrontFenderRight': return l10n.budgetPartFrontFenderRight;
      case 'budgetPartPillarLeft': return l10n.budgetPartPillarLeft;
      case 'budgetPartRoof': return l10n.budgetPartRoof;
      case 'budgetPartPillarRight': return l10n.budgetPartPillarRight;
      case 'budgetPartFrontDoorLeft': return l10n.budgetPartFrontDoorLeft;
      case 'budgetPartFrontDoorRight': return l10n.budgetPartFrontDoorRight;
      case 'budgetPartRearDoorLeft': return l10n.budgetPartRearDoorLeft;
      case 'budgetPartTrunkUpper': return l10n.budgetPartTrunkUpper;
      case 'budgetPartRearDoorRight': return l10n.budgetPartRearDoorRight;
      case 'budgetPartSideLeft': return l10n.budgetPartSideLeft;
      case 'budgetPartTrunkLower': return l10n.budgetPartTrunkLower;
      case 'budgetPartSideRight': return l10n.budgetPartSideRight;
      default: return partKey;
    }
  }
}
