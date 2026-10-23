// lib/features/teacher/presentation/screens/class_emploi_du_temps_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Emploi du temps d'une classe (mode fixe OU variable)
// ═══════════════════════════════════════════════════════════════════

class ClassEmploiDuTempsScreen extends ConsumerStatefulWidget {
  final String classeId;
  final String classeLibelle;

  const ClassEmploiDuTempsScreen({
    super.key,
    required this.classeId,
    this.classeLibelle = '',
  });

  @override
  ConsumerState<ClassEmploiDuTempsScreen> createState() =>
      _ClassEmploiDuTempsScreenState();
}

class _ClassEmploiDuTempsScreenState
    extends ConsumerState<ClassEmploiDuTempsScreen> {
  static const _jours = [
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
  ];

  @override
  Widget build(BuildContext context) {
    final edtAsync =
        ref.watch(emploiDuTempsClasseProvider(widget.classeId));

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async =>
            ref.invalidate(emploiDuTempsClasseProvider(widget.classeId)),
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: 90,
              backgroundColor: AppColors.teacherBg,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              leading: Padding(
                padding: const EdgeInsets.all(8),
                child: Material(
                  color: Colors.white,
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => context.pop(),
                    child: const Padding(
                      padding: EdgeInsets.all(8),
                      child: Icon(Icons.arrow_back_rounded, size: 18),
                    ),
                  ),
                ),
              ),
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(56, 0, 16, 14),
                title: Text(
                  widget.classeLibelle.isEmpty
                      ? 'Emploi du temps'
                      : widget.classeLibelle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: AppColors.teacherInk,
                  ),
                ),
              ),
            ),

            edtAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 100),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(
                    emploiDuTempsClasseProvider(widget.classeId),
                  ),
                ),
              ),
              data: (edt) {
                final mode = (edt['mode'] ?? 'variable').toString();
                final grille = (edt['grille'] as Map?) ?? {};

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── HERO ─────────────────────────────
                      TeacherHero(
                        kicker: mode == 'fixe'
                            ? 'MODE FIXE · SEMAINE TYPE'
                            : 'MODE VARIABLE · SEMAINE TYPE',
                        title: widget.classeLibelle.isEmpty
                            ? 'Emploi du temps'
                            : widget.classeLibelle,
                        subtitle: mode == 'fixe'
                            ? 'Journée complète ou coupure méridienne'
                            : 'Créneaux horaires variables',
                        icon: Icons.calendar_month_rounded,
                        footer: [
                          TeacherKpiRow(
                            items: [
                              (
                                label: 'Mode',
                                value: mode == 'fixe' ? 'Fixe' : 'Variable',
                                icon: mode == 'fixe'
                                    ? Icons.lock_clock_rounded
                                    : Icons.schedule_rounded,
                              ),
                              (
                                label: 'Jours',
                                value: '${_countJours(grille)}',
                                icon: Icons.event_available_rounded,
                              ),
                              (
                                label: 'Créneaux',
                                value: '${_countTotal(grille)}',
                                icon: Icons.view_agenda_rounded,
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),

                      // ── Grille ────────────────────────────
                      if (!_hasAny(grille))
                        const Padding(
                          padding: EdgeInsets.only(top: 40),
                          child: TeacherEmpty(
                            icon: Icons.calendar_today_rounded,
                            message: 'Aucun créneau planifié',
                            subtitle:
                                'L\'emploi du temps apparaîtra ici dès qu\'il sera configuré par l\'administration.',
                          ),
                        )
                      else
                        for (int j = 0; j < 7; j++)
                          if (_creneauxPour(grille, j).isNotEmpty) ...[
                            _JourSection(
                              jourLabel: _jours[j],
                              creneaux: _creneauxPour(grille, j),
                              delay: j * 60,
                              modeFixe: mode == 'fixe',
                            ),
                            const SizedBox(height: 14),
                          ],
                    ]),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  // ── Helpers grille ────────────────────────────────────────
  List<Map<String, dynamic>> _creneauxPour(Map grille, int jour) {
    final list = grille['$jour'] ?? grille[jour] ?? [];
    if (list is! List) return const [];
    return list.map((e) => (e as Map).cast<String, dynamic>()).toList();
  }

  bool _hasAny(Map grille) {
    for (int j = 0; j < 7; j++) {
      if (_creneauxPour(grille, j).isNotEmpty) return true;
    }
    return false;
  }

  int _countJours(Map grille) {
    int n = 0;
    for (int j = 0; j < 7; j++) {
      if (_creneauxPour(grille, j).isNotEmpty) n++;
    }
    return n;
  }

  int _countTotal(Map grille) {
    int n = 0;
    for (int j = 0; j < 7; j++) {
      n += _creneauxPour(grille, j).length;
    }
    return n;
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SECTION JOUR
// ═══════════════════════════════════════════════════════════════════
class _JourSection extends StatelessWidget {
  final String jourLabel;
  final List<Map<String, dynamic>> creneaux;
  final int delay;
  final bool modeFixe;

  const _JourSection({
    required this.jourLabel,
    required this.creneaux,
    required this.delay,
    required this.modeFixe,
  });

  @override
  Widget build(BuildContext context) {
    return TeacherFadeSlide(
      delay: delay,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(2, 4, 2, 8),
            child: Row(
              children: [
                Container(
                  width: 4,
                  height: 20,
                  decoration: BoxDecoration(
                    gradient: AppGradients.teacherAccent,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
                const SizedBox(width: 10),
                Text(
                  jourLabel,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: AppColors.teacherInk,
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: AppColors.teacherSoft,
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                  ),
                  child: Text(
                    '${creneaux.length}',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: AppColors.teacherPrimary,
                    ),
                  ),
                ),
              ],
            ),
          ),
          for (int i = 0; i < creneaux.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _CreneauTile(
                creneau: creneaux[i],
                modeFixe: modeFixe,
              ),
            ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TUILE CRÉNEAU
// ═══════════════════════════════════════════════════════════════════
class _CreneauTile extends StatelessWidget {
  final Map<String, dynamic> creneau;
  final bool modeFixe;

  const _CreneauTile({required this.creneau, required this.modeFixe});

  @override
  Widget build(BuildContext context) {
    final debut = (creneau['heure_debut'] ?? '—').toString();
    final fin = (creneau['heure_fin'] ?? '—').toString();
    final matiere = (creneau['matiere'] ?? '').toString();
    final type = (creneau['type'] ?? '').toString();
    final salle = (creneau['salle'] ?? '').toString();

    // Mode fixe : on n'a pas de "matière" — on affiche le type de bloc
    final titre = matiere.isNotEmpty
        ? matiere
        : _labelType(type);

    final icon = matiere.isNotEmpty
        ? Icons.menu_book_rounded
        : _iconType(type);

    final accent = matiere.isNotEmpty
        ? AppColors.teacherPrimary
        : (type == 'apres_midi'
            ? AppColors.accentOrange
            : AppColors.teacherHighlight);

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Row(
        children: [
          // Plage horaire
          Container(
            width: 62,
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: BoxDecoration(
              gradient: AppGradients.teacherSoftGradient,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              children: [
                Text(
                  debut,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    color: AppColors.teacherPrimary,
                    letterSpacing: -0.2,
                  ),
                ),
                const SizedBox(height: 1),
                Text(
                  fin,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color:
                        AppColors.teacherPrimary.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),

          // Icône
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(11),
            ),
            alignment: Alignment.center,
            child: Icon(icon, color: accent, size: 18),
          ),
          const SizedBox(width: 12),

          // Contenu
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titre,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: AppColors.teacherInk,
                  ),
                ),
                if (salle.isNotEmpty || type == 'apres_midi') ...[
                  const SizedBox(height: 3),
                  Row(
                    children: [
                      if (salle.isNotEmpty) ...[
                        const Icon(
                          Icons.place_rounded,
                          size: 11,
                          color: AppColors.textMuted,
                        ),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            salle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  static String _labelType(String type) {
    switch (type) {
      case 'journee_complete':
        return 'Journée complète';
      case 'matin':
        return 'Matinée';
      case 'apres_midi':
        return 'Après-midi';
      default:
        return 'Créneau';
    }
  }

  static IconData _iconType(String type) {
    switch (type) {
      case 'journee_complete':
        return Icons.wb_sunny_rounded;
      case 'matin':
        return Icons.light_mode_rounded;
      case 'apres_midi':
        return Icons.dark_mode_rounded;
      default:
        return Icons.schedule_rounded;
    }
  }
}