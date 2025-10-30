# Language Selection Feature - Flutter App

**Date**: 2025-10-30  
**Status**: ✅ Implemented and Approved

## Overview
Sistema híbrido de seleção de idioma que combina detecção automática do sistema com escolha manual do usuário nas Configurações.

## Comportamento

### 1️⃣ Primeira Abertura do App
- **Detecção Automática**: Usa o idioma do sistema operacional do dispositivo
- Se o dispositivo está em Português → App em PT-BR
- Se o dispositivo está em Alemão → App em DE-DE  
- Se o dispositivo está em Espanhol → App em ES-ES
- Se idioma não suportado → Fallback para PT-BR (primeiro da lista)

### 2️⃣ Seleção Manual pelo Usuário
**Localização**: Configurações → Logo abaixo do toggle "Modo Escuro"

**Opções Disponíveis**:
- 🔄 **Automático (Sistema)** - Volta a usar idioma do dispositivo
- 🇧🇷 **Português** - Força PT-BR
- 🇩🇪 **Deutsch (Alemão)** - Força DE-DE
- 🇪🇸 **Español (Espanhol)** - Força ES-ES

**Comportamento**:
- ✅ Mudança **instantânea** ao selecionar
- ✅ **Persistido** entre sessões (salvo em SharedPreferences)
- ✅ Opção "Automático" reseta para idioma do sistema

### 3️⃣ Reabertura do App
- **Mantém a escolha do usuário** se foi feita seleção manual
- **Respeita idioma do sistema** se usuário nunca selecionou ou escolheu "Automático"

## Arquitetura Técnica

### LocaleProvider (`lib/providers/locale_provider.dart`)
```dart
class LocaleProvider extends ChangeNotifier {
  Locale? _locale;  // null = sistema automático
  
  // Métodos:
  - setLocale(Locale) → Salva escolha do usuário
  - clearLocale() → Volta para automático
  - _loadLocale() → Carrega preferência salva no init
}
```

**Persistência**: SharedPreferences com chave `selected_locale`

### Main.dart Integration
```dart
MultiProvider(
  providers: [
    ChangeNotifierProvider(create: (_) => LocaleProvider()), // Primeiro!
    // ... outros providers
  ],
  child: Consumer3<LocaleProvider, AuthProvider, ThemeProvider>(
    builder: (context, localeProvider, ...) {
      return MaterialApp(
        locale: localeProvider.locale,  // null = auto
        supportedLocales: [
          Locale('pt', 'BR'),
          Locale('de', 'DE'),
          Locale('es', 'ES'),
        ],
        // ...
      );
    },
  ),
)
```

**Mudança Crítica**: Removido `locale: const Locale('pt', 'BR')` hardcoded

### Settings UI (`lib/screens/settings_screen.dart`)
```dart
Consumer<LocaleProvider>(
  builder: (context, localeProvider, _) => DropdownButton<String>(
    value: _getCurrentLanguageCode(localeProvider),
    items: [
      DropdownMenuItem(value: 'auto', child: Text('Automático (Sistema)')),
      DropdownMenuItem(value: 'pt_BR', child: Text('🇧🇷 Português')),
      DropdownMenuItem(value: 'de_DE', child: Text('🇩🇪 Deutsch')),
      DropdownMenuItem(value: 'es_ES', child: Text('🇪🇸 Español')),
    ],
    onChanged: (value) {
      if (value == 'auto') {
        localeProvider.clearLocale();
      } else {
        final parts = value!.split('_');
        localeProvider.setLocale(Locale(parts[0], parts[1]));
      }
    },
  ),
)
```

**Helper Method**:
```dart
String _getCurrentLanguageCode(LocaleProvider provider) {
  if (provider.locale == null) return 'auto';
  final locale = provider.locale!;
  return '${locale.languageCode}_${locale.countryCode}';
}
```

## Traduções Adicionadas

