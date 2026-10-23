// lib/main.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/providers/auth_provider.dart';

import 'package:firebase_core/firebase_core.dart';
import 'core/notifications/push_service.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'features/parent/presentation/providers/parent_providers.dart' as pp;
import 'features/teacher/presentation/providers/teacher_providers.dart' as tp;
// ═══════════════════════════════════════════════════════════════════
//  ENTRY POINT
// ═══════════════════════════════════════════════════════════════════

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (!kIsWeb) {
    await Firebase.initializeApp();
  }

  // Formatage FR pour les dates (intl)
  await initializeDateFormatting('fr_FR', null);

  // Status bar transparente par défaut — re-ajustée au runtime
  // selon le thème (parent/teacher) dans GomorApp.
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.dark,
    statusBarBrightness: Brightness.light,
    systemNavigationBarColor: AppColors.background,
    systemNavigationBarIconBrightness: Brightness.dark,
  ));

  // Orientation : portrait uniquement pour l'app mobile
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  runApp(const ProviderScope(child: GomorApp()));
}

// ═══════════════════════════════════════════════════════════════════
//  ROOT APP
// ═══════════════════════════════════════════════════════════════════
class GomorApp extends ConsumerStatefulWidget {
  const GomorApp({super.key});

  @override
  ConsumerState<GomorApp> createState() => _GomorAppState();
}

class _GomorAppState extends ConsumerState<GomorApp> {
  bool _pushInitDone = false;

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    final auth = ref.watch(authProvider);

    final currentPath = router.routerDelegate.currentConfiguration.uri.path;
    final isTeacherPortal = currentPath.startsWith('/teacher');
    final theme = isTeacherPortal ? AppTheme.teacherTheme : AppTheme.parentTheme;

