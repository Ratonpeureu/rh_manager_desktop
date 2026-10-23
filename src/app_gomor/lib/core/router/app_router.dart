// lib/core/router/app_router.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/providers/auth_provider.dart';
import '../../features/auth/presentation/screens/portal_selector_screen.dart';
import '../../features/auth/presentation/screens/parent_login_screen.dart';
import '../../features/auth/presentation/screens/teacher_login_screen.dart';

// ── Parent ──
import '../../features/parent/presentation/screens/parent_shell.dart';
import '../../features/parent/presentation/screens/children_list_screen.dart';
import '../../features/parent/presentation/screens/link_child_screen.dart';
import '../../features/parent/presentation/screens/child_detail_screen.dart';
import '../../features/parent/presentation/screens/notes_screen.dart';
import '../../features/parent/presentation/screens/bulletin_screen.dart';
import '../../features/parent/presentation/screens/devoirs_screen.dart' as pdevoirs;
import '../../features/parent/presentation/screens/convocations_screen.dart';
import '../../features/parent/presentation/screens/evenements_screen.dart';
import '../../features/parent/presentation/screens/signatures_screen.dart';
import '../../features/parent/presentation/screens/finances_screen.dart';
import '../../features/parent/presentation/screens/messages_screen.dart' as pmsg;
import '../../features/parent/presentation/screens/notifications_screen.dart';
import '../../features/parent/presentation/screens/settings_screen.dart' as psettings;
import '../../features/auth/presentation/screens/parent_otp_screen.dart';
import '../../features/auth/presentation/screens/parent_etablissements_screen.dart';
import '../../features/parent/presentation/screens/parent_connect_ecole_screen.dart';
import '../../features/parent/presentation/screens/programme_screen.dart';

// ── Teacher ──
import '../../features/teacher/presentation/screens/teacher_shell.dart';
import '../../features/teacher/presentation/screens/class_students_screen.dart';
import '../../features/teacher/presentation/screens/evaluations_screen.dart';
import '../../features/teacher/presentation/screens/grade_entry_screen.dart';
import '../../features/teacher/presentation/screens/attendance_screen.dart';
import '../../features/teacher/presentation/screens/annonces_screen.dart';
import '../../features/teacher/presentation/screens/messages_screen.dart' as tmsg;
import '../../features/teacher/presentation/screens/reunions_screen.dart';
import '../../features/teacher/presentation/screens/convocations_screen.dart' as tconv;
import '../../features/teacher/presentation/screens/discipline_screen.dart';
import '../../features/teacher/presentation/screens/settings_screen.dart' as tsettings;
import '../../features/teacher/presentation/screens/my_classes_screen.dart';
import '../../features/parent/presentation/screens/documents_enfant_screen.dart';
import '../../features/parent/presentation/screens/photos_classe_screen.dart';
import '../../features/teacher/presentation/screens/emploi_du_temps_screen.dart';
import '../../features/teacher/presentation/screens/charge_horaire_screen.dart';
import '../../features/teacher/presentation/screens/identite_enseignant_screen.dart';
import '../../features/teacher/presentation/screens/stats_classe_screen.dart';
import '../../features/auth/presentation/screens/teacher_otp_screen.dart';
import '../../features/auth/presentation/screens/teacher_etablissements_screen.dart';
import '../../features/teacher/presentation/screens/class_emploi_du_temps_screen.dart';

