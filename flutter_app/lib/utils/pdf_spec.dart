/// Especificação Canônica de Layout e Design para PDFs de Orçamento
/// 
/// Este arquivo define todos os parâmetros visuais, medidas e configurações
/// usadas na geração de PDFs de orçamento, garantindo paridade total entre
/// as versões Web (jsPDF) e Flutter (pdf package).
/// 
/// IMPORTANTE: Qualquer mudança visual nos PDFs DEVE ser sincronizada
/// com o arquivo correspondente: shared/pdf-spec.ts

import 'package:pdf/pdf.dart';

// ============================================================================
// CORES (PDF Color)
// ============================================================================
class BudgetPdfColors {
  // Cores principais
  static final PdfColor headerBg = PdfColor.fromInt(0xFF192337);
  static final PdfColor headerBgLight = PdfColor.fromInt(0xFF1E2D46);
  static final PdfColor goldAccent = PdfColor.fromInt(0xFFFFC107);
  
  // Cores de fundo
  static final PdfColor containerBg = PdfColor.fromInt(0xFFF8FAFC);
  static final PdfColor legendBg = PdfColor.fromInt(0xFFFCFDFF);
  static final PdfColor cellBg = PdfColor.fromInt(0xFFFFFFFF);
  static final PdfColor cellHeaderBg = PdfColor.fromInt(0xFFF8FAFC);
  
  // Bordas
  static final PdfColor borderLight = PdfColor.fromInt(0xFFE6EBF5);
  static final PdfColor borderMedium = PdfColor.fromInt(0xFFDCE1EB);
  static final PdfColor borderDark = PdfColor.fromInt(0xFFD2D7E1);
  
  // Textos
  static final PdfColor textPrimary = PdfColor.fromInt(0xFF192337);
  static final PdfColor textSecondary = PdfColor.fromInt(0xFF374155);
  static final PdfColor textMuted = PdfColor.fromInt(0xFF4B5569);
  static final PdfColor textLight = PdfColor.fromInt(0xFF969696);
  static final PdfColor textSubtle = PdfColor.fromInt(0xFFC8D2E6);
  
  // Danos (tipos de severidade)
  static final PdfColor damageLow = PdfColor.fromInt(0xFF4682B4);    // SteelBlue (20mm)
  static final PdfColor damageMedium = PdfColor.fromInt(0xFFFF8C00); // DarkOrange (30mm)
  static final PdfColor damageHigh = PdfColor.fromInt(0xFFDC143C);   // Crimson (40mm)
  
  // Fundo dos campos de valor
  static final PdfColor inputBgActive = PdfColor.fromInt(0xFFF0F8FF);
  static final PdfColor inputBgInactive = PdfColor.fromInt(0xFFFAFAFA);
  
  // Badge inativo
  static final PdfColor badgeInactiveBg = PdfColor.fromInt(0xFFF8FAFC);
  static final PdfColor badgeInactiveText = PdfColor.fromInt(0xFFA0AAB9);
  
  // Status
  static final PdfColor statusDraft = PdfColor.fromInt(0xFF6B7280);
  static final PdfColor statusSent = PdfColor.fromInt(0xFF3B82F6);
  static final PdfColor statusApproved = PdfColor.fromInt(0xFF10B981);
  static final PdfColor statusRejected = PdfColor.fromInt(0xFFEF4444);
  
  // Orçamento
  static final PdfColor budgetNumber = PdfColor.fromInt(0xFF2563EB);
  static final PdfColor totalValue = PdfColor.fromInt(0xFF10B981);
}

// ============================================================================
// MEDIDAS (em milímetros)
// ============================================================================
class PdfMeasurements {
  // Página
  static const double pageWidth = 210.0;
  static const double pageHeight = 297.0;
  static const double margin = 20.0;
  
  // Cabeçalho
  static const double headerHeight = 16.0;
  static const double headerAccentHeight = 2.0;
  static const double headerGoldLineWidth = 1.5;
  static const double headerTitleFontSize = 14.0;
  static const double headerSubtitleFontSize = 7.0;
  static const double headerLogoXOffset = 20.0;
  static const double headerLogoYOffset = 10.0;
  static const double headerSubtitleXOffset = 45.0;
  static const double headerGoldLineY = 12.0;
  
  // Container de informações
  static const double infoContainerStartY = 22.0;
  static const double infoContainerHeight = 20.0;
  static const double infoContainerBorderRadius = 2.0;
  static const double infoContainerBorderWidth = 0.5;
  static const double infoContainerPadding = 5.0;
  static const double infoLabelFontSize = 9.0;
  static const double infoLabelOffset = 25.0;
  static const double infoRowSpacing = 6.0;
  
