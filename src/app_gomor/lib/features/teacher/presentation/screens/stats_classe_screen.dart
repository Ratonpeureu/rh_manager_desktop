import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';
class StatsClasseScreen extends ConsumerStatefulWidget {
  final String matiereClasseId;
  final String matiereLibelle;

  const StatsClasseScreen({
    super.key,
    required this.matiereClasseId,
    this.matiereLibelle = '',
  });

  @override
  ConsumerState<StatsClasseScreen> createState() => _StatsClasseScreenState();
}

class _StatsClasseScreenState extends ConsumerState<StatsClasseScreen> {
  String? _periodeId;

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(statsClasseProvider((
      matiereClasseId: widget.matiereClasseId,
      periodeId: _periodeId,
    )));

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async => ref.invalidate(statsClasseProvider),
        child: async.when(
          loading: () => const GomorSkeletonList(itemHeight: 120),
          error: (e, _) => GomorErrorView(
            message: e.toString(),
            onRetry: () => ref.invalidate(statsClasseProvider),
          ),
          data: (stats) {
            final moyenne = (stats['moyenne'] as num?)?.toDouble();
            final min = (stats['min'] as num?)?.toDouble();
            final max = (stats['max'] as num?)?.toDouble();
            final taux = (stats['taux_reussite_pct'] as num?)?.toDouble();
            final nbEleves = (stats['nb_eleves'] as int?) ?? 0;
            final nbNotes = (stats['nb_notes'] as int?) ?? 0;

            return CustomScrollView(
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
                    titlePadding:
                        const EdgeInsets.fromLTRB(56, 0, 16, 14),
                    title: Text(
                      widget.matiereLibelle.isEmpty
                          ? 'Statistiques'
                          : widget.matiereLibelle,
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
                SliverPadding(
                  padding: EdgeInsets.fromLTRB(16, 8, 16, kNavBottomInset(context) + 24),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      TeacherHero(
                        kicker: 'STATISTIQUES',
                        title: widget.matiereLibelle.isEmpty
                            ? 'Ma classe'
                            : widget.matiereLibelle,
                        subtitle: nbEleves > 0
                            ? '$nbEleves élèves · $nbNotes notes'
                            : 'Aucune donnée',
                        icon: Icons.insights_rounded,
                        footer: [
                          TeacherKpiRow(
                            items: [
                              (
                                label: 'Moyenne',
                                value: moyenne != null
                                    ? moyenne.toStringAsFixed(1)
                                    : '—',
                                icon: Icons.grade_rounded,
                              ),
                              (
                                label: 'Réussite',
                                value: taux != null
                                    ? '${taux.toStringAsFixed(0)}%'
                                    : '—',
                                icon: Icons.check_circle_rounded,
                              ),
                              (
                                label: 'Notes',
                                value: '$nbNotes',
                                icon: Icons.list_alt_rounded,
                              ),
                            ],
                          ),
                        ],
                      ),
                      if (moyenne != null) ...[
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(
                              child: _StatBox(
                                label: 'Minimum',
                                value: min != null
                                    ? min.toStringAsFixed(1)
                                    : '—',
                                icon: Icons.arrow_downward_rounded,
                                color: AppColors.danger,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _StatBox(
                                label: 'Maximum',
                                value: max != null
                                    ? max.toStringAsFixed(1)
                                    : '—',
                                icon: Icons.arrow_upward_rounded,
                                color: AppColors.success,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _StatBox(
                                label: 'Moyenne',
                                value:
                                    moyenne.toStringAsFixed(1),
                                icon: Icons.grade_rounded,
                                color: AppColors.teacherPrimary,
                              ),
                            ),
                          ],
                        ),
                      ] else
                        const Padding(
                          padding: EdgeInsets.only(top: 40),
                          child: TeacherEmpty(
                            icon: Icons.bar_chart_rounded,
                            message: 'Pas encore de notes',
                            subtitle:
                                'Les statistiques apparaîtront dès que des notes seront saisies.',
                          ),
                        ),
                    ]),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _StatBox extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _StatBox({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: color.withValues(alpha: 0.15)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: color),
          const SizedBox(height: 8),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.5,
                color: color,
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }
}