import 'package:flutter/foundation.dart';

class Logger {
  static void log(String message, {String tag = 'APP'}) {
    if (kDebugMode) {
      debugPrint('[$tag] $message');
    }
  }

  static void error(String message, {Object? error, StackTrace? stackTrace, String tag = 'ERROR'}) {
    if (kDebugMode) {
      debugPrint('[$tag] $message');
      if (error != null) debugPrint('Error: $error');
      if (stackTrace != null) debugPrint('StackTrace: $stackTrace');
    }
  }

  static void warning(String message, {String tag = 'WARNING'}) {
    if (kDebugMode) {
      debugPrint('[$tag] $message');
    }
  }

  static void info(String message, {String tag = 'INFO'}) {
    if (kDebugMode) {
      debugPrint('[$tag] $message');
    }
  }
}
