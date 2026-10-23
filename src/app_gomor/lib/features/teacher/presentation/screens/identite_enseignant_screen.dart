// lib/features/teacher/presentation/screens/identite_enseignant_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';

class IdentiteEnseignantScreen extends ConsumerWidget {
  const IdentiteEnseignantScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(identiteEnseignantProvider);

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async => ref.invalidate(identiteEnseignantProvider),
        child: async.when(
          loading: () => const GomorSkeletonList(itemHeight: 120),
          error: (e, _) => GomorErrorView(
            message: e.toString(),
            onRetry: () => ref.invalidate(identiteEnseignantProvider),
          ),
          data: (data) {
            final nomComplet = (data['nom_complet'] ?? '—').toString();
            final poste = (data['poste'] ?? 'Enseignant').toString();
            final email = (data['email'] ?? '').toString();
            final telephone = (data['telephone'] ?? '').toString();
            final matieres = (data['matieres'] as List?) ?? const [];
            final nbMatieres = (data['nb_matieres'] as int?) ?? 0;
            final nbClasses = (data['nb_classes'] as int?) ?? 0;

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
                      'Mon profil',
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
                        kicker: 'IDENTITÉ',
                        title: nomComplet,
                        subtitle: poste,
                        icon: Icons.person_rounded,
                        footer: [
                          TeacherKpiRow(
                            items: [
                              (
                                label: 'Matières',
                                value: '$nbMatieres',
                                icon: Icons.menu_book_rounded,
                              ),
                              (
                                label: 'Classes',
                                value: '$nbClasses',
                                icon: Icons.class_rounded,
                              ),
                              (
                                label: 'Email',
                                value: email.isEmpty ? '—' : 'OK',
                                icon: Icons.email_rounded,
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      if (telephone.isNotEmpty || email.isNotEmpty)
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius:
                                BorderRadius.circular(AppRadius.xl),
                            border: Border.all(color: AppColors.divider),
                            boxShadow: AppShadows.soft,
                          ),
                          child: Column(
                            children: [
                              if (email.isNotEmpty)
                                _InfoRow(
                                  icon: Icons.email_rounded,
                                  label: 'Email',
                                  value: email,
                                ),
                              if (telephone.isNotEmpty) ...[
                                if (email.isNotEmpty)
                                  const Divider(
                                    height: 20,
                                    color: AppColors.divider,
                                  ),
                                _InfoRow(
                                  icon: Icons.phone_rounded,
                                  label: 'Téléphone',
                                  value: telephone,
                                ),
                              ],
                            ],
                          ),
                        ),
                      if (matieres.isNotEmpty) ...[
                        const TeacherSectionLabel(title: 'Mes matières'),
                        for (int i = 0; i < matieres.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius:
                                    BorderRadius.circular(AppRadius.lg),
                                border:
                                    Border.all(color: AppColors.divider),
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.menu_book_rounded,
                                    color: AppColors.teacherPrimary,
                                    size: 20,
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Text(
                                      (matieres[i]
                                                  as Map)['libelle']
                                              ?.toString() ??
                                          '—',
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w800,
                                        color: AppColors.teacherInk,
                                      ),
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

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: AppColors.teacherSoft,
            borderRadius: BorderRadius.circular(10),
          ),
          alignment: Alignment.center,
          child: Icon(icon, size: 18, color: AppColors.teacherPrimary),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label.toUpperCase(),
                style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.8,
                  color: AppColors.textMuted,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  color: AppColors.teacherInk,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}