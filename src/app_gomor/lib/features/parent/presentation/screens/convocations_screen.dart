// lib/features/parent/presentation/screens/convocations_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Convocations archivées avec filtres dynamiques
// ═══════════════════════════════════════════════════════════════════

class ConvocationsScreen extends ConsumerStatefulWidget {
  const ConvocationsScreen({super.key});

  @override
  ConsumerState<ConvocationsScreen> createState() =>
      _ConvocationsScreenState();
}

class _ConvocationsScreenState extends ConsumerState<ConvocationsScreen> {
  ConvocationFilter _filter = const ConvocationFilter();

  static Color _statutColor(String s) {
    switch (s) {
      case 'confirmee':
        return AppColors.success;
      case 'honoree':
        return AppColors.parentPrimary;
      case 'absente':
        return AppColors.danger;
      default:
        return AppColors.warning;
    }
  }

  static IconData _statutIcon(String s) {
    switch (s) {
      case 'confirmee':
        return Icons.check_circle_rounded;
      case 'honoree':
        return Icons.verified_rounded;
      case 'absente':
        return Icons.cancel_rounded;
      default:
        return Icons.schedule_rounded;
    }
  }

  void _setAnnee(String? id) {
    setState(() {
      _filter = _filter.copyWith(
        anneeScolaireId: id,
        clearAnnee: id == null,
        clearPeriode: true,
      );
    });
  }

  void _setPeriode(String? id) {
    setState(() =>
        _filter = _filter.copyWith(periodeId: id, clearPeriode: id == null));
  }

  void _setEnfant(String? id) {
    setState(() =>
        _filter = _filter.copyWith(eleveId: id, clearEleve: id == null));
  }

  void _setStatut(String? s) {
    setState(() =>
        _filter = _filter.copyWith(statut: s, clearStatut: s == null));
  }

  void _reset() => setState(() => _filter = const ConvocationFilter());

  @override
  Widget build(BuildContext context) {
    final filtresAsync = ref.watch(convocationsFiltresProvider);
    final archivesAsync =
        ref.watch(convocationsArchivesProvider(_filter));

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(convocationsFiltresProvider);
          ref.invalidate(convocationsArchivesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── HEADER ────────────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 90,
              backgroundColor: AppColors.background,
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
                title: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Convocations',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    archivesAsync.maybeWhen(
                      data: (list) => Text(
                        '${list.length} convocation${list.length > 1 ? 's' : ''}'
                        '${_filter.isEmpty ? ' au total' : ''}',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted,
                        ),
                      ),
                      orElse: () => const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),

            // ── FILTRES DYNAMIQUES ────────────────────────────
            SliverToBoxAdapter(
              child: filtresAsync.when(
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
                data: (filtres) => _FilterBar(
                  filtres: filtres,
                  filter: _filter,
                  onAnnee: _setAnnee,
                  onPeriode: _setPeriode,
                  onEnfant: _setEnfant,
                  onStatut: _setStatut,
                  onReset: _reset,
                  statutColor: _statutColor,
                ),
              ),
            ),

