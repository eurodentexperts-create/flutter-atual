#!/bin/bash
# Script de diagnóstico - Flutter App Health Check
# Uso: ./audit/scripts/flutter-diagnostic.sh

echo "📱 GSA Flutter - Diagnostic Check"
echo "=================================="
echo ""

cd flutter_app || { echo "❌ flutter_app directory not found"; exit 1; }

echo "🔍 1. Flutter Environment"
echo "-------------------------"
flutter --version | head -3

echo ""
echo "🔍 2. Dependencies Status"
echo "-------------------------"
flutter pub get > /dev/null 2>&1
flutter pub outdated 2>&1 | head -20

echo ""
echo "🔍 3. Analysis Options"
echo "---------------------"
if [ -f "analysis_options.yaml" ]; then
    echo "✅ analysis_options.yaml exists"
    echo "   Key settings:"
    grep -E "avoid_print|prefer_const" analysis_options.yaml | sed 's/^/   /'
    
    if grep -q "avoid_print: false" analysis_options.yaml; then
        echo "   ❌ WARNING: avoid_print is disabled (FL-LI1)"
    fi
else
    echo "❌ analysis_options.yaml NOT FOUND"
fi

echo ""
echo "🔍 4. Hardcoded API URL Check"
echo "-----------------------------"
if grep -rn "https://" lib/services/api_service.dart 2>/dev/null | grep -i "baseurl"; then
    echo "❌ CRITICAL: Hardcoded URL found (FL-S1)"
else
    echo "✅ No hardcoded URLs found"
fi

echo ""
echo "🔍 5. Translations Check"
echo "------------------------"
if [ -d "assets/translations" ]; then
    file_count=$(find assets/translations -type f -name "*.json" 2>/dev/null | wc -l)
    if [ "$file_count" -eq 0 ]; then
        echo "❌ CRITICAL: assets/translations/ is EMPTY (FL-I2)"
    else
        echo "✅ Found $file_count translation files"
        find assets/translations -name "*.json"
    fi
else
    echo "❌ assets/translations/ directory not found"
fi

# Check for hardcoded translations
lines=$(wc -l < lib/l10n/app_localizations.dart 2>/dev/null || echo "0")
if [ "$lines" -gt 1000 ]; then
    echo "❌ WARNING: app_localizations.dart has $lines lines (FL-I1)"
    echo "   Hardcoded translations should be moved to JSON"
fi

echo ""
echo "🔍 6. iOS Support"
echo "-----------------"
if [ -d "ios" ]; then
    echo "✅ ios/ directory exists"
else
    echo "❌ ios/ directory NOT FOUND (FL-M2)"
fi

echo ""
echo "🔍 7. Permissions Check (Android)"
echo "----------------------------------"
if [ -f "android/app/src/main/AndroidManifest.xml" ]; then
    echo "Declared permissions:"
    grep -oP 'android:name="android.permission.\K[^"]+' android/app/src/main/AndroidManifest.xml | sed 's/^/   - /'
    
    # Check for camera/storage
    if ! grep -q "CAMERA" android/app/src/main/AndroidManifest.xml; then
        echo "   ⚠️  CAMERA permission not declared (FL-S4)"
    fi
else
    echo "❌ AndroidManifest.xml not found"
fi

echo ""
echo "💡 Summary:"
echo "   Run full analysis: cd flutter_app && flutter analyze"
echo "   Check for null-safety: flutter pub outdated --mode=null-safety"
echo ""
