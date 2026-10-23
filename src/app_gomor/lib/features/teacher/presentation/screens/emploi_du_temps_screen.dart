// lib/features/teacher/presentation/screens/emploi_du_temps_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';
class EmploiDuTempsScreen extends ConsumerStatefulWidget {
  const EmploiDuTempsScreen({super.key});

  @override
  ConsumerState<EmploiDuTempsScreen> createState() =>
      _EmploiDuTempsScreenState();
}

class _EmploiDuTempsScreenState
    extends ConsumerState<EmploiDuTempsScreen> {
  static const _jours = [
    'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi',
  ];

  @override
  Widget build(BuildContext context) {
    final edtAsync = ref.watch(monEdtProvider);

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async => ref.invalidate(monEdtProvider),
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
                    onTap: () => Navigator.of(context).maybePop(),
                    child: const Padding(
                      padding: EdgeInsets.all(8),
                      child: Icon(Icons.arrow_back_rounded, size: 18),
                    ),
                  ),
                ),
              ),
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(56, 0, 16, 14),
                title: const Text(
                  'Emploi du temps',
                  style: TextStyle(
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
                  onRetry: () => ref.invalidate(monEdtProvider),
                ),
              ),
              data: (edt) {
                final grille = (edt['grille'] as Map?) ?? {};
                final totalHeures =
                    (edt['total_heures_semaine'] as num?)?.toDouble() ?? 0.0;

                return SliverPadding(
                  padding: EdgeInsets.fromLTRB(16, 8, 16, kNavBottomInset(context) + 24),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      TeacherHero(
                        kicker: 'SEMAINE TYPE',
                        title: 'Mon planning',
                        subtitle: totalHeures > 0
                            ? '${totalHeures.toStringAsFixed(1)}h / semaine'
                            : 'Aucun créneau',
                        icon: Icons.calendar_month_rounded,
                        footer: [
                          TeacherKpiRow(
                            items: [
                              (
                                label: 'Total',
                                value: '${totalHeures.toStringAsFixed(1)}h',
                                icon: Icons.schedule_rounded,
                              ),
                              (
                                label: 'Jours',
                                value: '${_countJoursActifs(grille)}',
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
                      const SizedBox(height: 12),

                      if (!_hasAny(grille))
                        const Padding(
                          padding: EdgeInsets.only(top: 40),
                          child: TeacherEmpty(
                            icon: Icons.calendar_today_rounded,
                            message: 'Aucun créneau planifié',
                            subtitle:
                                'Votre emploi du temps apparaîtra ici dès que l\'administration l\'aura configuré.',
                          ),
                        )
                      else
                        for (int j = 0; j < 7; j++)
                          if (_creneauxPour(grille, j).isNotEmpty) ...[
                            _JourSection(
                              jourLabel: _jours[j],
                              creneaux: _creneauxPour(grille, j),
                              delay: j * 60,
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

  List<Map<String, dynamic>> _creneauxPour(Map grille, int jour) {
    final list = grille['$jour'] ?? grille[jour] ?? [];
    if (list is! List) return const [];
    return list
        .map((e) => (e as Map).cast<String, dynamic>())
        .toList();
  }

  bool _hasAny(Map grille) {
    for (int j = 0; j < 7; j++) {
      if (_creneauxPour(grille, j).isNotEmpty) return true;
    }
    return false;
  }

  int _countJoursActifs(Map grille) {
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

class _JourSection extends StatelessWidget {
  final String jourLabel;
  final List<Map<String, dynamic>> creneaux;
  final int delay;
  const _JourSection({
    required this.jourLabel,
    required this.creneaux,
    required this.delay,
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
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 2),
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
              child: _CreneauTile(creneau: creneaux[i]),
            ),
        ],
      ),
    );
  }
}

class _CreneauTile extends StatelessWidget {
  final Map<String, dynamic> creneau;
  const _CreneauTile({required this.creneau});

  @override
  Widget build(BuildContext context) {
    final debut = (creneau['heure_debut'] ?? '—').toString();
    final fin = (creneau['heure_fin'] ?? '—').toString();
    final matiere = (creneau['matiere'] ?? 'Cours').toString();
    final classe = (creneau['classe'] ?? '').toString();
    final salle = (creneau['salle'] ?? '').toString();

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
          Container(
            width: 56,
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
                    color: AppColors.teacherPrimary.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  matiere,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: AppColors.teacherInk,
                  ),
                ),
                if (classe.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Row(
                    children: [
                      const Icon(
                        Icons.class_rounded,
                        size: 11,
                        color: AppColors.textMuted,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        classe,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ],
                if (salle.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      const Icon(
                        Icons.place_rounded,
                        size: 11,
                        color: AppColors.textMuted,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        salle,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted,
                        ),
                      ),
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
}