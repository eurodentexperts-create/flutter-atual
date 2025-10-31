import 'package:flutter/material.dart';

class ErrorMessages {
  /// Get localized error message based on HTTP status code (static version)
  static String getMessageByStatusCode(int statusCode, {String? backendMessage}) {
    // Use backend message if provided for specific codes
    if (backendMessage != null && backendMessage.isNotEmpty) {
      switch (statusCode) {
        case 400:
        case 403:
        case 409:
        case 422:
          return backendMessage;
      }
    }

    // Default messages by status code (Portuguese)
    switch (statusCode) {
      case 400:
        return 'Dados inválidos. Verifique as informações enviadas.';
      case 401:
        return 'Sessão expirada. Faça login novamente.';
      case 403:
        return backendMessage ?? 'Você não tem permissão para esta ação.';
      case 404:
        return 'Recurso não encontrado.';
      case 409:
        return backendMessage ?? 'Conflito de dados. O recurso já existe ou está em uso.';
      case 422:
        return backendMessage ?? 'Erro de validação. Verifique os dados enviados.';
      case 429:
        return 'Muitas requisições. Aguarde um momento e tente novamente.';
      case 500:
        return 'Erro no servidor. Tente novamente mais tarde.';
      case 502:
      case 503:
      case 504:
        return 'Serviço temporariamente indisponível. Tente novamente.';
      default:
        return backendMessage ?? 'Erro $statusCode. Tente novamente.';
    }
  }

  /// Get success message with icon
  static Map<String, dynamic> success(String message) {
    return {
      'message': message,
      'icon': Icons.check_circle,
      'color': Colors.green,
    };
  }

  /// Get error message with icon
  static Map<String, dynamic> error(String message) {
    return {
      'message': message,
      'icon': Icons.error,
      'color': Colors.red,
    };
  }

  /// Get info message with icon
  static Map<String, dynamic> info(String message) {
    return {
      'message': message,
      'icon': Icons.info,
      'color': Colors.blue,
    };
  }

  /// Get warning message with icon
  static Map<String, dynamic> warning(String message) {
    return {
      'message': message,
      'icon': Icons.warning,
      'color': Colors.orange,
    };
  }
}

/// Helper function to show snackbar with icon
void showSnackBar(
  BuildContext context, {
  required String message,
  required IconData icon,
  required Color color,
}) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Row(
        children: [
          Icon(icon, color: Colors.white),
          const SizedBox(width: 8),
          Expanded(child: Text(message)),
        ],
      ),
      backgroundColor: color,
      behavior: SnackBarBehavior.floating,
      duration: const Duration(seconds: 3),
    ),
  );
}

/// Helper function to show success snackbar
void showSuccessSnackBar(BuildContext context, String message) {
  showSnackBar(
    context,
    message: message,
    icon: Icons.check_circle,
    color: Colors.green,
  );
}

/// Helper function to show error snackbar
void showErrorSnackBar(BuildContext context, String message) {
  showSnackBar(
    context,
    message: message,
    icon: Icons.error,
    color: Colors.red,
  );
}

/// Helper function to show info snackbar
void showInfoSnackBar(BuildContext context, String message) {
  showSnackBar(
    context,
    message: message,
    icon: Icons.info,
    color: Colors.blue,
  );
}

/// Helper function to show warning snackbar
void showWarningSnackBar(BuildContext context, String message) {
  showSnackBar(
    context,
    message: message,
    icon: Icons.warning,
    color: Colors.orange,
  );
}
