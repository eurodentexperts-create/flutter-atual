import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LocaleProvider extends ChangeNotifier {
  Locale? _locale;
  static const String _localeKey = 'selected_locale';

  Locale? get locale => _locale;

  LocaleProvider() {
    _loadLocale();
  }

  Future<void> _loadLocale() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final languageCode = prefs.getString(_localeKey);
      
      if (languageCode != null) {
        final parts = languageCode.split('_');
        if (parts.length == 2) {
          _locale = Locale(parts[0], parts[1]);
        } else {
          _locale = Locale(languageCode);
        }
        notifyListeners();
      }
    } catch (e) {
      debugPrint('[LocaleProvider] Error loading locale: $e');
    }
  }

  Future<void> setLocale(Locale locale) async {
    _locale = locale;
    notifyListeners();
    
    try {
      final prefs = await SharedPreferences.getInstance();
      final localeString = locale.countryCode != null 
          ? '${locale.languageCode}_${locale.countryCode}'
          : locale.languageCode;
      await prefs.setString(_localeKey, localeString);
      debugPrint('[LocaleProvider] Locale saved: $localeString');
    } catch (e) {
      debugPrint('[LocaleProvider] Error saving locale: $e');
    }
  }

  Future<void> clearLocale() async {
    _locale = null;
    notifyListeners();
    
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_localeKey);
      debugPrint('[LocaleProvider] Locale cleared - using system default');
    } catch (e) {
      debugPrint('[LocaleProvider] Error clearing locale: $e');
    }
  }

  bool get isSystemDefault => _locale == null;
}
