import 'package:flutter/material.dart';

/// Paleta de cores do Euro Dent Experts - sincronizada com o app web
/// Baseada em client/src/index.css
class AppColors {
  // ========================================
  // CORES PRINCIPAIS (Primary)
  // ========================================
  
  /// Azul royal vibrante - cor primária do app
  /// Web: #2563EB (HSL: 212 80% 42%)
  static const Color primary = Color(0xFF2563EB);
  static const Color primaryLight = Color(0xFF3B82F6);
  static const Color primaryDark = Color(0xFF1E40AF);
  
  /// Branco puro - texto sobre primary
  static const Color primaryForeground = Color(0xFFFFFFFF);
  
  // ========================================
  // CORES DE FUNDO (Background)
  // ========================================
  
  /// Azul muito claro - fundo principal
  /// Web: #F8FAFC (HSL: 210 20% 98%)
  static const Color background = Color(0xFFF8FAFC);
  
  /// Azul escuro intenso - texto principal
  /// Web: #0F172A (HSL: 224 71% 4%)
  static const Color foreground = Color(0xFF0F172A);
  
  // ========================================
  // CORES DE CARDS
  // ========================================
  
  /// Branco puro - fundo de cards
  static const Color card = Color(0xFFFFFFFF);
  static const Color cardForeground = Color(0xFF0F172A);
  
  // ========================================
  // CORES SECUNDÁRIAS
  // ========================================
  
  /// Azul claro suave - fundo secundário
  /// Web: #F1F5F9 (HSL: 210 40% 96%)
  static const Color secondary = Color(0xFFF1F5F9);
  
  /// Azul escuro intenso - texto sobre secondary
  /// Web: #1E3A8A (HSL: 222 47% 25%)
  static const Color secondaryForeground = Color(0xFF1E3A8A);
  
  // ========================================
  // CORES MUTED (Suave)
  // ========================================
  
  /// Azul claro suave - elementos desabilitados
  /// Web: #F1F5F9 (HSL: 210 40% 96%)
  static const Color muted = Color(0xFFF1F5F9);
  
  /// Azul médio - texto desabilitado
  /// Web: #64748B (HSL: 215 25% 40%)
  static const Color mutedForeground = Color(0xFF64748B);
  
  // ========================================
  // CORES DE SUCESSO/ACCENT
  // ========================================
  
  /// Verde vibrante - ações positivas
  /// Web: #10B981 (HSL: 142 71% 45%)
  static const Color success = Color(0xFF10B981);
  static const Color successForeground = Color(0xFFFFFFFF);
  
  // ========================================
  // CORES DE ERRO/DESTRUTIVAS
  // ========================================
  
  /// Vermelho vibrante - ações destrutivas
  /// Web: #EF4444 (HSL: 0 84% 60%)
  static const Color destructive = Color(0xFFEF4444);
  static const Color destructiveForeground = Color(0xFFFFFFFF);
  
  // ========================================
  // CORES DE BORDAS E INPUTS
  // ========================================
  
  /// Borda azulada
  /// Web: #E2E8F0 (HSL: 214 32% 91%)
  static const Color border = Color(0xFFE2E8F0);
  static const Color input = Color(0xFFE2E8F0);
  
  // ========================================
  // CORES PARA GRÁFICOS (Charts)
  // ========================================
  
  /// Azul royal vibrante
  static const Color chart1 = Color(0xFF2563EB);
  
  /// Verde vibrante
  static const Color chart2 = Color(0xFF10B981);
  
  /// Laranja vibrante
  /// Web: #F59E0B (HSL: 34 98% 50%)
  static const Color chart3 = Color(0xFFF59E0B);
  
  /// Roxo vibrante
  /// Web: #8B5CF6 (HSL: 262 83% 58%)
  static const Color chart4 = Color(0xFF8B5CF6);
  
  /// Azul turquesa
  /// Web: #0EA5E9 (HSL: 196 94% 43%)
  static const Color chart5 = Color(0xFF0EA5E9);
  
  // ========================================
  // CORES DE STATUS (Dashboard)
  // ========================================
  
  /// Laranja - Em Andamento
  static const Color statusInProgress = Color(0xFFF59E0B);
  
  /// Verde - Concluídas
  static const Color statusCompleted = Color(0xFF10B981);
  
  /// Azul - Aguardando Aprovação
  static const Color statusPendingApproval = Color(0xFF2563EB);
  
  /// Teal - Aprovadas
  static const Color statusApproved = Color(0xFF14B8A6);
  
  /// Roxo - Faturadas
  static const Color statusInvoiced = Color(0xFF8B5CF6);
  
  /// Índigo - Pagas
  static const Color statusPaid = Color(0xFF6366F1);
  
  // ========================================
  // CORES DE TIPO DE SERVIÇO
  // ========================================
  
  /// Azul - Amassado
  static const Color serviceAmassado = Color(0xFF2563EB);
  
  /// Verde - Granizo
  static const Color serviceGranizo = Color(0xFF10B981);
  
  /// Laranja - Outros
  static const Color serviceOutros = Color(0xFFF59E0B);
  
  // ========================================
  // FUNÇÕES AUXILIARES
  // ========================================
  
  /// Retorna a cor com opacidade
  static Color withOpacity(Color color, double opacity) {
    return color.withOpacity(opacity);
  }
  
  /// Retorna uma versão mais clara da cor
  static Color lighter(Color color, [double amount = 0.1]) {
    assert(amount >= 0 && amount <= 1);
    final hsl = HSLColor.fromColor(color);
    final hslLight = hsl.withLightness((hsl.lightness + amount).clamp(0.0, 1.0));
    return hslLight.toColor();
  }
  
  /// Retorna uma versão mais escura da cor
  static Color darker(Color color, [double amount = 0.1]) {
    assert(amount >= 0 && amount <= 1);
    final hsl = HSLColor.fromColor(color);
    final hslDark = hsl.withLightness((hsl.lightness - amount).clamp(0.0, 1.0));
    return hslDark.toColor();
  }
}
