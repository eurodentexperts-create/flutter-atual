import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';

class AppLocalizations {
  AppLocalizations(this.locale);

  final Locale locale;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static final Map<String, Map<String, String>> _localizedValues = {
    'pt_BR': {
      'title': 'Euro Dent Experts',
      'dashboard': 'Dashboard',
      'clients': 'Clientes',
      'service_orders': 'Ordens de Serviço',
      'budgets': 'Orçamentos',
      'invoices': 'Faturas',
      'financial': 'Financeiro',
    },
    'de_DE': {
      'title': 'Euro Dent Experts',
      'dashboard': 'Dashboard',
      'clients': 'Kunden',
      'service_orders': 'Aufträge',
      'budgets': 'Angebote',
      'invoices': 'Rechnungen',
      'financial': 'Finanzen',
    },
    'es_ES': {
      'title': 'Euro Dent Experts',
      'dashboard': 'Panel',
      'clients': 'Clientes',
      'service_orders': 'Órdenes de Servicio',
      'budgets': 'Presupuestos',
      'invoices': 'Facturas',
      'financial': 'Financiero',
    },
  };

  String translate(String key) {
    final languageCode = '${locale.languageCode}_${locale.countryCode}';
    return _localizedValues[languageCode]?[key] ?? key;
  }
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    return ['pt', 'de', 'es'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(AppLocalizations(locale));
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}
