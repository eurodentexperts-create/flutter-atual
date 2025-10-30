# Login & Splash i18n Keys Audit

**Module**: Login Screen + Splash Screen  
**Date**: 2025-10-30  
**Screens**: `login_screen.dart`, `splash_screen.dart`  
**Total Hardcoded Texts**: 14

## Login Screen (11 texts)

### App Branding
1. **Line 101**: `'Euro Dent Experts'`
   - Key: `appName`
   - PT: "Euro Dent Experts"
   - DE: "Euro Dent Experts"
   - ES: "Euro Dent Experts"
   - Note: Brand name, same across locales

2. **Line 108**: `'Gestão de Serviços Automotivos'`
   - Key: `appTagline`
   - PT: "Gestão de Serviços Automotivos"
   - DE: "Automotive Service Management"
   - ES: "Gestión de Servicios Automotrices"

### Form Labels
3. **Line 121**: `'Usuário'`
   - Key: `loginUsername`
   - PT: "Usuário"
   - DE: "Benutzer"
   - ES: "Usuario"

4. **Line 145**: `'Senha'`
   - Key: `loginPassword`
   - PT: "Senha"
   - DE: "Passwort"
   - ES: "Contraseña"

### Accessibility Labels (Semantics)
5. **Line 115**: `'Campo de nome de usuário'`
   - Key: `loginUsernameFieldSemantic`
   - PT: "Campo de nome de usuário"
   - DE: "Benutzername-Feld"
   - ES: "Campo de nombre de usuario"

6. **Line 138**: `'Campo de senha'`
   - Key: `loginPasswordFieldSemantic`
   - PT: "Campo de senha"
   - DE: "Passwort-Feld"
   - ES: "Campo de contraseña"

7. **Line 174**: `'Botão de login'`
   - Key: `loginButtonSemantic`
   - PT: "Botão de login"
   - DE: "Anmelde-Schaltfläche"
   - ES: "Botón de inicio de sesión"

### Validation Messages
8. **Line 129**: `'Por favor, insira seu usuário'`
   - Key: `loginUsernameRequired`
   - PT: "Por favor, insira seu usuário"
   - DE: "Bitte geben Sie Ihren Benutzernamen ein"
   - ES: "Por favor, ingrese su usuario"

9. **Line 165**: `'Por favor, insira sua senha'`
   - Key: `loginPasswordRequired`
   - PT: "Por favor, insira sua senha"
   - DE: "Bitte geben Sie Ihr Passwort ein"
   - ES: "Por favor, ingrese su contraseña"

### Error Messages
10. **Line 53**: `'Erro ao fazer login: ${e.toString()}'`
    - Key: `loginErrorWithMessage(message)`
    - PT: "Erro ao fazer login: {message}"
    - DE: "Fehler bei der Anmeldung: {message}"
    - ES: "Error al iniciar sesión: {message}"
    - Parameterized: `{message}`

### Buttons
11. **Line 195**: `'Entrar'`
    - Key: `loginSubmitButton`
    - PT: "Entrar"
    - DE: "Anmelden"
    - ES: "Iniciar sesión"

## Splash Screen (3 texts)

### App Branding
1. **Line 282**: `'EURO DENT EXPERTS'`
   - Key: `appNameUppercase`
   - PT: "EURO DENT EXPERTS"
   - DE: "EURO DENT EXPERTS"
   - ES: "EURO DENT EXPERTS"
   - Note: Brand name, uppercase variant

2. **Line 326**: `'Gestão de Serviços Automotivos'`
   - Key: `appTagline` (reuse from Login)
   - Same translations as above

### Loading States
3. **Line 360**: `'Carregando...'`
   - Key: `loadingMessage`
   - PT: "Carregando..."
   - DE: "Lädt..."
   - ES: "Cargando..."

## Key Summary

**Total Unique Keys**: 13 (1 reused: `appTagline`)

### Grouped by Category:
- **App Branding**: 3 keys (appName, appNameUppercase, appTagline)
- **Form Labels**: 2 keys (loginUsername, loginPassword)
- **Semantics**: 3 keys (loginUsernameFieldSemantic, loginPasswordFieldSemantic, loginButtonSemantic)
- **Validation**: 2 keys (loginUsernameRequired, loginPasswordRequired)
- **Errors**: 1 key (loginErrorWithMessage)
- **Buttons**: 1 key (loginSubmitButton)
- **Loading**: 1 key (loadingMessage)

### Naming Convention:
- All keys use **camelCase**
- Prefixes: `login*`, `app*`, `loading*`
- Parameterized methods use `(param)` syntax

## Implementation Plan

1. ✅ Audit complete - 14 texts identified
2. ⏳ Add keys to `app_localizations.dart` (PT/DE/ES)
3. ⏳ Sync `.arb` files with new keys
4. ⏳ Replace hardcoded texts in both screens
5. ⏳ Validate in all 3 locales