// ═══════════════════════════════════════════════════════════════════
//  ROUTER PROVIDER
// ═══════════════════════════════════════════════════════════════════

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref.listen(authProvider, (_, __) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/',
    refreshListenable: refresh,
    redirect: (context, state) {
      final auth = ref.read(authProvider);
      final loc = state.matchedLocation;

      // ═══════════════════════════════════════════════════════════════
      //  ROOT — choisir où aller selon l'état d'auth
      // ═══════════════════════════════════════════════════════════════
      if (loc == '/') {
        if (auth.parentPhase == ParentPhase.ready ||
            auth.parentPhase == ParentPhase.awaitingEstablishment) {
          return '/parent';
        }
        if (auth.teacherPhase == TeacherPhase.ready) {
          return '/teacher';
        }
        return null;
      }

      // ═══════════════════════════════════════════════════════════════
      //  PORTAIL PARENT
      // ═══════════════════════════════════════════════════════════════
      if (loc.startsWith('/parent')) {
        final onParentPublic =
            loc == '/parent/login' || loc == '/parent/otp';

        switch (auth.parentPhase) {
          case ParentPhase.unknown:
            return null;
          case ParentPhase.unauthenticated:
            return onParentPublic ? null : '/parent/login';

          case ParentPhase.awaitingEstablishment:
            return null;

          case ParentPhase.ready:
            if (onParentPublic) return '/parent';
            return null;
        }
      }

      // ═══════════════════════════════════════════════════════════════
      //  PORTAIL ENSEIGNANT
      // ═══════════════════════════════════════════════════════════════
      if (loc.startsWith('/teacher')) {
        final onTeacherPublic = loc == '/teacher/login' ||
            loc == '/teacher/otp';

        switch (auth.teacherPhase) {
          case TeacherPhase.unknown:
            return null;

          case TeacherPhase.unauthenticated:
            return onTeacherPublic ? null : '/teacher/login';

          case TeacherPhase.awaitingEstablishment:
            if (onTeacherPublic) return null;
            if (loc == '/teacher/etablissements') return null;
            return '/teacher/etablissements';

          case TeacherPhase.ready:
            if (onTeacherPublic || loc == '/teacher/etablissements') {
              return '/teacher';
            }
            return null;
        }
      }

      return null;
    },

    routes: [
      // ═══════════════════════════════════════════════════════════
      //  PUBLIC
      // ═══════════════════════════════════════════════════════════
      GoRoute(path: '/', builder: (_, __) => const PortalSelectorScreen()),

      // ── Parent public ────────────────────────────────────────
      GoRoute(
        path: '/parent/login',
        builder: (_, __) => const ParentLoginScreen(),
      ),
      GoRoute(
        path: '/parent/otp',
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>? ?? {};
          return ParentOtpScreen(
            email: extra['email'] as String? ?? '',
            mode: extra['mode'] as String? ?? 'connexion',
          );
        },
      ),
      GoRoute(
        path: '/parent/connect-ecole',
        builder: (_, __) => const ParentConnectEcoleScreen(),
      ),
      GoRoute(
        path: '/parent/etablissements',
        builder: (_, __) => const ParentEtablissementsScreen(),
      ),

      // ── Teacher public (HORS ShellRoute) ─────────────────────
      GoRoute(
        path: '/teacher/login',
        builder: (_, __) => const TeacherLoginScreen(),
      ),
      GoRoute(
        path: '/teacher/otp',
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>? ?? {};
          return TeacherOtpScreen(
            email: extra['email'] as String? ?? '',
            mode: extra['mode'] as String? ?? 'connexion',
          );
        },
      ),
      GoRoute(
        path: '/teacher/etablissements',
        builder: (_, __) => const TeacherEtablissementsScreen(),
      ),

      // ═══════════════════════════════════════════════════════════
      //  PARENT — Shell (bottom nav permanent)
      // ═══════════════════════════════════════════════════════════
      ShellRoute(
        builder: (context, state, child) => ParentShell(child: child),
        routes: [
          GoRoute(
            path: '/parent',
            builder: (_, __) => const ChildrenListScreen(),
          ),
          GoRoute(
            path: '/parent/messages',
            builder: (_, __) => const pmsg.MessagesScreen(),
          ),
          GoRoute(
            path: '/parent/notifications',
            builder: (_, __) => const NotificationsScreen(),
          ),
          GoRoute(
            path: '/parent/settings',
            builder: (_, __) => const psettings.SettingsScreen(),
          ),

          // ── Sous-pages enfant ─────────────────────────────────
          GoRoute(
            path: '/parent/link-child',
            builder: (_, __) => const LinkChildScreen(),
          ),
          GoRoute(
            path: '/parent/child/:id',
            builder: (context, state) => ChildDetailScreen(
              eleveId: state.pathParameters['id']!,
              nom: state.extra as String? ?? '',
            ),
          ),
          GoRoute(
            path: '/parent/child/:id/notes',
            builder: (context, state) => NotesScreen(
              eleveId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: '/parent/child/:id/bulletin',
            builder: (context, state) => BulletinScreen(
              eleveId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: '/parent/child/:id/devoirs',
            builder: (context, state) => pdevoirs.DevoirsScreen(
              eleveId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: '/parent/child/:id/finances',
            builder: (context, state) => FinancesScreen(
              eleveId: state.pathParameters['id']!,
            ),
          ),

          // ── Autres pages parent ───────────────────────────────
          GoRoute(
            path: '/parent/convocations',
            builder: (_, __) => const ConvocationsScreen(),
          ),
          GoRoute(
            path: '/parent/evenements',
            builder: (_, __) => const EvenementsScreen(),
          ),
          GoRoute(
            path: '/parent/signatures',
            builder: (_, __) => const SignaturesScreen(),
          ),

          GoRoute(
            path: '/parent/child/:id/documents',
            builder: (context, state) => DocumentsEnfantScreen(
              eleveId: state.pathParameters['id']!,
              eleveNom: state.extra as String? ?? '',
            ),
          ),
          GoRoute(
            path: '/parent/child/:id/photos',
            builder: (context, state) => PhotosClasseScreen(
              eleveId: state.pathParameters['id']!,
              eleveNom: state.extra as String? ?? '',
            ),
          ),

          GoRoute(
            path: '/parent/child/:id/programme',
            builder: (context, state) => ProgrammeScreen(
              eleveId: state.pathParameters['id']!,
              eleveNom: state.extra as String? ?? '',
            ),
          ),
        ],
      ),

      // ═══════════════════════════════════════════════════════════
      //  TEACHER — Shell
      // ═══════════════════════════════════════════════════════════
      ShellRoute(
        builder: (context, state, child) => TeacherShell(child: child),
        routes: [
          GoRoute(
            path: '/teacher',
            builder: (_, __) => const MyClassesScreenRouteWrapper(),
          ),
          GoRoute(
            path: '/teacher/messages',
            builder: (_, __) => const tmsg.MessagesScreen(),
          ),
          GoRoute(
            path: '/teacher/settings',
            builder: (_, __) => const tsettings.SettingsScreen(),
          ),
          GoRoute(
            path: '/teacher/class/:matiereClasseId',
            builder: (context, state) {
              final extra = state.extra as Map<String, dynamic>?;
              final classeMap = extra?['classe'] as Map?;
              final matiereMap = extra?['matiere'] as Map?;
              return ClassStudentsScreen(
                matiereClasseId: state.pathParameters['matiereClasseId']!,
                libelle: matiereMap?['libelle']?.toString() ?? '',
                classeId: classeMap?['id']?.toString() ?? '',
              );
            },
          ),
          GoRoute(
            path: '/teacher/class/:matiereClasseId/evaluations',
            builder: (context, state) {
              final extra = state.extra as Map<String, dynamic>?;
              return EvaluationsScreen(
                matiereClasseId: state.pathParameters['matiereClasseId']!,
                matiereLabel: extra?['matiereLabel']?.toString() ?? '',
              );
            },
          ),
          GoRoute(
            path: '/teacher/evaluation/:evaluationId/notes',
            builder: (context, state) => GradeEntryScreen(
              evaluationId: state.pathParameters['evaluationId']!,
              matiereClasseId:
                  (state.extra as Map?)?['matiereClasseId'] ?? '',
            ),
          ),
          GoRoute(
            path: '/teacher/class/:matiereClasseId/appel',
            builder: (context, state) => AttendanceScreen(
              matiereClasseId: state.pathParameters['matiereClasseId']!,
            ),
          ),
          GoRoute(
            path: '/teacher/class/:classeId/annonces',
            builder: (context, state) => AnnoncesScreen(
              classeId: state.pathParameters['classeId']!,
            ),
          ),
          GoRoute(
            path: '/teacher/reunions',
            builder: (_, __) => const ReunionsScreen(),
          ),
          GoRoute(
            path: '/teacher/convocations',
            builder: (_, __) => const tconv.ConvocationsScreen(),
          ),
          GoRoute(
            path: '/teacher/discipline',
            builder: (_, __) => const DisciplineScreen(),
          ),
          GoRoute(
            path: '/teacher/emploi-du-temps',
            builder: (_, __) => const EmploiDuTempsScreen(),
          ),
          GoRoute(
            path: '/teacher/charge-horaire',
            builder: (_, __) => const ChargeHoraireScreen(),
          ),
          GoRoute(
            path: '/teacher/identite',
            builder: (_, __) => const IdentiteEnseignantScreen(),
          ),
          GoRoute(
            path: '/teacher/stats/:matiereClasseId',
            builder: (context, state) => StatsClasseScreen(
              matiereClasseId: state.pathParameters['matiereClasseId']!,
              matiereLibelle: state.extra as String? ?? '',
            ),
          ),
          GoRoute(
            path: '/teacher/class/:classeId/emploi-du-temps',
            builder: (context, state) => ClassEmploiDuTempsScreen(
              classeId: state.pathParameters['classeId']!,
              classeLibelle: state.extra as String? ?? '',
            ),
          ),
        ],
      ),
    ],
  );
});

class MyClassesScreenRouteWrapper extends StatelessWidget {
  const MyClassesScreenRouteWrapper({super.key});

  @override
  Widget build(BuildContext context) => const MyClassesScreen();
}