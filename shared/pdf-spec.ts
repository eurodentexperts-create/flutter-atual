/**
 * Especificação Canônica de Layout e Design para PDFs de Orçamento
 * 
 * Este arquivo define todos os parâmetros visuais, medidas e configurações
 * usadas na geração de PDFs de orçamento, garantindo paridade total entre
 * as versões Web (jsPDF) e Flutter (pdf package).
 * 
 * IMPORTANTE: Qualquer mudança visual nos PDFs DEVE ser feita aqui primeiro.
 */

// ============================================================================
// CORES (RGB 0-255)
// ============================================================================
export const PDF_COLORS = {
  // Cores principais
  headerBg: { r: 25, g: 35, b: 55 },           // #192337 - Azul escuro principal
  headerBgLight: { r: 30, g: 45, b: 70 },      // #1E2D46 - Azul escuro mais claro
  goldAccent: { r: 255, g: 193, b: 7 },        // #FFC107 - Dourado elegante
  
  // Cores de fundo
  containerBg: { r: 248, g: 250, b: 252 },     // #F8FAFC - Cinza muito claro
  legendBg: { r: 252, g: 253, b: 255 },        // #FCFDFF - Quase branco
  cellBg: { r: 255, g: 255, b: 255 },          // #FFFFFF - Branco puro
  cellHeaderBg: { r: 248, g: 250, b: 252 },    // #F8FAFC - Cinza muito claro
  
  // Bordas
  borderLight: { r: 230, g: 235, b: 245 },     // #E6EBF5 - Borda sutil
  borderMedium: { r: 220, g: 225, b: 235 },    // #DCE1EB - Borda média
  borderDark: { r: 210, g: 215, b: 225 },      // #D2D7E1 - Borda escura
  
  // Textos
  textPrimary: { r: 25, g: 35, b: 55 },        // #192337 - Azul escuro
  textSecondary: { r: 55, g: 65, b: 85 },      // #374155 - Cinza escuro moderno
  textMuted: { r: 75, g: 85, b: 105 },         // #4B5569 - Cinza médio
  textLight: { r: 150, g: 150, b: 150 },       // #969696 - Cinza claro
  textSubtle: { r: 200, g: 210, b: 230 },      // #C8D2E6 - Azul claro suave
  
  // Danos (tipos de severidade)
  damageLow: { r: 70, g: 130, b: 180 },        // #4682B4 - SteelBlue (20mm)
  damageMedium: { r: 255, g: 140, b: 0 },      // #FF8C00 - DarkOrange (30mm)
  damageHigh: { r: 220, g: 20, b: 60 },        // #DC143C - Crimson (40mm)
  
  // Fundo dos campos de valor
  inputBgActive: { r: 240, g: 248, b: 255 },   // #F0F8FF - Azul muito claro
  inputBgInactive: { r: 250, g: 250, b: 250 }, // #FAFAFA - Cinza muito claro
  
  // Badge inativo
  badgeInactiveBg: { r: 248, g: 250, b: 252 }, // #F8FAFC
  badgeInactiveText: { r: 160, g: 170, b: 185 }, // #A0AAB9
  
  // Status
  statusDraft: { r: 107, g: 114, b: 128 },     // #6B7280
  statusSent: { r: 59, g: 130, b: 246 },       // #3B82F6
  statusApproved: { r: 16, g: 185, b: 129 },   // #10B981
  statusRejected: { r: 239, g: 68, b: 68 },    // #EF4444
  
  // Orçamento
  budgetNumber: { r: 37, g: 99, b: 235 },      // #2563EB - Azul médio
  totalValue: { r: 16, g: 185, b: 129 },       // #10B981 - Verde
} as const;

// ============================================================================
// MEDIDAS (em milímetros)
// ============================================================================
export const PDF_MEASUREMENTS = {
  // Página
  pageFormat: 'a4',
  pageWidth: 210,
  pageHeight: 297,
  margin: 20,
  
  // Cabeçalho
  headerHeight: 16,
  headerAccentHeight: 2,
  headerGoldLineWidth: 1.5,
  headerTitleFontSize: 14,
  headerSubtitleFontSize: 7,
  headerLogoXOffset: 20, // margin
  headerLogoYOffset: 10,
  headerSubtitleXOffset: 45,
  headerGoldLineY: 12,
  
  // Container de informações
  infoContainerStartY: 22,
  infoContainerHeight: 20,
  infoContainerBorderRadius: 2,
  infoContainerBorderWidth: 0.5,
  infoContainerPadding: 5,
  infoLabelFontSize: 9,
  infoLabelOffset: 25,
  infoRowSpacing: 6,
  
  // Grid de danos
  gridStartY: 48,
  gridHeaderHeight: 7,
  gridHeaderPadding: 3,
  gridHeaderFontSize: 9,
  gridCellWidth: (210 - 2 * 20) / 3, // (pageWidth - 2 * margin) / 3
  gridCellHeight: 44,
  gridCellBorderRadius: 4,
  gridCellBorderWidth: 0.3,
  gridCellHeaderHeight: 12,
  gridCellHeaderBorderWidth: 1.5,
  gridCellPartNameFontSize: 7.5,
  gridCellPartNameY: 7,
  gridDamageIndicatorRadius: 1.5,
  gridDamageLabelFontSize: 6.5,
  gridDamageValueFontSize: 7,
  gridDamageValueFontSizeInactive: 6,
  gridDamageFieldHeight: 6,
  gridDamageFieldWidth: 18,
  gridDamageFieldBorderWidth: 0.8,
  gridDamageFieldBorderWidthInactive: 0.3,
  gridDamageFieldBorderRadius: 2,
  gridDamageRowSpacing: 7,
  gridMaterialBadgeWidth: 10,
  gridMaterialBadgeHeight: 7,
  gridMaterialBadgeFontSize: 6,
  gridMaterialBadgeFontSizeInactive: 5.5,
  gridMaterialBadgeBottomOffset: 7,
  
  // Célula de imagem do veículo
  imageCellPadding: 2,
  imageCellBorderRadius: 5,
  imageCellBorderWidth: 0.5,
  imageCellInnerBorderWidth: 1,
  
  // Legenda de materiais
  legendTopMargin: 8,
  legendPadding: 12,
  legendBorderRadius: 4,
  legendBorderWidth: 0.5,
  legendGoldLineWidth: 2,
  legendTitleFontSize: 9,
  legendItemFontSize: 7.5,
  legendBadgeWidth: 8,
  legendBadgeHeight: 6,
  legendBadgeFontSize: 6.5,
  legendItemSpacing: 58,
} as const;