### Chaves (5 novas)
- `settings_language` - "Idioma" / "Sprache" / "Idioma"
- `settings_language_auto` - "Automático (Sistema)" / "Automatisch (System)" / "Automático (Sistema)"
- `settings_language_pt` - "Português" / "Português (Portugiesisch)" / "Português (Portugués)"
- `settings_language_de` - "Deutsch (Alemão)" / "Deutsch" / "Deutsch (Alemán)"
- `settings_language_es` - "Español (Espanhol)" / "Español (Spanisch)" / "Español"

### Getters em AppLocalizations
```dart
String get settingsLanguage => translate('settings_language');
String get settingsLanguageAuto => translate('settings_language_auto');
String get settingsLanguagePt => translate('settings_language_pt');
String get settingsLanguageDe => translate('settings_language_de');
String get settingsLanguageEs => translate('settings_language_es');
```

## Arquivos Modificados

1. **Criados**:
   - `flutter_app/lib/providers/locale_provider.dart`
   - `flutter_app/docs/i18n-language-selection.md` (este arquivo)

2. **Modificados**:
   - `flutter_app/lib/main.dart` - Provider + Consumer3 + locale binding
   - `flutter_app/lib/screens/settings_screen.dart` - UI do seletor
   - `flutter_app/lib/utils/app_localizations.dart` - 5 chaves PT/DE/ES + getters
   - `flutter_app/lib/l10n/app_pt_BR.arb` - Sincronizado
   - `flutter_app/lib/l10n/app_de_DE.arb` - Sincronizado
   - `flutter_app/lib/l10n/app_es_ES.arb` - Sincronizado

## Validação

### ✅ Testes Manuais Necessários
1. **Detecção Automática**:
   - [ ] Mudar idioma do dispositivo para PT → App em PT
   - [ ] Mudar idioma do dispositivo para DE → App em DE
   - [ ] Mudar idioma do dispositivo para ES → App em ES

2. **Seleção Manual**:
   - [ ] Ir em Configurações → Selecionar Deutsch → Interface em alemão
   - [ ] Selecionar Español → Interface em espanhol
   - [ ] Selecionar Português → Interface em português
   - [ ] Mudança deve ser **instantânea** (sem reiniciar app)

3. **Persistência**:
   - [ ] Selecionar idioma manual
   - [ ] Fechar o app completamente
   - [ ] Reabrir → Idioma mantido

4. **Opção Automático**:
   - [ ] Selecionar idioma manual
   - [ ] Voltar para "Automático (Sistema)"
   - [ ] Verificar se voltou para idioma do dispositivo

## Notas de Implementação

### SharedPreferences
- **Chave**: `selected_locale`
- **Formato**: `"pt_BR"`, `"de_DE"`, `"es_ES"` ou ausente (auto)
- **Load**: Assíncrono no init do LocaleProvider
- **Clear**: Remove chave para voltar ao padrão

### Hierarquia de Decisão
```
1. LocaleProvider.locale != null? → Usa escolha do usuário
2. LocaleProvider.locale == null? → Flutter detecta sistema
3. Sistema não suportado? → Fallback para primeiro em supportedLocales (PT-BR)
```

### Debug Logs
```dart
debugPrint('[LocaleProvider] Locale saved: pt_BR');
debugPrint('[LocaleProvider] Locale cleared - using system default');
```

## Aprovação Architect

**Status**: ✅ APPROVED  
**Date**: 2025-10-30  
**Review**: Manual language selection correctly wired end-to-end. LocaleProvider asynchronously restores, persists choices, and clears to system default. MaterialApp.locale bound correctly. Settings dropdown offers Auto/PT/DE/ES with localized labels.

## Próximos Passos

1. ✅ Implementação completa
2. ⏳ Testes manuais em dispositivo/emulador
3. ⏳ Validar opção "Auto" com diferentes idiomas do sistema
4. 🔜 Considerar testes unitários para LocaleProvider

## UX Considerations

**Por que híbrido é melhor:**
- ✅ Usuário não precisa configurar na primeira vez
- ✅ Flexibilidade para escolher idioma diferente do sistema
- ✅ Turistas/multilíngues podem ajustar facilmente
- ✅ Sempre pode voltar ao padrão com "Automático"
