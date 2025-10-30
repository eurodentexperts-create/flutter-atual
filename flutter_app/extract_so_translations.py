#!/usr/bin/env python3
"""
Script to extract Service Orders translations from app_localizations.dart
and convert them to ARB format with camelCase keys.
"""

import re
import json

def snake_to_camel(snake_str):
    """Convert snake_case to camelCase"""
    components = snake_str.split('_')
    return components[0] + ''.join(x.title() for x in components[1:])

def extract_translations(file_path, locale_key):
    """Extract translations for a specific locale"""
    with open(file_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    # Find the start of the locale section
    start_idx = -1
    for i, line in enumerate(lines):
        if f"'{locale_key}':" in line:
            start_idx = i
            break
    
    if start_idx == -1:
        print(f"Could not find locale {locale_key}")
        return {}
    
    # Find the end (next locale or end of map)
    end_idx = len(lines)
    brace_count = 0
    for i in range(start_idx, len(lines)):
        line = lines[i]
        brace_count += line.count('{') - line.count('}')
        if brace_count == 0 and i > start_idx:
            end_idx = i + 1
            break
    
    locale_content = ''.join(lines[start_idx:end_idx])
    
    # Extract all 'so_' keys
    translations = {}
    pattern = r"'(so_[a-z_]+)':\s*'([^'\\]*(?:\\.[^'\\]*)*)'"
    
    for match in re.finditer(pattern, locale_content):
        key = match.group(1)
        value = match.group(2)
        # Handle escape sequences
        value = value.replace("\\'", "'").replace("\\n", "\n")
        # Convert to camelCase
        camel_key = snake_to_camel(key)
        translations[camel_key] = value
    
    return translations

def main():
    locales = {
        'pt_BR': ('flutter_app/lib/utils/app_localizations.dart', 'pt'),
        'de_DE': ('flutter_app/lib/utils/app_localizations.dart', 'de'),
        'es_ES': ('flutter_app/lib/utils/app_localizations.dart', 'es')
    }
    
    results = {}
    
    for locale_key, (file_path, output_locale) in locales.items():
        translations = extract_translations(file_path, locale_key)
        results[output_locale] = translations
        print(f"\n{locale_key} ({output_locale}): {len(translations)} translations found")
        # Print first few to verify
        for i, (k, v) in enumerate(list(translations.items())[:5]):
            print(f"  {k}: {v}")
    
    # Save to JSON files for easy import
    for locale, translations in results.items():
        output_file = f'so_translations_{locale}.json'
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(translations, f, ensure_ascii=False, indent=2)
        print(f"\nSaved {len(translations)} translations to {output_file}")

if __name__ == '__main__':
    main()
