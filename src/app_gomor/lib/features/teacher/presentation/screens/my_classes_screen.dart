// lib/features/teacher/presentation/screens/my_classes_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../providers/teacher_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';
class MyClassesScreen extends ConsumerWidget {
  const MyClassesScreen({super.key});

  Future<void> _switchEtablissement(
      BuildContext context, WidgetRef ref) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Changer d\'établissement ?'),
        content: const Text(
          'Vous serez redirigé vers la liste de vos établissements. '
          'Vous devrez choisir une école pour continuer.',
          style: TextStyle(fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.teacherPrimary,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Changer'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await ref.read(authProvider.notifier).teacherQuitterEtablissement();
    if (context.mounted) context.go('/teacher/etablissements');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final boot = ref.watch(teacherBootstrapProvider);

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async {
          ref.invalidate(teacherBootstrapProvider);
          ref.invalidate(mesClassesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: 108,
              backgroundColor: AppColors.teacherBg,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              automaticallyImplyLeading: false,
              leading: Padding(
                padding: const EdgeInsets.all(8),
                child: Material(
                  color: Colors.white,
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => _switchEtablissement(context, ref),
                    child: const Padding(
                      padding: EdgeInsets.all(10),
                      child: Icon(
                        Icons.swap_horiz_rounded,
                        size: 18,
                        color: AppColors.teacherPrimary,
                      ),
                    ),
                  ),
                ),
              ),
              actions: [
                _RoundBtn(
                  icon: Icons.calendar_month_rounded,
                  onTap: () => context.push('/teacher/emploi-du-temps'),
                ),
                _RoundBtn(
                  icon: Icons.insights_rounded,
                  onTap: () => context.push('/teacher/charge-horaire'),
                ),
                _RoundBtn(
                  icon: Icons.person_rounded,
                  onTap: () => context.push('/teacher/identite'),
                ),
                const SizedBox(width: 8),
              ],
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(60, 0, 60, 12),
                title: boot.when(
                  data: (b) => Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Bonjour ${b.enseignant['prenom'] ?? ''} 👋',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted,
                        ),
                      ),
                      const Text(
                        'Mes classes',
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                          color: AppColors.teacherInk,
                        ),
                      ),
                    ],
                  ),
                  loading: () => const Text('Mes classes'),
                  error: (_, __) => const Text('Mes classes'),
                ),
              ),
            ),

            SliverPadding(
              padding: EdgeInsets.fromLTRB(16, 8, 16, kNavBottomInset(context) + 24),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  boot.when(
                    loading: () => const GomorSkeletonCard(height: 200),
                    error: (e, _) => GomorErrorView(
                      message: e.toString(),
                      onRetry: () =>
                          ref.invalidate(teacherBootstrapProvider),
                    ),
                    data: (b) => _TeacherHeroCard(bootstrap: b),
                  ),

                  boot.when(
                    loading: () => const SizedBox.shrink(),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (b) {
                      if (b.classes.isEmpty) {
                        return const Padding(
                          padding: EdgeInsets.only(top: 40),
                          child: TeacherEmpty(
                            icon: Icons.class_rounded,
                            message: 'Aucune classe affectée',
                            subtitle:
                                'Contactez l\'administration pour être affecté à une classe.',
                          ),
                        );
                      }
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const TeacherSectionLabel(
                            title: 'Classes actives',
                            subtitle: 'Touchez pour ouvrir',
                          ),
                          for (int i = 0; i < b.classes.length; i++)
                            Padding(
                              padding:
                                  const EdgeInsets.only(bottom: 12),
                              child: TeacherFadeSlide(
                                delay: 60 * i,
                                child: _ClasseCard(
                                  data: b.classes[i]
                                      as Map<String, dynamic>,
                                  onTap: () => context.push(
                                    '/teacher/class/${b.classes[i]['matiere_classe_id']}',
                                    extra: b.classes[i],
                                  ),
                                ),
                              ),
                            ),
                        ],
                      );
                    },
                  ),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────
