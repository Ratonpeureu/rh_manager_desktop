// lib/core/theme/app_theme.dart
import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

// ═══════════════════════════════════════════════════════════════════
//  COULEURS
// ═══════════════════════════════════════════════════════════════════

class AppColors {
  // ── Palettes primaires ────────────────────────────────────────
  // Parent — indigo / violet (comme le hero "Keep learning")
  static const parentPrimary      = Color(0xFF6B5DD3);
  static const parentPrimaryDark  = Color(0xFF4A3DB0);
  static const parentPrimaryLight = Color(0xFF8B7FE8);
  static const parentSecondary    = Color(0xFFA89BF0);
  static const parentSoft         = Color(0xFFEDE9FE);

  // Teacher — émeraude / teal (comme le bouton nav actif)
  static const teacherPrimary      = Color(0xFF0D6E4F);
  static const teacherPrimaryDark  = Color(0xFF064F37);
  static const teacherPrimaryLight = Color(0xFF16A67A);
  static const teacherSecondary    = Color(0xFF4ECDC4);
  // ─── ENSEIGNANT — palette dédiée ────────────────────────────────
  static const teacherBg       = Color(0xFFF3F7F4);  // sage très clair
  static const teacherBgAlt    = Color(0xFFE8F1EB);  // version plus dense
  static const teacherInk      = Color(0xFF06281D);  // vert presque noir
  static const teacherInkSoft  = Color(0xFF3A6B58);  // vert doux textes secondaires
  static const teacherSoft     = Color(0xFFE0F0E5);  // fond pastel pour cartes
  static const teacherHighlight= Color(0xFF1EA97B);  // vert clair pour accents
  static const teacherDanger   = Color(0xFFC0392B);  // rouge moins agressif que le parent

  // ── Fonds ─────────────────────────────────────────────────────
  static const background     = Color(0xFFFAF7F2);   // crème chaud
  static const backgroundAlt  = Color(0xFFF2EDE5);
  static const surface        = Colors.white;
  static const surfaceAlt     = Color(0xFFF6F8FB);

  // ── Sémantiques ───────────────────────────────────────────────
  static const danger       = Color(0xFFFF5757);
  static const dangerSoft   = Color(0xFFFFE5E5);
  static const warning      = Color(0xFFF5A623);
  static const warningSoft  = Color(0xFFFFF3E0);
  static const success      = Color(0xFF3DA35D);
  static const successSoft  = Color(0xFFE3F5E9);
  static const info         = Color(0xFF4A9DF8);
  static const infoSoft     = Color(0xFFE3F0FF);

  // ── Accents (catégories, badges) ──────────────────────────────
  static const accentPurple = Color(0xFF8B5CF6);
  static const accentPink   = Color(0xFFFF6B9D);
  static const accentOrange = Color(0xFFFF8A3D);
  static const accentYellow = Color(0xFFFFC93D);
  static const accentTeal   = Color(0xFF14B8A6);
  static const accentBlue   = Color(0xFF3B82F6);
  static const accentNavy   = Color(0xFF1B2A5B);
  static const accentCoral  = Color(0xFFFF7A5C);

  // ── Texte ─────────────────────────────────────────────────────
  static const textPrimary   = Color(0xFF0F172A);
  static const textSecondary = Color(0xFF64748B);
  static const textMuted     = Color(0xFF94A3B8);
  static const divider       = Color(0xFFEAECF0);

  // ── Cartes sombres (comme les course cards navy) ─────────────
  static const cardDark    = Color(0xFF10142E);
  static const cardDarkAlt = Color(0xFF1E2445);
}

// ═══════════════════════════════════════════════════════════════════
//  GRADIENTS RÉUTILISABLES
// ═══════════════════════════════════════════════════════════════════

