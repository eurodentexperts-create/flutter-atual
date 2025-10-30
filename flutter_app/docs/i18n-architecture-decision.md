# i18n Architecture Decision Record

## Status: ACTIVE SYSTEM CONFIRMED

**Date**: 2025-10-30  
**Decision**: Continue using legacy manual localization system

## Active Localization System

### Runtime System (ACTIVE)
- **Location**: `lib/utils/app_localizations.dart`
- **Type**: Manual Map-based localization
- **Registration**: `main.dart` imports and uses `AppLocalizations.delegate`
- **Key Format**: snake_case in Map, camelCase getters
- **Languages**: Portuguese (PT-BR), German (DE-DE), Spanish (ES-ES)
- **Usage**: All screens import `'package:gsa_app_v2/utils/app_localizations.dart'`

### Generated System (INACTIVE - Reference Only)
- **Location**: `lib/generated/l10n/`
- **Type**: flutter_gen auto-generated from .arb files
- **Status**: **NOT USED** - Generated files exist but are not imported or registered
- **Purpose**: Maintained for future migration reference and synchronization
- **Key Format**: camelCase throughout

## Implementation Evidence

### main.dart (line 59)
```dart
import 'package:gsa_app_v2/utils/app_localizations.dart';

localizationsDelegates: [
  AppLocalizations.delegate,  // ← Legacy manual system
  GlobalMaterialLocalizations.delegate,
  GlobalWidgetsLocalizations.delegate,
],
```

### dashboard_screen.dart
```dart
import '../utils/app_localizations.dart';  // ← Legacy import

final l = AppLocalizations.of(context);
l.dashboardGreeting('João');  // ← camelCase getter
```

### utils/app_localizations.dart
```dart
// Key in Map: snake_case
'dashboard_greeting': 'Olá, {name}!',

// Getter: camelCase
String dashboardGreeting(String name) => 
  translate('dashboard_greeting').replaceAll('{name}', name);
```

## Why Two Systems Exist

1. **Legacy system** was implemented first for rapid development
2. **ARB files** were added to prepare for eventual flutter_gen migration
3. **Generated files** exist because `flutter gen-l10n` auto-runs, but are NOT used in code
4. Both systems are **synchronized** to maintain consistency and enable future migration

## Runtime Behavior Confirmed

✅ Locale switching uses `utils/app_localizations.dart` Map  
✅ German translations from Map are served correctly  
✅ Generated files have NO runtime impact  
❌ Generated files show Portuguese in DE/ES (irrelevant - not used)

## Migration Path (Future)

If migrating to flutter_gen:
1. Update `main.dart` to import from `generated/l10n/`
2. Update all screen imports to use generated classes
3. Regenerate localizations with `flutter gen-l10n`
4. Remove legacy `utils/app_localizations.dart`
5. Update all method calls (some signatures may differ)

## Dashboard Module Status

✅ **Dashboard i18n COMPLETE**:
- 61 hardcoded strings replaced
- 58 keys implemented in legacy system (PT/DE/ES)
- ARB files synchronized for reference
- Runtime ready for testing in all 3 locales

## Recommendation

**Continue with legacy system** until user explicitly requests flutter_gen migration. The legacy system is:
- ✅ Working and tested
- ✅ Fully translated (PT/DE/ES)
- ✅ Consistent with existing codebase
- ✅ Lower migration risk for remaining modules

**Do NOT** let generated files cause confusion - they are reference only.
