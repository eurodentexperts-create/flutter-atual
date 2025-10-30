import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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

  static String getStatusName(BuildContext context, String status) {
    final l10n = AppLocalizations.of(context)!;
    switch (status) {
      case 'draft':
        return l10n.budgetStatusDraft;
      case 'sent':
        return l10n.budgetStatusSent;
      case 'approved':
        return l10n.budgetStatusApproved;
      case 'rejected':
        return l10n.budgetStatusRejected;
      default:
        return status;
    }
  }

  static List<String> getAllStatuses() {
    return ['draft', 'sent', 'approved', 'rejected'];
  }

  static String getStatusDisplayName(BuildContext context, String status) {
    return getStatusName(context, status);
  }
  
  static String getVehiclePartName(BuildContext context, int rowIndex, int colIndex) {
    final l10n = AppLocalizations.of(context)!;
    
    // Vehicle parts grid (3x5) layout matching the backend
    final List<List<String>> partKeys = [
      ['budgetPartFrontFenderLeft', 'budgetPartHood', 'budgetPartFrontFenderRight'],
      ['budgetPartPillarLeft', 'budgetPartRoof', 'budgetPartPillarRight'],
      ['budgetPartFrontDoorLeft', '', 'budgetPartFrontDoorRight'],
      ['budgetPartRearDoorLeft', 'budgetPartTrunkUpper', 'budgetPartRearDoorRight'],
      ['budgetPartSideLeft', 'budgetPartTrunkLower', 'budgetPartSideRight']
    ];
    
    if (rowIndex >= 0 && rowIndex < partKeys.length && 
        colIndex >= 0 && colIndex < partKeys[rowIndex].length) {
      final key = partKeys[rowIndex][colIndex];
      if (key.isEmpty) return '';
      
      // Map keys to localized strings
      switch (key) {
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
        default: return '';
      }
    }
    return '';
  }
}
