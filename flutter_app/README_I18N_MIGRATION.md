# Flutter i18n Migration Guide

## Overview
This document outlines the migration from hardcoded translations (1865 lines in `app_localizations.dart`) to Flutter's native l10n system using `.arb` files.

## What Was Done (F-I1 & F-I2 Fixes)

### 1. Created .arb Files
- **Location**: `lib/l10n/`
- **Files**: 
  - `app_pt_BR.arb` (Portuguese - Brazil)
  - `app_de_DE.arb` (German - Germany)
  - `app_es_ES.arb` (Spanish - Spain)
  
### 2. Configured l10n.yaml
- **Location**: `flutter_app/l10n.yaml`
- **Generates**: Type-safe localization classes automatically
- **Output**: `lib/generated/l10n/app_localizations.dart`

### 3. Updated pubspec.yaml
- Added `generate: true` to enable Flutter's code generation
- Configured flutter_localizations

## Current Status

### ✅ Completed
- Infrastructure setup (.arb files, l10n.yaml, pubspec configuration)
- Sample translations (~120 keys covering main modules)
- Backward compatibility maintained (hardcoded translations still active as fallback)

### 📝 Pending
- Full migration of remaining ~1700+ translation keys
- Update all screens to use generated classes
- Remove old `app_localizations.dart` after complete migration

## How to Use

### Generate Localization Classes
```bash
flutter gen-l10n
# or
flutter pub get  # Automatically triggers generation
```

This creates type-safe classes in `lib/generated/l10n/`.

### Using Translations in Code

**NEW WAY (Recommended)**:
```dart
import 'package:flutter_gen/gen_l10n/app_localizations.dart';

// In your widget
Text(AppLocalizations.of(context)!.dashboard)
```

**OLD WAY (Current - still works)**:
```dart
import 'utils/app_localizations.dart';

// In your widget
Text(AppLocalizations.of(context)!.translate('dashboard'))
```

## Migration Strategy

### Phase 1: Infrastructure ✅
- Set up .arb files and configuration
- Create sample translations

### Phase 2: Gradual Migration
1. **Module by Module**: Migrate one module at a time (e.g., Dashboard → Clients → Service Orders)
2. **Test Each Module**: Ensure all languages work correctly
3. **Maintain Fallback**: Keep old system until 100% migrated

### Phase 3: Cleanup
1. Remove `utils/app_localizations.dart`
2. Update all imports to use generated classes
3. Clean up pubspec and dependencies

## Adding New Translations

### 1. Add to .arb Files
Edit all three files simultaneously:
- `lib/l10n/app_pt_BR.arb`
- `lib/l10n/app_de_DE.arb`
- `lib/l10n/app_es_ES.arb`

### 2. Example
```json
{
  "myNewKey": "Minha tradução",
  "@myNewKey": {
    "description": "Description of what this text is for"
  }
}
```

### 3. Regenerate
```bash
flutter pub get
```

### 4. Use in Code
```dart
Text(AppLocalizations.of(context)!.myNewKey)
```

## Key Differences

### Naming Convention
- **Old**: `snake_case` with underscores → `'dashboard_title'`
- **New**: `camelCase` → `dashboardTitle`

### Translation Keys Mapping
| Old Key | New Key | PT | DE | ES |
|---------|---------|----|----|---|
| `dashboard` | `dashboard` | Dashboard | Dashboard | Panel |
| `service_orders` | `serviceOrders` | Ordens de Serviço | Aufträge | Órdenes |
| `status_in_progress` | `statusInProgress` | Em Andamento | In Bearbeitung | En Progreso |

## Benefits

### Type Safety ✅
- Compile-time checks for missing translations
- Auto-completion in IDE
- No runtime errors from typos

### Maintainability ✅
- Centralized translation management
- Clear structure (JSON format)
- Easy to review changes (Git diffs)

### Performance ✅
- Generated code is optimized
- No runtime map lookups
- Smaller app bundle

## Environment Variables (F-S1 Fix)

Also implemented `.env` for API configuration:

```bash
# flutter_app/.env
API_BASE_URL=https://your-api-url.com
APP_ENV=development
```

## Next Steps

1. **Generate l10n code**: Run `flutter pub get`
2. **Test with sample keys**: Verify Dashboard, Clients, Budgets use new translations
3. **Migrate incrementally**: Add remaining keys module by module
4. **Remove fallback**: Once 100% migrated, remove old `app_localizations.dart`

## References

- [Flutter Internationalization Guide](https://docs.flutter.dev/development/accessibility-and-localization/internationalization)
- [ARB File Format](https://github.com/google/app-resource-bundle/wiki/ApplicationResourceBundleSpecification)
- [Flutter gen-l10n](https://docs.flutter.dev/development/accessibility-and-localization/internationalization#configuring-the-l10n-yaml-file)