class AppGradients {
  static const parentHero = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF7B6DE0), Color(0xFF4A3DB0)],
  );

  static const teacherHero = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF16A67A), Color(0xFF0A5B42)],
  );

  static const navy = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF243B8F), Color(0xFF0E1A3D)],
  );

  static const green = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF2BB673), Color(0xFF0D6E4F)],
  );

  static const orange = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFFFB347), Color(0xFFF5A623)],
  );

  static const yellow = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFFFD75E), Color(0xFFF5A623)],
  );

  static const pink = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFFF8FB8), Color(0xFFE14E8A)],
  );

  static const purpleSoft = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFEFEAFE), Color(0xFFE0D7FE)],
  );

  static const tealSoft = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFD9F5F2), Color(0xFFB7ECE6)],
  );

  static const orangeSoft = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFFFEEDC), Color(0xFFFFDDBA)],
  );

  static const blueSoft = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFE3F0FF), Color(0xFFC9E0FF)],
  );
  static const teacherCard = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF0F7D5A), Color(0xFF063D2E)],
  );

  static const teacherSoftGradient = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFFECF7F0), Color(0xFFD6EADF)],
  );

  static const teacherAccent = LinearGradient(
    begin: Alignment.topLeft, end: Alignment.bottomRight,
    colors: [Color(0xFF2CC786), Color(0xFF0D6E4F)],
  );

}



// ═══════════════════════════════════════════════════════════════════
//  OMBRES
// ═══════════════════════════════════════════════════════════════════

class AppShadows {
  static List<BoxShadow> soft = [
    BoxShadow(
      color: Colors.black.withValues(alpha: 0.04),
      blurRadius: 20, offset: const Offset(0, 6),
    ),
  ];

  static List<BoxShadow> medium = [
    BoxShadow(
      color: Colors.black.withValues(alpha: 0.08),
      blurRadius: 24, offset: const Offset(0, 10),
    ),
  ];

  static List<BoxShadow> colored(Color c, {double alpha = 0.35}) => [
      BoxShadow(
        color: c.withValues(alpha: alpha),
        blurRadius: 22, offset: const Offset(0, 10),
      ),
    ];
}

// ═══════════════════════════════════════════════════════════════════
//  RAYONS / ESPACEMENTS
// ═══════════════════════════════════════════════════════════════════

class AppRadius {
  static const xs = 8.0;
  static const sm = 12.0;
  static const md = 16.0;
  static const lg = 20.0;
  static const xl = 24.0;
  static const xxl = 32.0;
  static const pill = 999.0;
}

class AppSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 20.0;
  static const xxl = 24.0;
  static const pagePadding = EdgeInsets.symmetric(horizontal: 16);
}

// ═══════════════════════════════════════════════════════════════════
//  THEME PRINCIPAL
// ═══════════════════════════════════════════════════════════════════

class AppTheme {
  static TextTheme _textTheme(Color primary) {
    final base = GoogleFonts.plusJakartaSansTextTheme();
    return base.copyWith(
      displayLarge: base.displayLarge?.copyWith(fontWeight: FontWeight.w800, color: AppColors.textPrimary, letterSpacing: -1),
      displayMedium: base.displayMedium?.copyWith(fontWeight: FontWeight.w800, color: AppColors.textPrimary, letterSpacing: -0.8),
      headlineLarge: base.headlineLarge?.copyWith(fontWeight: FontWeight.w800, color: AppColors.textPrimary, letterSpacing: -0.6),
      headlineMedium: base.headlineMedium?.copyWith(fontWeight: FontWeight.w700, color: AppColors.textPrimary, letterSpacing: -0.4),
      headlineSmall: base.headlineSmall?.copyWith(fontWeight: FontWeight.w700, color: AppColors.textPrimary),
      titleLarge: base.titleLarge?.copyWith(fontWeight: FontWeight.w700, color: AppColors.textPrimary),
      titleMedium: base.titleMedium?.copyWith(fontWeight: FontWeight.w700, color: AppColors.textPrimary),
      titleSmall: base.titleSmall?.copyWith(fontWeight: FontWeight.w600, color: AppColors.textPrimary),
      bodyLarge: base.bodyLarge?.copyWith(color: AppColors.textPrimary, height: 1.4),
      bodyMedium: base.bodyMedium?.copyWith(color: AppColors.textSecondary, height: 1.45),
      bodySmall: base.bodySmall?.copyWith(color: AppColors.textSecondary),
      labelLarge: base.labelLarge?.copyWith(fontWeight: FontWeight.w700, letterSpacing: 0.2),
      labelMedium: base.labelMedium?.copyWith(fontWeight: FontWeight.w600),
      labelSmall: base.labelSmall?.copyWith(fontWeight: FontWeight.w700, letterSpacing: 0.6, color: AppColors.textMuted),
    );
  }

