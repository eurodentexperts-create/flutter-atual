import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'app_spacing.dart';

/// App-wide theme configuration
/// Sincronizado com client/src/index.css
class AppTheme {
  AppTheme._();

  // ========================================
  // TAMANHOS MÍNIMOS DE TOQUE (Touch Targets)
  // ========================================
  
  /// Tamanho mínimo recomendado para alvos de toque (WCAG 2.1 Level AAA)
  /// Garante acessibilidade em dispositivos móveis
  static const double minTouchTargetSize = 44.0;
  
  /// Tamanho mínimo para ícones em botões
  static const double minIconSize = 24.0;
  
  /// Padding mínimo para botões
  static const EdgeInsets minButtonPadding = EdgeInsets.symmetric(
    horizontal: 16.0,
    vertical: 12.0,
  );

  // ========================================
  // TEMAS LIGHT E DARK
  // ========================================

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      
      // Paleta de cores
      colorScheme: ColorScheme.light(
        primary: AppColors.primary,
        primaryContainer: AppColors.primaryLight,
        secondary: AppColors.secondary,
        secondaryContainer: AppColors.secondary,
        surface: AppColors.card,
        background: AppColors.background,
        error: AppColors.destructive,
        onPrimary: AppColors.primaryForeground,
        onSecondary: AppColors.secondaryForeground,
        onSurface: AppColors.foreground,
        onBackground: AppColors.foreground,
        onError: AppColors.destructiveForeground,
        outline: AppColors.border,
      ),
      
      // Configurações de toque
      materialTapTargetSize: MaterialTapTargetSize.padded,
      
