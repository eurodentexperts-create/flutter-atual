import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:sentry_flutter/sentry_flutter.dart';
import 'providers/auth_provider.dart';
import 'providers/client_provider.dart';
import 'providers/service_order_provider.dart';
import 'providers/budget_provider.dart';
import 'providers/invoice_provider.dart';
import 'providers/theme_provider.dart';
import 'providers/locale_provider.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';
import 'theme/app_theme.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';

// F-S1 FIX: Load environment variables before app initialization
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Load environment variables from .env file (if exists)
  try {
    await dotenv.load(fileName: ".env");
    debugPrint('[ENV] Loaded .env file successfully');
  } catch (e) {
    // .env not found - will use fallback defaults (common in production builds)
    debugPrint('[ENV] No .env file found, using defaults');
  }
  
  // MONITORING: Get Sentry DSN from environment
  final sentryDsn = dotenv.maybeGet('SENTRY_DSN_FLUTTER');
  final isProduction = kReleaseMode; // Only enable in production builds
  
  // MONITORING: Initialize Sentry (production only)
  if (isProduction && sentryDsn != null && sentryDsn.isNotEmpty) {
    await SentryFlutter.init(
      (options) {
        options.dsn = sentryDsn;
        options.environment = kReleaseMode ? 'production' : 'development';
        
        // Performance Monitoring
        options.tracesSampleRate = 1.0;
        
        // Session Replay (mobile)
        options.enableAutoSessionTracking = true;
        
        // Attach screenshots on errors
        options.attachScreenshot = true;
        options.screenshotQuality = SentryScreenshotQuality.low;
        
        // Release tracking
        options.release = dotenv.maybeGet('SENTRY_RELEASE');
        
        // Before send hook - sanitize sensitive data
        options.beforeSend = (event, hint) {
          // Remove sensitive data
          if (event.contexts.device != null) {
            event.contexts.device = event.contexts.device?.copyWith(
              name: '[redacted]',
              model: '[redacted]',
            );
          }
          return event;
        };
        
        debugPrint('[Sentry] Initialized for production');
      },
      appRunner: () => runZonedGuarded(() {
        FlutterError.onError = (FlutterErrorDetails details) {
          FlutterError.presentError(details);
          debugPrint('Flutter Error: ${details.exception}');
          debugPrint('Stack trace: ${details.stack}');
        };
        
        runApp(const EuroDentApp());
      }, (error, stack) {
        debugPrint('Uncaught error: $error');
        debugPrint('Stack trace: $stack');
      }),
    );
  } else {
    debugPrint('[Sentry] Skipping initialization (production: $isProduction, DSN provided: ${sentryDsn != null && sentryDsn.isNotEmpty})');
    
    runZonedGuarded(() {
      FlutterError.onError = (FlutterErrorDetails details) {
        FlutterError.presentError(details);
        debugPrint('Flutter Error: ${details.exception}');
        debugPrint('Stack trace: ${details.stack}');
      };
      
      runApp(const EuroDentApp());
    }, (error, stack) {
      debugPrint('Uncaught error: $error');
      debugPrint('Stack trace: $stack');
    });
  }
}

class EuroDentApp extends StatelessWidget {
  const EuroDentApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => LocaleProvider()),
        ChangeNotifierProvider(create: (_) => ThemeProvider()),
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => ClientProvider()),
        ChangeNotifierProvider(create: (_) => ServiceOrderProvider()),
        ChangeNotifierProvider(create: (_) => BudgetProvider()),
        ChangeNotifierProvider(create: (_) => InvoiceProvider()),
      ],
      child: Consumer3<LocaleProvider, AuthProvider, ThemeProvider>(
        builder: (context, localeProvider, authProvider, themeProvider, _) {
          return MaterialApp(
            title: 'Euro Dent Experts',
            debugShowCheckedModeBanner: false,
            themeMode: themeProvider.themeMode,
            theme: AppTheme.lightTheme,
            darkTheme: AppTheme.darkTheme,
            localizationsDelegates: const [
              AppLocalizations.delegate,
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            supportedLocales: const [
              Locale('pt', 'BR'),
              Locale('de', 'DE'),
              Locale('es', 'ES'),
            ],
            locale: localeProvider.locale,
            home: const SplashScreen(),
            routes: {
              '/login': (context) => const LoginScreen(),
              '/home': (context) => const HomeScreen(),
            },
          );
        },
      ),
    );
  }
}
