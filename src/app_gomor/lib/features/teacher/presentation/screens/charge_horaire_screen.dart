import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';

class ChargeHoraireScreen extends ConsumerWidget {
  const ChargeHoraireScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(chargeHoraireProvider);

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async => ref.invalidate(chargeHoraireProvider),
        child: async.when(
          loading: () => const GomorSkeletonList(itemHeight: 120),
          error: (e, _) => GomorErrorView(
            message: e.toString(),
            onRetry: () => ref.invalidate(chargeHoraireProvider),
          ),
          data: (data) {
            final contractuel =
                (data['volume_horaire_contractuel'] as num?)?.toDouble();
            final reelles =
                (data['total_heures_hebdo_reelles'] as num?)?.toDouble() ?? 0;
            final nbClasses = (data['nb_classes'] as int?) ?? 0;
            final nbMatieres = (data['nb_matieres'] as int?) ?? 0;
            final detail =
                (data['detail_par_classe'] as List?) ?? const [];
            final alerte = data['alerte_charge'] as String?;

            final taux = (contractuel != null && contractuel > 0)
                ? (reelles / contractuel).clamp(0.0, 2.0)
                : 0.0;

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
                  flexibleSpace: const FlexibleSpaceBar(
                    titlePadding: EdgeInsets.fromLTRB(56, 0, 16, 14),
                    title: Text(
                      'Charge horaire',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                        color: AppColors.teacherInk,
                      ),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      TeacherHero(
                        kicker: alerte == null
                            ? 'CHARGE ÉQUILIBRÉE'
                            : 'ALERTE CHARGE',
                        title: 'Ma charge horaire',
                        subtitle: alerte ?? 'Aucune alerte',
                        icon: Icons.speed_rounded,
                        footer: [
                          TeacherKpiRow(
                            items: [
                              (
                                label: 'Réel',
                                value: '${reelles.toStringAsFixed(1)}h',
                                icon: Icons.timer_rounded,
                              ),
                              if (contractuel != null)
                                (
                                  label: 'Contrat',
                                  value:
                                      '${contractuel.toStringAsFixed(1)}h',
                                  icon: Icons.description_rounded,
                                ),
                              (
                                label: 'Classes',
                                value: '$nbClasses',
                                icon: Icons.class_rounded,
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      if (contractuel != null && contractuel > 0)
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius:
                                BorderRadius.circular(AppRadius.xl),
                            border: Border.all(color: AppColors.divider),
                            boxShadow: AppShadows.soft,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Text(
                                    'TAUX D\'OCCUPATION',
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 1.0,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                                  const Spacer(),
                                  Text(
                                    '${(taux * 100).toStringAsFixed(0)}%',
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.teacherInk,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Container(
                                height: 12,
                                decoration: BoxDecoration(
                                  color: AppColors.divider,
                                  borderRadius:
                                      BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: FractionallySizedBox(
                                    widthFactor: taux.clamp(0.0, 1.0) == 0
                                        ? 0.02
                                        : taux.clamp(0.0, 1.0),
                                    child: Container(
                                      decoration: BoxDecoration(
                                        gradient:
                                            AppGradients.teacherAccent,
                                        borderRadius: BorderRadius.circular(
                                            AppRadius.pill),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      if (detail.isNotEmpty) ...[
                        TeacherSectionLabel(
                          title: 'Détail par classe',
                          count: nbMatieres,
                        ),
                        for (int i = 0; i < detail.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius:
                                    BorderRadius.circular(AppRadius.xl),
                                border:
                                    Border.all(color: AppColors.divider),
                                boxShadow: AppShadows.soft,
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.class_rounded,
                                    color: AppColors.teacherPrimary,
                                    size: 20,
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Text(
                                      (detail[i]
                                                  as Map)['classe_libelle']
                                              ?.toString() ??
                                          'Classe',
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w800,
                                        color: AppColors.teacherInk,
                                      ),
                                    ),
                                  ),
                                  Text(
                                    '${(detail[i] as Map)['heures_hebdo'] ?? 0}h',
                                    style: const TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.teacherPrimary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                      ],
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