  // Grid de danos
  static const double gridStartY = 48.0;
  static const double gridHeaderHeight = 7.0;
  static const double gridHeaderPadding = 3.0;
  static const double gridHeaderFontSize = 9.0;
  static const double gridCellWidth = (pageWidth - 2 * margin) / 3;
  static const double gridCellHeight = 44.0;
  static const double gridCellBorderRadius = 4.0;
  static const double gridCellBorderWidth = 0.3;
  static const double gridCellHeaderHeight = 12.0;
  static const double gridCellHeaderBorderWidth = 1.5;
  static const double gridCellPartNameFontSize = 7.5;
  static const double gridCellPartNameY = 7.0;
  static const double gridDamageIndicatorRadius = 1.5;
  static const double gridDamageLabelFontSize = 6.5;
  static const double gridDamageValueFontSize = 7.0;
  static const double gridDamageValueFontSizeInactive = 6.0;
  static const double gridDamageFieldHeight = 6.0;
  static const double gridDamageFieldWidth = 18.0;
  static const double gridDamageFieldBorderWidth = 0.8;
  static const double gridDamageFieldBorderWidthInactive = 0.3;
  static const double gridDamageFieldBorderRadius = 2.0;
  static const double gridDamageRowSpacing = 7.0;
  static const double gridMaterialBadgeWidth = 10.0;
  static const double gridMaterialBadgeHeight = 7.0;
  static const double gridMaterialBadgeFontSize = 6.0;
  static const double gridMaterialBadgeFontSizeInactive = 5.5;
  static const double gridMaterialBadgeBottomOffset = 7.0;
  
  // Célula de imagem do veículo
  static const double imageCellPadding = 2.0;
  static const double imageCellBorderRadius = 5.0;
  static const double imageCellBorderWidth = 0.5;
  static const double imageCellInnerBorderWidth = 1.0;
  
  // Legenda de materiais
  static const double legendTopMargin = 8.0;
  static const double legendPadding = 12.0;
  static const double legendBorderRadius = 4.0;
  static const double legendBorderWidth = 0.5;
  static const double legendGoldLineWidth = 2.0;
  static const double legendTitleFontSize = 9.0;
  static const double legendItemFontSize = 7.5;
  static const double legendBadgeWidth = 8.0;
  static const double legendBadgeHeight = 6.0;
  static const double legendBadgeFontSize = 6.5;
  static const double legendItemSpacing = 58.0;
}

// ============================================================================
// DADOS ESTRUTURAIS
// ============================================================================

/// Grid de peças do veículo (5 linhas x 3 colunas)
/// String vazia ("") indica posição da imagem do veículo
class VehiclePartsGrid {
  static const List<List<String>> grid = [
    ['pLamaE', 'capo', 'pLamaD'],
    ['colunaE', 'teto', 'colunaD'],
    ['pDiantE', '', 'pDiantD'],
    ['pTrasE', 'pMalasS', 'pTrasD'],
    ['lateralE', 'pMalasI', 'lateralD']
  ];
}

/// Tipos de danos com suas cores
class DamageType {
  final int value;
  final String label;
  final PdfColor color;
  
  const DamageType(this.value, this.label, this.color);
  
  static final List<DamageType> all = [
    DamageType(20, '20', BudgetPdfColors.damageLow),
    DamageType(30, '30', BudgetPdfColors.damageMedium),
    DamageType(40, '40', BudgetPdfColors.damageHigh),
  ];
}

/// Materiais especiais
class SpecialMaterial {
  final String key;
  final String translationKey;
  final String percentage;
  
  const SpecialMaterial(this.key, this.translationKey, this.percentage);
  
  static const List<SpecialMaterial> all = [
    SpecialMaterial('A', 'aluminum', '+25%'),
    SpecialMaterial('K', 'glue', '+30%'),
    SpecialMaterial('P', 'paint', ''),
  ];
}

// ============================================================================
// CHAVES DE TRADUÇÃO
// ============================================================================
class PdfTranslationKeys {
  // Cabeçalho
  static const String companyName = 'pdf.companyName';
  static const String companySubtitle = 'pdf.companySubtitle';
  static const String budgetTitle = 'pdf.budgetTitle';
  
  // Campos de informação
  static const String client = 'budgets.client';
  static const String date = 'budgets.date';
  static const String vehicle = 'budgets.vehicle';
  static const String plate = 'budgets.plate';
  static const String chassis = 'budgets.pdf.chassisNumber';
  static const String notInformed = 'budgets.pdf.notInformed';
  
  // Grid de danos
  static const String vehicleDamageTitle = 'budgets.form.vehicleDamageTitle';
  static const String specialMaterials = 'budgets.form.specialMaterials';
  
  // Materiais
  static const String aluminum = 'budgets.form.aluminum';
  static const String glue = 'budgets.form.glue';
  static const String paint = 'budgets.form.paint';
  
  // Peças do veículo (prefixo)
  static const String vehiclePartPrefix = 'budgets.vehicleParts.';
  
  // Detalhes do orçamento
  static const String budgetNumber = 'budgets.pdf.budgetNumber';
  static const String totalValue = 'budgets.pdf.totalValue';
  static const String status = 'budgets.pdf.status';
  
  // Status
  static const String statusDraft = 'budgets.status.draft';
  static const String statusSent = 'budgets.status.sent';
  static const String statusApproved = 'budgets.status.approved';
  static const String statusRejected = 'budgets.status.rejected';
}

// ============================================================================
// CONFIGURAÇÕES DE IMAGEM
// ============================================================================
class PdfImageConfig {
  static const String fallbackText = 'VEÍCULO';
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/// Gera chave de parte do veículo para acesso aos dados
String getPartKey(int rowIndex, int colIndex) {
  return 'part_${rowIndex}_$colIndex';
}

/// Calcula posição X para coluna do grid
double getGridColumnX(int colIndex) {
  return PdfMeasurements.margin + colIndex * PdfMeasurements.gridCellWidth;
}

/// Calcula posição Y para linha do grid
double getGridRowY(int rowIndex) {
  return PdfMeasurements.gridStartY + 4 + rowIndex * PdfMeasurements.gridCellHeight;
}