// ============================================================================
// TIPOGRAFIA
// ============================================================================
export const PDF_TYPOGRAPHY = {
  // Família de fonte padrão
  fontFamily: 'helvetica',
  
  // Pesos
  fontWeightNormal: 'normal',
  fontWeightBold: 'bold',
  
  // Tamanhos (em pontos) - principais
  fontSize: {
    h1: 18,
    h2: 16,
    h3: 14,
    body: 10,
    bodySmall: 9,
    caption: 8,
    tiny: 7,
  },
} as const;

// ============================================================================
// DADOS ESTRUTURAIS
// ============================================================================

/**
 * Grid de peças do veículo (5 linhas x 3 colunas)
 * Chave vazia ("") indica posição da imagem do veículo
 */
export const VEHICLE_PARTS_GRID = [
  ["pLamaE", "capo", "pLamaD"],
  ["colunaE", "teto", "colunaD"],
  ["pDiantE", "", "pDiantD"],
  ["pTrasE", "pMalasS", "pTrasD"],
  ["lateralE", "pMalasI", "lateralD"]
] as const;

/**
 * Tipos de danos com suas cores e labels
 */
export const DAMAGE_TYPES = [
  { value: 20, label: "20", colorKey: 'damageLow' },
  { value: 30, label: "30", colorKey: 'damageMedium' },
  { value: 40, label: "40", colorKey: 'damageHigh' },
] as const;

/**
 * Materiais especiais
 */
export const SPECIAL_MATERIALS = [
  { key: "A", translationKey: "aluminum", percentage: "+25%" },
  { key: "K", translationKey: "glue", percentage: "+30%" },
  { key: "P", translationKey: "paint", percentage: "" },
] as const;

// ============================================================================
// CHAVES DE TRADUÇÃO
// ============================================================================

/**
 * Chaves de tradução usadas no PDF
 * Devem corresponder aos arquivos de i18n
 */
export const PDF_TRANSLATION_KEYS = {
  // Cabeçalho
  companyName: 'pdf.companyName',
  companySubtitle: 'pdf.companySubtitle',
  budgetTitle: 'pdf.budgetTitle',
  
  // Campos de informação
  client: 'budgets.client',
  date: 'budgets.date',
  vehicle: 'budgets.vehicle',
  plate: 'budgets.plate',
  chassis: 'budgets.pdf.chassisNumber',
  notInformed: 'budgets.pdf.notInformed',
  
  // Grid de danos
  vehicleDamageTitle: 'budgets.form.vehicleDamageTitle',
  specialMaterials: 'budgets.form.specialMaterials',
  
  // Materiais
  aluminum: 'budgets.form.aluminum',
  glue: 'budgets.form.glue',
  paint: 'budgets.form.paint',
  
  // Peças do veículo (prefixo: budgets.vehicleParts.)
  vehiclePartPrefix: 'budgets.vehicleParts.',
  
  // Detalhes do orçamento
  budgetNumber: 'budgets.pdf.budgetNumber',
  totalValue: 'budgets.pdf.totalValue',
  status: 'budgets.pdf.status',
  
  // Status
  statusDraft: 'budgets.status.draft',
  statusSent: 'budgets.status.sent',
  statusApproved: 'budgets.status.approved',
  statusRejected: 'budgets.status.rejected',
} as const;

// ============================================================================
// CONFIGURAÇÕES DE IMAGEM
// ============================================================================
export const PDF_IMAGE_CONFIG = {
  quality: 'MEDIUM',
  format: 'JPEG',
  fallbackText: 'VEÍCULO',
  fallbackIcon: '🚗',
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Converte cor RGB para formato hexadecimal
 */
export function rgbToHex(rgb: { r: number; g: number; b: number }): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

/**
 * Converte cor RGB para array [R, G, B]
 */
export function rgbToArray(rgb: { r: number; g: number; b: number }): [number, number, number] {
  return [rgb.r, rgb.g, rgb.b];
}

/**
 * Calcula posição X para coluna do grid
 */
export function getGridColumnX(colIndex: number): number {
  return PDF_MEASUREMENTS.margin + colIndex * PDF_MEASUREMENTS.gridCellWidth;
}

/**
 * Calcula posição Y para linha do grid
 */
export function getGridRowY(rowIndex: number): number {
  return PDF_MEASUREMENTS.gridStartY + 4 + rowIndex * PDF_MEASUREMENTS.gridCellHeight;
}

/**
 * Gera chave de parte do veículo para acesso aos dados
 */
export function getPartKey(rowIndex: number, colIndex: number): string {
  return `part_${rowIndex}_${colIndex}`;
}