            // ── CONTENU ───────────────────────────────────────
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 150),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () =>
                      ref.invalidate(convocationsArchivesProvider),
                ),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyConvocationsState(
                      hasFilters: !_filter.isEmpty,
                      onReset: _reset,
                    ),
                  );
                }

                final grouped = _groupByAnnee(list);

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      _ConvocationsHero(
                        list: list,
                        filter: _filter,
                        statutColor: _statutColor,
                      ),
                      for (final entry in grouped.entries) ...[
                        _YearSeparator(
                          label: entry.key ?? 'Année inconnue',
                          count: entry.value.length,
                        ),
                        for (int i = 0; i < entry.value.length; i++)
                          Padding(
                            padding: EdgeInsets.only(
                              bottom: i < entry.value.length - 1 ? 12 : 4,
                            ),
                            child: _ConvocationCard(
                              convocation: entry.value[i],
                              index: i,
                              statutColor: _statutColor,
                              statutIcon: _statutIcon,
                              onTap: () => _openDetail(
                                  context, entry.value[i]),
                              onConfirm: () =>
                                  _confirm(ref, context, entry.value[i]),
                            ),
                          ),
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

  // ── Groupement par année scolaire ────────────────────────
  Map<String?, List<dynamic>> _groupByAnnee(List<dynamic> list) {
    final map = <String?, List<dynamic>>{};
    for (final c in list) {
      final key = c['annee_scolaire_libelle'] as String?;
      map.putIfAbsent(key, () => []).add(c);
    }
    return map;
  }

  // ── Confirmation ────────────────────────────────────────
  Future<void> _confirm(
      WidgetRef ref, BuildContext context, Map<String, dynamic> c) async {
    try {
      await ref
          .read(parentRepositoryProvider)
          .confirmerConvocation(c['id'], 'Présence confirmée');
      ref.invalidate(convocationsArchivesProvider);
      ref.invalidate(convocationsFiltresProvider);
      ref.invalidate(convocationsProvider);
      if (context.mounted) {
        showGomorSnack(context, 'Convocation confirmée');
      }
    } catch (e) {
      if (context.mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }

  // ── Bottom sheet détail ─────────────────────────────────
  void _openDetail(BuildContext context, Map<String, dynamic> c) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.65,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => _ConvocationDetailSheet(
          convocation: c,
          controller: scrollCtrl,
          statutColor: _statutColor,
          statutIcon: _statutIcon,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR — chips horizontaux
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final ConvocationFilter filter;
  final ValueChanged<String?> onAnnee;
  final ValueChanged<String?> onPeriode;
  final ValueChanged<String?> onEnfant;
  final ValueChanged<String?> onStatut;
  final VoidCallback onReset;
  final Color Function(String) statutColor;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onAnnee,
    required this.onPeriode,
    required this.onEnfant,
    required this.onStatut,
    required this.onReset,
    required this.statutColor,
  });

  @override
  Widget build(BuildContext context) {
    final annees = (filtres['annees'] as List?) ?? [];
    final periodes = (filtres['periodes'] as List?) ?? [];
    final enfants = (filtres['enfants'] as List?) ?? [];
    final statuts = (filtres['statuts'] as List?) ?? [];

    final periodesFiltrees = filter.anneeScolaireId == null
        ? periodes
        : periodes
            .where((p) =>
                (p as Map)['annee_scolaire_id'] == filter.anneeScolaireId)
            .toList();

    return Padding(
      padding: const EdgeInsets.only(top: 4, bottom: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (annees.length > 1)
            _FilterRow(
              label: 'Année',
              icon: Icons.calendar_month_rounded,
              chips: [
                _ChipData(
                  label: 'Toutes',
                  active: filter.anneeScolaireId == null,
                  onTap: () => onAnnee(null),
                ),
                for (final a in annees)
                  _ChipData(
                    label: (a as Map)['libelle']?.toString() ?? '—',
                    active: filter.anneeScolaireId == a['id'],
                    onTap: () => onAnnee(a['id']),
                  ),
              ],
            ),

          if (periodesFiltrees.length > 1)
            _FilterRow(
              label: 'Période',
              icon: Icons.schedule_rounded,
              chips: [
                _ChipData(
                  label: 'Toutes',
                  active: filter.periodeId == null,
                  onTap: () => onPeriode(null),
                ),
                for (final p in periodesFiltrees)
                  _ChipData(
                    label: (p as Map)['libelle']?.toString() ?? '—',
                    active: filter.periodeId == p['id'],
                    onTap: () => onPeriode(p['id']),
                  ),
              ],
            ),

          if (enfants.length > 1)
            _FilterRow(
              label: 'Enfant',
              icon: Icons.child_care_rounded,
              chips: [
                _ChipData(
                  label: 'Tous',
                  active: filter.eleveId == null,
                  onTap: () => onEnfant(null),
                ),
                for (final e in enfants)
                  _ChipData(
                    label: (e as Map)['nom']?.toString() ?? '—',
                    active: filter.eleveId == e['eleve_id'],
                    onTap: () => onEnfant(e['eleve_id']),
                  ),
              ],
            ),

          if (statuts.length > 1)
            _FilterRow(
              label: 'Statut',
              icon: Icons.flag_rounded,
              chips: [
                _ChipData(
                  label: 'Tous',
                  active: filter.statut == null,
                  onTap: () => onStatut(null),
                ),
                for (final s in statuts)
                  _ChipData(
                    label: (s as String).replaceAll('_', ' '),
                    active: filter.statut == s,
                    onTap: () => onStatut(s),
                    accent: statutColor(s),
                  ),
              ],
            ),

          if (!filter.isEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: TextButton.icon(
                onPressed: onReset,
                icon: const Icon(Icons.filter_alt_off_rounded, size: 16),
                label: const Text('Réinitialiser les filtres'),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.parentPrimary,
                  padding: const EdgeInsets.symmetric(
                      horizontal: 12, vertical: 6),
                  textStyle: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ChipData {
  final String label;
  final bool active;
  final VoidCallback onTap;
  final Color? accent;
  _ChipData({
    required this.label,
    required this.active,
    required this.onTap,
    this.accent,
  });
}

class _FilterRow extends StatelessWidget {
  final String label;
  final IconData icon;
  final List<_ChipData> chips;
  const _FilterRow({
    required this.label,
    required this.icon,
    required this.chips,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 8, 18, 6),
          child: Row(
            children: [
              Icon(icon, size: 13, color: AppColors.textMuted),
              const SizedBox(width: 6),
              Text(
                label.toUpperCase(),
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.1,
                  color: AppColors.textMuted,
                ),
              ),
            ],
          ),
        ),
        SizedBox(
          height: 38,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: chips.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, i) => _ModernChip(
              label: chips[i].label,
              active: chips[i].active,
              onTap: chips[i].onTap,
              accent: chips[i].accent,
            ),
          ),
        ),
      ],
    );
  }
}

class _ModernChip extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;
  final Color? accent;
  const _ModernChip({
    required this.label,
    required this.active,
    required this.onTap,
    this.accent,
  });

  @override
  Widget build(BuildContext context) {
    final c = accent ?? AppColors.parentPrimary;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        gradient: active
            ? LinearGradient(colors: [c, c.withValues(alpha: 0.75)])
            : null,
        color: active ? null : Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(
          color: active ? Colors.transparent : AppColors.divider,
        ),
        boxShadow: active ? AppShadows.colored(c) : null,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.pill),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
            child: Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.1,
                color: active ? Colors.white : AppColors.textSecondary,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO — résumé illustré
// ═══════════════════════════════════════════════════════════════════



// ═══════════════════════════════════════════════════════════════════
//  HERO — résumé illustré
// ═══════════════════════════════════════════════════════════════════

class _ConvocationsHero extends StatelessWidget {
  final List<dynamic> list;
  final ConvocationFilter filter;
  final Color Function(String) statutColor;
  const _ConvocationsHero({
    required this.list,
    required this.filter,
    required this.statutColor,
  });

  @override
  Widget build(BuildContext context) {
    int aConfirmer = 0, confirmees = 0, honorees = 0, absentes = 0;
    for (final c in list) {
      final s = (c['statut'] ?? '').toString();
      switch (s) {
        case 'envoyee':
        case 'recue':
          aConfirmer++;
          break;
        case 'confirmee':
          confirmees++;
          break;
        case 'honoree':
          honorees++;
          break;
        case 'absente':
          absentes++;
          break;
      }
    }
    final total = list.length;
    final traitees = confirmees + honorees;
    final progress = total == 0 ? 0.0 : traitees / total;

    final Gradient gradient;
    if (total == 0) {
      gradient = AppGradients.parentHero;
    } else if (absentes > 0) {
      gradient = AppGradients.pink;
    } else if (aConfirmer > 0) {
      gradient = AppGradients.orange;
    } else {
      gradient = AppGradients.green;
    }

    final String statutLabel;
    final IconData statutIcon;
    if (total == 0) {
      statutLabel = 'AUCUNE CONVOCATION';
      statutIcon = Icons.inbox_rounded;
    } else if (absentes > 0) {
      statutLabel = 'ABSENCE CONSTATÉE';
      statutIcon = Icons.cancel_rounded;
    } else if (aConfirmer > 0) {
      statutLabel = 'ACTION REQUISE';
      statutIcon = Icons.notifications_active_rounded;
    } else if (honorees > 0) {
      statutLabel = 'TOUT EST À JOUR';
      statutIcon = Icons.verified_rounded;
    } else {
      statutLabel = 'CONFIRMÉES';
      statutIcon = Icons.check_circle_rounded;
    }

    final bool allOk = aConfirmer == 0 && absentes == 0;
    final int kpiValue = allOk ? traitees : aConfirmer;
    final String kpiLabel =
        allOk ? 'TRAITÉES' : 'EN ATTENTE DE CONFIRMATION';
    final String kpiSuffix = allOk ? '/ $total' : '';

    return Container(
      margin: const EdgeInsets.only(top: 12, bottom: 6),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: gradient.colors.first.withValues(alpha: 0.35),
            blurRadius: 24,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            Positioned(
              right: -30,
              top: -30,
              child: Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 20,
              bottom: -40,
              child: Container(
                width: 90,
                height: 90,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: 56,
                        height: 56,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.2),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.4),
                            width: 2,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: Icon(statutIcon,
                            color: Colors.white, size: 26),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              statutLabel,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: Colors.white
                                    .withValues(alpha: 0.85),
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.2,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              filter.isEmpty
                                  ? 'Mes convocations'
                                  : 'Résultat filtré',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 17,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.4,
                                height: 1.15,
                              ),
                            ),
                            if (total > 0) ...[
                              const SizedBox(height: 3),
                              Row(
                                children: [
                                  Icon(
                                    allOk
                                        ? Icons.check_circle_rounded
                                        : Icons.timer_rounded,
                                    color: Colors.white
                                        .withValues(alpha: 0.85),
                                    size: 11,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      allOk
                                          ? 'Vous êtes à jour'
                                          : 'Merci de confirmer votre présence',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: Colors.white
                                            .withValues(alpha: 0.8),
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      const SizedBox(
                        width: 72,
                        height: 72,
                        child: FittedBox(
                          child: MessagerieIllustration(
                            size: 72,
                            animated: true,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment:
                                    CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    kpiLabel,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      color: Colors.white
                                          .withValues(alpha: 0.85),
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 1.1,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  FittedBox(
                                    fit: BoxFit.scaleDown,
                                    alignment: Alignment.centerLeft,
                                    child: Row(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.end,
                                      children: [
                                        GomorAnimatedCounter(
                                          value: kpiValue,
                                          suffix: '',
                                          duration: const Duration(
                                              milliseconds: 900),
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 26,
                                            fontWeight: FontWeight.w800,
                                            letterSpacing: -0.8,
                                            height: 1.1,
                                          ),
                                        ),
                                        if (kpiSuffix.isNotEmpty)
                                          Padding(
                                            padding:
                                                const EdgeInsets.only(
                                                    bottom: 3, left: 4),
                                            child: Text(
                                              kpiSuffix,
                                              style: TextStyle(
                                                color: Colors.white
                                                    .withValues(
                                                        alpha: 0.75),
                                                fontSize: 13,
                                                fontWeight:
                                                    FontWeight.w700,
                                              ),
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.white
                                    .withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(
                                    AppRadius.pill),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.check_circle_outline_rounded,
                                    size: 12,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    '${(progress * 100).round()}%',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: -0.1,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        if (total > 0) ...[
                          const SizedBox(height: 10),
                          Container(
                            height: 6,
                            decoration: BoxDecoration(
                              color: Colors.white
                                  .withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(
                                  AppRadius.pill),
                            ),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: FractionallySizedBox(
                                widthFactor: progress == 0
                                    ? 0.02
                                    : progress,
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius:
                                        BorderRadius.circular(
                                            AppRadius.pill),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (confirmees > 0)
                        _HeroPill(
                          icon: Icons.check_circle_rounded,
                          label: 'Confirm.',
                          value: '$confirmees',
                        ),
                      if (honorees > 0)
                        _HeroPill(
                          icon: Icons.verified_rounded,
                          label: 'Honorées',
                          value: '$honorees',
                        ),
                      if (absentes > 0)
                        _HeroPill(
                          icon: Icons.cancel_rounded,
                          label: 'Absences',
                          value: '$absentes',
                        ),
                      _HeroPill(
                        icon: Icons.inbox_rounded,
                        label: 'Total',
                        value: '$total',
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PILL STAT
// ═══════════════════════════════════════════════════════════════════

class _HeroPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _HeroPill({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.15),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 13),
          const SizedBox(width: 6),
          Text(
            '$label ',
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.75),
              fontSize: 10,
              fontWeight: FontWeight.w600,
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
            ),
          ),
        ],
      ),
    );
  }
}



// ═══════════════════════════════════════════════════════════════════
//  SÉPARATEUR ANNÉE
// ═══════════════════════════════════════════════════════════════════

class _YearSeparator extends StatelessWidget {
  final String label;
  final int count;
  const _YearSeparator({required this.label, required this.count});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 20, 2, 12),
      child: Row(
        children: [
          Container(
            width: 4,
            height: 22,
            decoration: BoxDecoration(
              gradient: AppGradients.parentHero,
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(width: 10),
          Text(
            label,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: AppColors.parentSoft,
              borderRadius: BorderRadius.circular(AppRadius.pill),
            ),
            child: Text(
              '$count',
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: AppColors.parentPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CARTE CONVOCATION
// ═══════════════════════════════════════════════════════════════════

class _ConvocationCard extends StatefulWidget {
  final Map<String, dynamic> convocation;
  final int index;
  final Color Function(String) statutColor;
  final IconData Function(String) statutIcon;
  final VoidCallback onTap;
  final Future<void> Function() onConfirm;

  const _ConvocationCard({
    required this.convocation,
    required this.index,
    required this.statutColor,
    required this.statutIcon,
    required this.onTap,
    required this.onConfirm,
  });

  @override
  State<_ConvocationCard> createState() => _ConvocationCardState();
}

class _ConvocationCardState extends State<_ConvocationCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 500),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.08),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _c, curve: Curves.easeOutCubic));

    Future.delayed(Duration(milliseconds: 70 * widget.index), () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  Future<void> _handleConfirm() async {
    setState(() => _loading = true);
    await widget.onConfirm();
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.convocation;
    final statut = (c['statut'] ?? '').toString();
    final accent = widget.statutColor(statut);
    final icon = widget.statutIcon(statut);
    final aConfirmer = statut == 'envoyee' || statut == 'recue';
    final periodeLibelle = c['periode_libelle'] as String?;
    final eleveNom = c['eleve_nom'] as String? ?? c['eleve'] as String?;

    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            onTap: widget.onTap,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(AppRadius.xl),
                border: Border.all(color: AppColors.divider),
                boxShadow: AppShadows.soft,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Bandeau haut ───────────────────────
                  Container(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          accent.withValues(alpha: 0.12),
                          accent.withValues(alpha: 0.04),
                        ],
                      ),
                      borderRadius: const BorderRadius.only(
                        topLeft: Radius.circular(AppRadius.xl),
                        topRight: Radius.circular(AppRadius.xl),
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            boxShadow: AppShadows.soft,
                          ),
                          alignment: Alignment.center,
                          child: Icon(icon, color: accent, size: 20),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                c['motif'] ?? 'Convocation',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Wrap(
                                spacing: 8,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  if (eleveNom != null)
                                    _MetaTag(
                                      icon: Icons.child_care_rounded,
                                      label: eleveNom,
                                    ),
                                  if (periodeLibelle != null)
                                    _MetaTag(
                                      icon: Icons.schedule_rounded,
                                      label: periodeLibelle,
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        GomorBadge(
                          label: statut
                              .replaceAll('_', ' ')
                              .toUpperCase(),
                          color: accent,
                          icon: icon,
                        ),
                      ],
                    ),
                  ),

                  // ── Détails ────────────────────────────
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            _InfoPill(
                              icon: Icons.calendar_today_rounded,
                              label: Formatters.date(c['date_convocation'] ??
                                  c['date']),
                              color: AppColors.parentPrimary,
                            ),
                            const SizedBox(width: 8),
                            if (c['heure'] != null &&
                                c['heure'].toString().isNotEmpty)
                              _InfoPill(
                                icon: Icons.access_time_rounded,
                                label: c['heure'].toString(),
                                color: AppColors.accentOrange,
                              ),
                          ],
                        ),
                        if (aConfirmer) ...[
                          const SizedBox(height: 14),
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton.icon(
                              onPressed:
                                  _loading ? null : _handleConfirm,
                              icon: _loading
                                  ? const SizedBox(
                                      width: 14,
                                      height: 14,
                                      child: CircularProgressIndicator(
                                        color: Colors.white,
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : const Icon(Icons.check_rounded,
                                      size: 18),
                              label: Text(
                                _loading
                                    ? 'Confirmation…'
                                    : 'Confirmer ma présence',
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _MetaTag extends StatelessWidget {
  final IconData icon;
  final String label;
  const _MetaTag({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 11, color: AppColors.textMuted),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _InfoPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  const _InfoPill({
    required this.icon,
    required this.label,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL BOTTOM SHEET
// ═══════════════════════════════════════════════════════════════════

class _ConvocationDetailSheet extends StatelessWidget {
  final Map<String, dynamic> convocation;
  final ScrollController controller;
  final Color Function(String) statutColor;
  final IconData Function(String) statutIcon;

  const _ConvocationDetailSheet({
    required this.convocation,
    required this.controller,
    required this.statutColor,
    required this.statutIcon,
  });

  @override
  Widget build(BuildContext context) {
    final c = convocation;
    final statut = (c['statut'] ?? '').toString();
    final accent = statutColor(statut);
    final icon = statutIcon(statut);

    return Column(
      children: [
        const _SheetHandle(),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      accent.withValues(alpha: 0.15),
                      accent.withValues(alpha: 0.05),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(icon, color: accent, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c['motif'] ?? 'Convocation',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    Text(
                      [
                        if (c['eleve_nom'] != null) c['eleve_nom'],
                        if (c['annee_scolaire_libelle'] != null)
                          c['annee_scolaire_libelle'],
                        if (c['periode_libelle'] != null)
                          c['periode_libelle'],
                      ].join(' · '),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: accent,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const Divider(height: 1, color: AppColors.divider),
        Expanded(
          child: ListView(
            controller: controller,
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
            children: [
              Row(
                children: [
                  Expanded(
                    child: _DetailStat(
                      label: 'Date',
                      value: Formatters.date(
                          c['date_convocation'] ?? c['date']),
                      icon: Icons.calendar_today_rounded,
                      color: AppColors.parentPrimary,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _DetailStat(
                      label: 'Heure',
                      value: (c['heure'] ?? '—').toString(),
                      icon: Icons.access_time_rounded,
                      color: AppColors.accentOrange,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (c['reponse_parent'] != null &&
                  (c['reponse_parent'] as String).isNotEmpty) ...[
                const _SectionLabel(label: 'Réponse du parent'),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.format_quote_rounded,
                          color: AppColors.parentPrimary, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          c['reponse_parent'].toString(),
                          style: const TextStyle(
                            fontSize: 13,
                            height: 1.45,
                            fontWeight: FontWeight.w500,
                            color: AppColors.textPrimary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _DetailStat extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  const _DetailStat({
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
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: color.withValues(alpha: 0.12)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 14, color: color),
              const SizedBox(width: 5),
              Text(
                label.toUpperCase(),
                style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.8,
                  color: color,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.4,
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  final String label;
  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 18,
          decoration: BoxDecoration(
            gradient: AppGradients.parentHero,
            borderRadius: BorderRadius.circular(99),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.2,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptyConvocationsState extends StatelessWidget {
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyConvocationsState({
    required this.hasFilters,
    required this.onReset,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 10,
            child: MessagerieIllustration(size: 170),
          ),
          const SizedBox(height: 24),
          Text(
            hasFilters
                ? 'Aucun résultat pour ces filtres'
                : 'Aucune convocation',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              hasFilters
                  ? 'Essayez de modifier ou de réinitialiser les filtres.'
                  : 'Vous serez notifié ici si l\'établissement vous convoque.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ),
          if (hasFilters) ...[
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onReset,
              icon: const Icon(Icons.filter_alt_off_rounded, size: 18),
              label: const Text('Réinitialiser'),
            ),
          ],
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HANDLE
// ═══════════════════════════════════════════════════════════════════

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 10, bottom: 14),
      width: 40,
      height: 4,
      decoration: BoxDecoration(
        color: AppColors.divider,
        borderRadius: BorderRadius.circular(99),
      ),
    );
  }
}