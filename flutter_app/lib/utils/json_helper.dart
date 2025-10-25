import 'package:flutter/foundation.dart';

class JsonHelper {
  static int parseInt(dynamic value, {int defaultValue = 0}) {
    try {
      if (value == null) return defaultValue;
      if (value is int) return value;
      if (value is String) return int.parse(value);
      if (value is num) return value.toInt();
      return defaultValue;
    } catch (e) {
      debugPrint('Error parsing int: $value - $e');
      return defaultValue;
    }
  }

  static double parseDouble(dynamic value, {double defaultValue = 0.0}) {
    try {
      if (value == null) return defaultValue;
      if (value is double) return value;
      if (value is int) return value.toDouble();
      if (value is String) return double.parse(value);
      if (value is num) return value.toDouble();
      return defaultValue;
    } catch (e) {
      debugPrint('Error parsing double: $value - $e');
      return defaultValue;
    }
  }

  static double? parseDoubleNullable(dynamic value) {
    try {
      if (value == null) return null;
      if (value is double) return value;
      if (value is int) return value.toDouble();
      if (value is String) return double.parse(value);
      if (value is num) return value.toDouble();
      return null;
    } catch (e) {
      debugPrint('Error parsing nullable double: $value - $e');
      return null;
    }
  }

  static String parseString(dynamic value, {String defaultValue = ''}) {
    try {
      if (value == null) return defaultValue;
      return value.toString();
    } catch (e) {
      debugPrint('Error parsing string: $value - $e');
      return defaultValue;
    }
  }

  static String? parseStringNullable(dynamic value) {
    try {
      if (value == null) return null;
      return value.toString();
    } catch (e) {
      debugPrint('Error parsing nullable string: $value - $e');
      return null;
    }
  }

  static DateTime parseDateTime(dynamic value, {DateTime? defaultValue}) {
    try {
      if (value == null) return defaultValue ?? DateTime.now();
      if (value is DateTime) return value;
      if (value is String) return DateTime.parse(value);
      return defaultValue ?? DateTime.now();
    } catch (e) {
      debugPrint('Error parsing DateTime: $value - $e');
      return defaultValue ?? DateTime.now();
    }
  }

  static DateTime? parseDateTimeNullable(dynamic value) {
    try {
      if (value == null) return null;
      if (value is DateTime) return value;
      if (value is String && value.isNotEmpty) return DateTime.parse(value);
      return null;
    } catch (e) {
      debugPrint('Error parsing nullable DateTime: $value - $e');
      return null;
    }
  }

  static int? parseIntNullable(dynamic value) {
    try {
      if (value == null) return null;
      if (value is int) return value;
      if (value is String) return int.parse(value);
      if (value is num) return value.toInt();
      return null;
    } catch (e) {
      debugPrint('Error parsing nullable int: $value - $e');
      return null;
    }
  }

  static bool parseBool(dynamic value, {bool defaultValue = false}) {
    try {
      if (value == null) return defaultValue;
      if (value is bool) return value;
      if (value is int) return value != 0;
      if (value is String) {
        final lower = value.toLowerCase();
        if (lower == 'true' || lower == '1') return true;
        if (lower == 'false' || lower == '0') return false;
      }
      return defaultValue;
    } catch (e) {
      debugPrint('Error parsing bool: $value - $e');
      return defaultValue;
    }
  }
}