  static ThemeData buildTheme(Color primary, Color secondary) {
    final scheme = ColorScheme.fromSeed(
      seedColor: primary,
      primary: primary,
      secondary: secondary,
      surface: AppColors.surface,
      error: AppColors.danger,
    );

    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AppColors.background,
      colorScheme: scheme,
      textTheme: _textTheme(primary),
      fontFamily: GoogleFonts.plusJakartaSans().fontFamily,

      // ── AppBar ─────────────────────────────────────────────────
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        centerTitle: false,
        systemOverlayStyle: SystemUiOverlayStyle.dark,
        titleTextStyle: GoogleFonts.plusJakartaSans(
          fontSize: 22, fontWeight: FontWeight.w800,
          color: AppColors.textPrimary, letterSpacing: -0.4,
        ),
      ),

      // ── Card ───────────────────────────────────────────────────
      cardTheme: CardThemeData(
        elevation: 0,
        color: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.xl)),
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
      ),

      // ── Boutons ────────────────────────────────────────────────
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.pill)),
          textStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 15, letterSpacing: -0.2),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: primary,
          side: BorderSide(color: primary.withValues(alpha: 0.35), width: 1.4),
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.pill)),
          textStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 15),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: primary,
          textStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.pill)),
        ),
      ),

      // ── Inputs ─────────────────────────────────────────────────
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
        hintStyle: GoogleFonts.plusJakartaSans(color: AppColors.textMuted, fontSize: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: const BorderSide(color: AppColors.divider),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: const BorderSide(color: AppColors.divider),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: BorderSide(color: primary, width: 1.8),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
      ),

      // ── BottomNav ──────────────────────────────────────────────
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: Colors.transparent,
        elevation: 0,
        selectedItemColor: primary,
        unselectedItemColor: AppColors.textMuted,
        type: BottomNavigationBarType.fixed,
        showUnselectedLabels: false,
        selectedLabelStyle: GoogleFonts.plusJakartaSans(fontSize: 11, fontWeight: FontWeight.w700),
      ),

      // ── Chip ───────────────────────────────────────────────────
      chipTheme: ChipThemeData(
        backgroundColor: AppColors.surfaceAlt,
        side: BorderSide.none,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.pill)),
        labelStyle: GoogleFonts.plusJakartaSans(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
      ),

      // ── Divers ─────────────────────────────────────────────────
      dividerColor: AppColors.divider,
      dividerTheme: const DividerThemeData(color: AppColors.divider, thickness: 1, space: 1),
      splashFactory: InkSparkle.splashFactory,
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: primary, linearTrackColor: AppColors.divider, circularTrackColor: AppColors.divider,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AppColors.textPrimary,
        contentTextStyle: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.md)),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.xxl)),
        elevation: 0,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
      ),
      popupMenuTheme: PopupMenuThemeData(
        color: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.lg)),
        elevation: 8,
      ),
      pageTransitionsTheme: const PageTransitionsTheme(builders: {
        TargetPlatform.android: CupertinoPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      }),
    );
  }

  static ThemeData get parentTheme => buildTheme(AppColors.parentPrimary, AppColors.parentSecondary);
  static ThemeData get teacherThemeDeep {
    final base = buildTheme(AppColors.teacherPrimary, AppColors.teacherSecondary);
    return base.copyWith(
      scaffoldBackgroundColor: AppColors.teacherBg,
      appBarTheme: base.appBarTheme.copyWith(
        backgroundColor: Colors.transparent,
        foregroundColor: AppColors.teacherInk,
        titleTextStyle: GoogleFonts.plusJakartaSans(
          fontSize: 22, fontWeight: FontWeight.w800,
          color: AppColors.teacherInk, letterSpacing: -0.4,
        ),
      ),
      cardTheme: base.cardTheme.copyWith(
        color: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xl),
          side: const BorderSide(color: Color(0xFFDCE9E0), width: 1),
        ),
      ),
      inputDecorationTheme: base.inputDecorationTheme.copyWith(
        fillColor: Colors.white,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: const BorderSide(color: Color(0xFFDCE9E0)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          borderSide: const BorderSide(color: AppColors.teacherPrimary, width: 1.8),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.teacherPrimary,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.pill),
          ),
          textStyle: GoogleFonts.plusJakartaSans(
            fontWeight: FontWeight.w700, fontSize: 15, letterSpacing: -0.2,
          ),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
      ),
      dividerColor: const Color(0xFFDCE9E0),
    );
  }
  static ThemeData get teacherTheme => buildTheme(AppColors.teacherPrimary, AppColors.teacherSecondary);
}