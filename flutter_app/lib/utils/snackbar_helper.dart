import 'package:flutter/material.dart';

/// Helper class for displaying styled SnackBars with icons throughout the app
/// 
/// Usage:
/// ```dart
/// SnackbarHelper.showSuccess(context, 'Operação realizada com sucesso');
/// SnackbarHelper.showError(context, 'Erro ao realizar operação');
/// SnackbarHelper.showInfo(context, 'Informação importante');
/// SnackbarHelper.showWarning(context, 'Atenção necessária');
/// ```
class SnackbarHelper {
  // Private constructor to prevent instantiation
  SnackbarHelper._();

  /// Show a success SnackBar with a green checkmark icon
  /// 
  /// [context] - BuildContext to show the SnackBar
  /// [message] - Message to display
  /// [duration] - Optional duration (default: 3 seconds)
  static void showSuccess(
    BuildContext context,
    String message, {
    Duration duration = const Duration(seconds: 3),
  }) {
    _showSnackBar(
      context,
      message: message,
      backgroundColor: Colors.green.shade600,
      icon: Icons.check_circle,
      iconColor: Colors.white,
      duration: duration,
    );
  }

  /// Show an error SnackBar with a red X icon
  /// 
  /// [context] - BuildContext to show the SnackBar
  /// [message] - Error message to display
  /// [duration] - Optional duration (default: 4 seconds for errors)
  static void showError(
    BuildContext context,
    String message, {
    Duration duration = const Duration(seconds: 4),
  }) {
    _showSnackBar(
      context,
      message: message,
      backgroundColor: Colors.red.shade600,
      icon: Icons.error,
      iconColor: Colors.white,
      duration: duration,
    );
  }

  /// Show an info SnackBar with a blue info icon
  /// 
  /// [context] - BuildContext to show the SnackBar
  /// [message] - Info message to display
  /// [duration] - Optional duration (default: 3 seconds)
  static void showInfo(
    BuildContext context,
    String message, {
    Duration duration = const Duration(seconds: 3),
  }) {
    _showSnackBar(
      context,
      message: message,
      backgroundColor: Colors.blue.shade600,
      icon: Icons.info,
      iconColor: Colors.white,
      duration: duration,
    );
  }

  /// Show a warning SnackBar with an orange/yellow warning icon
  /// 
  /// [context] - BuildContext to show the SnackBar
  /// [message] - Warning message to display
  /// [duration] - Optional duration (default: 4 seconds for warnings)
  static void showWarning(
    BuildContext context,
    String message, {
    Duration duration = const Duration(seconds: 4),
  }) {
    _showSnackBar(
      context,
      message: message,
      backgroundColor: Colors.orange.shade700,
      icon: Icons.warning,
      iconColor: Colors.white,
      duration: duration,
    );
  }

  /// Internal method to show a styled SnackBar
  static void _showSnackBar(
    BuildContext context, {
    required String message,
    required Color backgroundColor,
    required IconData icon,
    required Color iconColor,
    required Duration duration,
  }) {
    // Remove any existing SnackBars first
    ScaffoldMessenger.of(context).clearSnackBars();

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(
              icon,
              color: iconColor,
              size: 24,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
        backgroundColor: backgroundColor,
        duration: duration,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
        ),
        margin: const EdgeInsets.all(16),
        elevation: 6,
      ),
    );
  }
}