    const overlay = SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
      statusBarBrightness: Brightness.light,
      systemNavigationBarColor: AppColors.background,
      systemNavigationBarIconBrightness: Brightness.dark,
    );

    final bothResolved =
        auth.parentPhase != ParentPhase.unknown &&
        auth.teacherPhase != TeacherPhase.unknown;

    // ═══════════════════════════════════════════════════════════
    //  INIT PUSH — une seule fois, après que l'auth soit résolue
    // ═══════════════════════════════════════════════════════════
    if (!kIsWeb && bothResolved && !_pushInitDone) {
      _pushInitDone = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        PushService.instance.init(
          parentClient: ref.read(parentDioProvider),
          teacherClient: ref.read(teacherDioProvider),
          onForeground: (data) {
            switch (data['type']) {
              case 'message_parent':
                // Rafraîchit la liste des conversations côté enseignant
                ref.invalidate(tp.conversationsEnseignantProvider);
                ref.invalidate(tp.conversationMessagesProvider);
                break;
              case 'message_enseignant':
                ref.invalidate(pp.enseignantsContactablesProvider);
                ref.invalidate(pp.messagesEnseignantProvider);
                ref.invalidate(pp.notifsFiltresProvider);
                break;
            }
          },
          onTap: (data) {
            final type = data['type'] as String?;
            final a = ref.read(authProvider);

            if (type == 'message_parent') {
              if (a.teacherPhase == TeacherPhase.ready) {
                ref.invalidate(tp.conversationsEnseignantProvider);
                router.go('/teacher/messages');
              }
              return;
            }
            if (type == 'message_enseignant') {
              if (a.parentPhase == ParentPhase.ready) {
                router.go('/parent/messages');
              }
              return;
            }

            final eleveId = data['eleve_id'] as String?;
            final pushEntreprise = data['entreprise_id'] as String?;
            final activeEntreprise = a.entrepriseActiveId;
            if (pushEntreprise != null &&
                activeEntreprise != null &&
                pushEntreprise != activeEntreprise) {
              return;
            }
            if (eleveId == null) return;
            switch (type) {
              case 'absence':
              case 'retard':
              case 'note':
                router.push('/parent/child/$eleveId/notes');
                break;
              case 'impaye':
                router.push('/parent/child/$eleveId/finances');
                break;
              case 'convocation':
                router.go('/parent/convocations');
                break;
              case 'bulletin':
                router.push('/parent/child/$eleveId/bulletin');
                break;
            }
          },
        );
      });
    }
    if (!bothResolved) {
      return AnnotatedRegion<SystemUiOverlayStyle>(
        value: overlay,
        child: MaterialApp(
          title: 'Gomor',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.parentTheme,
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          supportedLocales: const [Locale('fr', 'FR')],
          locale: const Locale('fr', 'FR'),
          home: const GomorSplashScreen(),
        ),
      );
    }

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: overlay,
      child: AnimatedTheme(
        data: theme,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
        child: MaterialApp.router(
          title: 'Gomor',
          debugShowCheckedModeBanner: false,
          routerConfig: router,
          theme: theme,
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          supportedLocales: const [Locale('fr', 'FR')],
          locale: const Locale('fr', 'FR'),
          builder: (context, child) {
            return ColoredBox(
              color: AppColors.background,
              child: child ?? const SizedBox.shrink(),
            );
          },
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SPLASH SCREEN — moderne, animé, logo réel
// ═══════════════════════════════════════════════════════════════════

class GomorSplashScreen extends StatefulWidget {
  const GomorSplashScreen({super.key});

  @override
  State<GomorSplashScreen> createState() => _GomorSplashScreenState();
}

class _GomorSplashScreenState extends State<GomorSplashScreen>
    with TickerProviderStateMixin {
  late final AnimationController _entryCtrl;
  late final AnimationController _pulseCtrl;
  late final AnimationController _ringCtrl;

  late final Animation<double> _logoScale;
  late final Animation<double> _fadeIn;
  late final Animation<Offset> _slideUp;
  late final Animation<double> _pulse;
  late final Animation<double> _ring;

  @override
  void initState() {
    super.initState();

    _entryCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    _pulseCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);
    _ringCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();

    _logoScale = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(
        parent: _entryCtrl,
        curve: const Interval(0.0, 0.7, curve: Curves.easeOutBack),
      ),
    );
    _fadeIn = CurvedAnimation(
      parent: _entryCtrl,
      curve: const Interval(0.0, 0.5, curve: Curves.easeOut),
    );
    _slideUp = Tween<Offset>(
      begin: const Offset(0, 0.25),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _entryCtrl,
      curve: const Interval(0.2, 1.0, curve: Curves.easeOutCubic),
    ));
    _pulse = Tween<double>(begin: 0.92, end: 1.06).animate(
      CurvedAnimation(parent: _pulseCtrl, curve: Curves.easeInOut),
    );
    _ring = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _ringCtrl, curve: Curves.easeOut),
    );

    _entryCtrl.forward();
  }

  @override
  void dispose() {
    _entryCtrl.dispose();
    _pulseCtrl.dispose();
    _ringCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFFDFBFF), AppColors.background],
          ),
        ),
        child: Stack(
          children: [
            // ── Décor : deux halos de couleur d'arrière-plan ──
            Positioned(
              top: -120, right: -100,
              child: Container(
                width: 320, height: 320,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(colors: [
                    AppColors.parentPrimary.withValues(alpha: 0.18),
                    AppColors.parentPrimary.withValues(alpha: 0.0),
                  ]),
                ),
              ),
            ),
            Positioned(
              bottom: -140, left: -120,
              child: Container(
                width: 340, height: 340,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(colors: [
                    AppColors.teacherPrimary.withValues(alpha: 0.14),
                    AppColors.teacherPrimary.withValues(alpha: 0.0),
                  ]),
                ),
              ),
            ),

            // ── Contenu central ──
            Center(
              child: FadeTransition(
                opacity: _fadeIn,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // ── Logo avec anneau pulsant ────────────
                    SizedBox(
                      width: 180,
                      height: 180,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          // Anneau qui s'étend en boucle
                          AnimatedBuilder(
                            animation: _ring,
                            builder: (_, __) {
                              return Opacity(
                                opacity: (1.0 - _ring.value).clamp(0.0, 1.0),
                                child: Container(
                                  width: 120 + 60 * _ring.value,
                                  height: 120 + 60 * _ring.value,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: AppColors.parentPrimary
                                          .withValues(alpha: 0.35),
                                      width: 2,
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),

                          // Logo — pulse doucement
                          ScaleTransition(
                            scale: _logoScale,
                            child: AnimatedBuilder(
                              animation: _pulse,
                              builder: (_, child) => Transform.scale(
                                scale: _pulse.value,
                                child: child,
                              ),
                              child: Container(
                                width: 116,
                                height: 116,
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(32),
                                  boxShadow:
                                      AppShadows.colored(AppColors.parentPrimary),
                                ),
                                alignment: Alignment.center,
                                child: Image.asset(
                                  'lib/assets/images/logo/logo.png',
                                  width: 88,
                                  height: 88,
                                  fit: BoxFit.contain,
                                  errorBuilder: (_, __, ___) => const Icon(
                                    Icons.school_rounded,
                                    color: AppColors.parentPrimary,
                                    size: 46,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 26),

                    // ── Nom + baseline ──────────────────────
                    SlideTransition(
                      position: _slideUp,
                      child: Column(
                        children: [
                          const Text(
                            'Gomor',
                            style: TextStyle(
                              fontSize: 34,
                              fontWeight: FontWeight.w800,
                              color: AppColors.textPrimary,
                              letterSpacing: -1.0,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'École · Famille · Ensemble',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textMuted,
                              letterSpacing: 0.6,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 48),

                    // ── Barre de progression fine ───────────
                    SlideTransition(
                      position: _slideUp,
                      child: SizedBox(
                        width: 120,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(99),
                          child: LinearProgressIndicator(
                            minHeight: 3,
                            backgroundColor:
                                AppColors.parentPrimary.withValues(alpha: 0.12),
                            valueColor: AlwaysStoppedAnimation<Color>(
                              AppColors.parentPrimary,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}











