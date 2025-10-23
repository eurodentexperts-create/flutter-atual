import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

/// Utilitários para tipos de serviço e status de ordens
/// Sincronizado com client/src/lib/service-order-status.ts

class ServiceOrderUtils {
  // ========================================
  // TIPOS DE SERVIÇO
  // ========================================
  
  static const Map<String, String> serviceTypeNames = {
    'amassado': 'Amassado',
    'granizo': 'Granizo',
    'outros': 'Outros',
  };

  static const Map<String, Color> serviceTypeColors = {
    'amassado': AppColors.serviceAmassado,
    'granizo': AppColors.serviceGranizo,
    'outros': AppColors.serviceOutros,
  };

  static String getServiceTypeName(String serviceType) {
    return serviceTypeNames[serviceType] ?? serviceType;
  }

  static Color getServiceTypeColor(String serviceType) {
    return serviceTypeColors[serviceType] ?? AppColors.muted;
  }

  // ========================================
  // STATUS DAS ORDENS
  // ========================================
  
  static const Map<String, String> statusNames = {
    'pending': 'Pendente',
    'in_progress': 'Em Andamento',
    'completed': 'Concluído',
    'pending_approval': 'Aguardando Aprovação',
    'approved': 'Aprovado',
    'invoiced': 'Faturado',
    'paid': 'Pago',
  };

  static const Map<String, Color> statusColors = {
    'pending': AppColors.statusInProgress, // Usa mesma cor de in_progress
    'in_progress': AppColors.statusInProgress,
    'completed': AppColors.statusCompleted,
    'pending_approval': AppColors.statusPendingApproval,
    'approved': AppColors.statusApproved,
    'invoiced': AppColors.statusInvoiced,
    'paid': AppColors.statusPaid,
  };

  static String getStatusName(String status) {
    return statusNames[status] ?? status;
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