//  HERO — gradient teacher + KPIs
// ─────────────────────────────────────────────────────────────────
class _TeacherHeroCard extends StatelessWidget {
  final TeacherBootstrap bootstrap;
  const _TeacherHeroCard({required this.bootstrap});

  @override
  Widget build(BuildContext context) {
    final classes = bootstrap.classes;
    final nbEleves = classes.fold<int>(
      0,
      (s, c) => s + ((c as Map)['classe']['effectif'] as int? ?? 0),
    );
    final heures = classes.fold<double>(
      0.0,
      (s, c) =>
          s +
          ((c as Map)['volume_horaire_hebdo'] as num? ?? 0).toDouble(),
    );
    final contract =
        (bootstrap.enseignant['volume_horaire_contractuel'] as num?)
            ?.toDouble();

    final heuresLabel = contract != null
        ? '${heures.toStringAsFixed(0)} / ${contract.toStringAsFixed(0)}'
        : heures.toStringAsFixed(0);

    return TeacherHero(
      kicker: (bootstrap.etablissement?['nom'] ?? 'ÉTABLISSEMENT')
          .toString()
          .toUpperCase(),
      title: bootstrap.enseignant['poste'] ?? 'Enseignant',
      subtitle: bootstrap.enseignant['specialite_principale']?.toString(),
      icon: Icons.school_rounded,
      illustration: const Icon(
        Icons.auto_stories_rounded,
        size: 60,
        color: Colors.white,
      ),
      footer: [
        TeacherKpiRow(
          items: [
            (
              label: 'Classes',
              value: '${classes.length}',
              icon: Icons.class_rounded,
            ),
            (
              label: 'Élèves',
              value: '$nbEleves',
              icon: Icons.people_rounded,
            ),
            (
              label: 'H/sem',
              value: heuresLabel,
              icon: Icons.schedule_rounded,
            ),
          ],
        ),
      ],
    );
  }
}

// ─────────────────────────────────────────────────────────────────
//  CARTE CLASSE — accent emerald, tags coef + effectif
// ─────────────────────────────────────────────────────────────────
class _ClasseCard extends StatelessWidget {
  final Map<String, dynamic> data;
  final VoidCallback onTap;
  const _ClasseCard({required this.data, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final matiere = data['matiere'] as Map? ?? {};
    final classe = data['classe'] as Map? ?? {};
    final niveau = data['niveau'] as Map? ?? {};
    final cycle = data['cycle'] as Map? ?? {};
    final effectif = classe['effectif'] as int? ?? 0;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(color: AppColors.divider),
            boxShadow: AppShadows.soft,
          ),
          child: Row(
            children: [
              Container(
                width: 52, height: 52,
                decoration: BoxDecoration(
                  gradient: AppGradients.teacherSoftGradient,
                  borderRadius: BorderRadius.circular(15),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.menu_book_rounded,
                  color: AppColors.teacherPrimary,
                  size: 24,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (matiere['libelle'] ?? 'Matière').toString(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${classe['libelle'] ?? ''} · ${niveau['libelle'] ?? ''} · ${cycle['libelle'] ?? ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      children: [
                        _MiniTag(
                          icon: Icons.people_rounded,
                          label: '$effectif élèves',
                        ),
                        if (data['coefficient'] != null)
                          _MiniTag(
                            icon: Icons.balance_rounded,
                            label: 'Coef. ${data['coefficient']}',
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              Container(
                width: 32, height: 32,
                decoration: BoxDecoration(
                  color: AppColors.teacherPrimary.withValues(alpha: 0.10),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.arrow_forward_rounded,
                  size: 15,
                  color: AppColors.teacherPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MiniTag extends StatelessWidget {
  final IconData icon;
  final String label;
  const _MiniTag({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.teacherSoft,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 11, color: AppColors.teacherPrimary),
          const SizedBox(width: 4),
          Text(
            label,
            style: const TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: AppColors.teacherPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _RoundBtn extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  const _RoundBtn({required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 4),
      child: Material(
        color: Colors.white,
        shape: const CircleBorder(),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Icon(icon, size: 18, color: AppColors.teacherPrimary),
          ),
        ),
      ),
    );
  }
}