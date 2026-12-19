import 'package:flutter/material.dart';

/// Configurable backend base URL.
/// Chrome: `flutter run -d chrome`
/// Android phone: `flutter run --dart-define=API_URL=http://<MY_PC_IP>:3000`
const String apiBaseUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://localhost:3000',
);

class RootColors {
  static const Color bg = Color(0xFFF8F9F5);
  static const Color card = Color(0xFFFFFFFF);
  static const Color line = Color(0xFFE2E9E0);
  static const Color soft = Color(0xFFEEF4EC);
  static const Color green = Color(0xFF124426);
  static const Color greenDark = Color(0xFF0D331C);
  static const Color greenLeaf = Color(0xFF2D8A4E);
  static const Color sage = Color(0xFF8FD19E);
  static const Color ink = Color(0xFF14261A);
  static const Color muted = Color(0xFF4A6352);
  static const Color faint = Color(0xFF738A7A);
  static const Color splashBg = Color(0xFFF2F4ED);
  static const Color amber = Color(0xFF7D5613);
  static const Color amberSoft = Color(0xFFF5EFE2);
  static const Color red = Color(0xFFB42318);
  static const Color redSoft = Color(0xFFFDECEA);
  static const Color blue = Color(0xFF1B5B7A);
  static const Color blueSoft = Color(0xFFE6F2F7);
}

ThemeData buildRootTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: RootColors.green,
    primary: RootColors.green,
    secondary: RootColors.greenLeaf,
    surface: RootColors.card,
    onSurface: RootColors.ink,
    error: RootColors.red,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: RootColors.bg,
    cardTheme: CardThemeData(
      color: RootColors.card,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: RootColors.line),
      ),
    ),
    dividerTheme: const DividerThemeData(color: RootColors.line, thickness: 1),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: RootColors.soft,
      hintStyle: const TextStyle(color: RootColors.faint, fontSize: 14),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: const BorderSide(color: RootColors.line),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: const BorderSide(color: RootColors.line),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: const BorderSide(color: RootColors.green, width: 1.6),
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: RootColors.green,
        foregroundColor: Colors.white,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: RootColors.greenDark,
        backgroundColor: RootColors.soft,
        side: const BorderSide(color: RootColors.line),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
      ),
    ),
    textTheme: const TextTheme(
      headlineSmall: TextStyle(
        color: RootColors.ink,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.4,
      ),
      titleLarge: TextStyle(
        color: RootColors.ink,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.3,
      ),
      titleMedium: TextStyle(
        color: RootColors.ink,
        fontWeight: FontWeight.w700,
      ),
      bodyMedium: TextStyle(color: RootColors.ink, height: 1.45),
      bodySmall: TextStyle(color: RootColors.muted, fontSize: 12.5),
    ),
  );
}