      // AppBar Theme
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.primaryForeground,
        elevation: 0,
        centerTitle: true,
        toolbarHeight: 56,
        iconTheme: IconThemeData(
          color: AppColors.primaryForeground,
          size: minIconSize,
        ),
      ),
      
      // Card Theme
      cardTheme: CardTheme(
        color: AppColors.card,
        elevation: 2,
        shadowColor: Colors.black.withOpacity(0.05),
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusMd,
        ),
        margin: AppSpacing.paddingMd,
      ),
      
      // Button Themes
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: AppColors.primaryForeground,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          elevation: 2,
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppColors.primary,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.primary,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          side: BorderSide(color: AppColors.border),
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      // IconButton Theme - WCAG 2.1 AAA Compliant
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          iconSize: minIconSize,
          padding: EdgeInsets.all(AppSpacing.sm),
        ),
      ),
      
      // FloatingActionButton Theme
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.primaryForeground,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusMd,
        ),
      ),
      
      // Input Decoration Theme
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.background,
        border: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: AppColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: AppColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: AppColors.primary, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: AppColors.destructive),
        ),
        contentPadding: EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.sm,
        ),
      ),
      
      // Chip Theme (for badges)
      chipTheme: ChipThemeData(
        backgroundColor: AppColors.secondary,
        labelStyle: TextStyle(
          color: AppColors.secondaryForeground,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
        padding: EdgeInsets.symmetric(
          horizontal: AppSpacing.sm,
          vertical: 4,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
      
      // Divider Theme
      dividerTheme: DividerThemeData(
        color: AppColors.border,
        thickness: 1,
        space: AppSpacing.md,
      ),
      
      // SnackBar Theme
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AppColors.foreground,
        contentTextStyle: TextStyle(color: AppColors.background),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusSm,
        ),
      ),
      
      // Typography
      textTheme: TextTheme(
        displayLarge: TextStyle(
          fontSize: 32,
          fontWeight: FontWeight.bold,
          color: AppColors.foreground,
        ),
        displayMedium: TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.bold,
          color: AppColors.foreground,
        ),
        displaySmall: TextStyle(
          fontSize: 24,
          fontWeight: FontWeight.bold,
          color: AppColors.foreground,
        ),
        headlineMedium: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: AppColors.foreground,
        ),
        titleLarge: TextStyle(
          fontSize: 18,
          fontWeight: FontWeight.w600,
          color: AppColors.foreground,
        ),
        titleMedium: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w500,
          color: AppColors.foreground,
        ),
        bodyLarge: TextStyle(
          fontSize: 16,
          color: AppColors.foreground,
        ),
        bodyMedium: TextStyle(
          fontSize: 14,
          color: AppColors.foreground,
        ),
        labelLarge: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: AppColors.foreground,
        ),
      ),
    );
  }

  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      
      // Paleta de cores (modo escuro)
      colorScheme: ColorScheme.dark(
        primary: AppColors.primaryLight,
        primaryContainer: AppColors.primary,
        secondary: Color(0xFF1E2F56),
        secondaryContainer: Color(0xFF1E2F56),
        surface: Color(0xFF141C2F),
        background: Color(0xFF121A2B),
        error: Color(0xFFF87171),
        onPrimary: Colors.white,
        onSecondary: Color(0xFFF8FAFC),
        onSurface: Color(0xFFE2E8F0),
        onBackground: Color(0xFFE2E8F0),
        onError: Colors.white,
        outline: Color(0xFF213562),
      ),
      
      // Configurações de toque
      materialTapTargetSize: MaterialTapTargetSize.padded,
      
      // AppBar Theme (Dark)
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.primaryLight,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: true,
        toolbarHeight: 56,
        iconTheme: IconThemeData(
          color: Colors.white,
          size: minIconSize,
        ),
      ),
      
      // Card Theme (Dark)
      cardTheme: CardTheme(
        color: Color(0xFF141C2F),
        elevation: 2,
        shadowColor: Colors.black.withOpacity(0.2),
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusMd,
        ),
        margin: AppSpacing.paddingMd,
      ),
      
      // Button Themes (Dark)
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primaryLight,
          foregroundColor: Colors.white,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          elevation: 2,
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppColors.primaryLight,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.primaryLight,
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          padding: minButtonPadding,
          side: BorderSide(color: Color(0xFF213562)),
          shape: RoundedRectangleBorder(
            borderRadius: AppSpacing.borderRadiusSm,
          ),
        ),
      ),
      
      // IconButton Theme - WCAG 2.1 AAA Compliant (Dark)
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          minimumSize: Size(minTouchTargetSize, minTouchTargetSize),
          iconSize: minIconSize,
          padding: EdgeInsets.all(AppSpacing.sm),
        ),
      ),
      
      // FloatingActionButton Theme (Dark)
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: AppColors.primaryLight,
        foregroundColor: Colors.white,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusMd,
        ),
      ),
      
      // Input Decoration Theme (Dark)
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Color(0xFF1E2F56),
        border: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: Color(0xFF213562)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: Color(0xFF213562)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: AppColors.primaryLight, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: AppSpacing.borderRadiusSm,
          borderSide: BorderSide(color: Color(0xFFF87171)),
        ),
        contentPadding: EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.sm,
        ),
      ),
      
      // Chip Theme (for badges) - Dark with high contrast
      chipTheme: ChipThemeData(
        backgroundColor: Color(0xFF1E2F56),
        labelStyle: TextStyle(
          color: Color(0xFFF8FAFC),
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
        padding: EdgeInsets.symmetric(
          horizontal: AppSpacing.sm,
          vertical: 4,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
      
      // Divider Theme (Dark)
      dividerTheme: DividerThemeData(
        color: Color(0xFF213562),
        thickness: 1,
        space: AppSpacing.md,
      ),
      
      // SnackBar Theme (Dark)
      snackBarTheme: SnackBarThemeData(
        backgroundColor: Color(0xFFE2E8F0),
        contentTextStyle: TextStyle(color: Color(0xFF121A2B)),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: AppSpacing.borderRadiusSm,
        ),
      ),
      
      // Typography (Dark)
      textTheme: TextTheme(
        displayLarge: TextStyle(
          fontSize: 32,
          fontWeight: FontWeight.bold,
          color: Color(0xFFE2E8F0),
        ),
        displayMedium: TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.bold,
          color: Color(0xFFE2E8F0),
        ),
        displaySmall: TextStyle(
          fontSize: 24,
          fontWeight: FontWeight.bold,
          color: Color(0xFFE2E8F0),
        ),
        headlineMedium: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: Color(0xFFE2E8F0),
        ),
        titleLarge: TextStyle(
          fontSize: 18,
          fontWeight: FontWeight.w600,
          color: Color(0xFFE2E8F0),
        ),
        titleMedium: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w500,
          color: Color(0xFFE2E8F0),
        ),
        bodyLarge: TextStyle(
          fontSize: 16,
          color: Color(0xFFE2E8F0),
        ),
        bodyMedium: TextStyle(
          fontSize: 14,
          color: Color(0xFFE2E8F0),
        ),
        labelLarge: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: Color(0xFFE2E8F0),
        ),
      ),
    );
  }

  // ========================================
  // HELPERS PARA BADGES COM ALTO CONTRASTE
  // ========================================
  
  /// Retorna um Container de badge com alto contraste (WCAG AA)
  static Widget buildBadge({
    required String text,
    required Color backgroundColor,
    Color? textColor,
    EdgeInsets? padding,
  }) {
    return Container(
      padding: padding ?? EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: 4,
      ),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: textColor ?? Colors.white,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
  
  /// Badge de sucesso (verde com texto branco - contraste 4.5:1+)
  static Widget successBadge(String text) {
    return buildBadge(
      text: text,
      backgroundColor: Color(0xFF16A34A), // Verde escuro para melhor contraste
      textColor: Colors.white,
    );
  }
  
  /// Badge de erro (vermelho com texto branco - contraste 4.5:1+)
  static Widget errorBadge(String text) {
    return buildBadge(
      text: text,
      backgroundColor: Color(0xFFDC2626), // Vermelho escuro para melhor contraste
      textColor: Colors.white,
    );
  }
  
  /// Badge de aviso (amarelo escuro com texto branco - contraste 4.5:1+)
  static Widget warningBadge(String text) {
    return buildBadge(
      text: text,
      backgroundColor: Color(0xFFD97706), // Amarelo/laranja escuro
      textColor: Colors.white,
    );
  }
  
  /// Badge de informação (azul com texto branco - contraste 4.5:1+)
  static Widget infoBadge(String text) {
    return buildBadge(
      text: text,
      backgroundColor: Color(0xFF2563EB), // Azul primary
      textColor: Colors.white,
    );
  }
}
