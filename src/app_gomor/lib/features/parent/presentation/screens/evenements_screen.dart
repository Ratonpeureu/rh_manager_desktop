// lib/features/parent/presentation/screens/evenements_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Événements archivés avec filtres dynamiques
// ═══════════════════════════════════════════════════════════════════

class EvenementsScreen extends ConsumerStatefulWidget {
  const EvenementsScreen({super.key});

  @override
  ConsumerState<EvenementsScreen> createState() => _EvenementsScreenState();
}

class _EvenementsScreenState extends ConsumerState<EvenementsScreen> {
  EvenementFilter _filter = const EvenementFilter();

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

  void _setClasse(String? id) {
    setState(() =>
        _filter = _filter.copyWith(classeId: id, clearClasse: id == null));
  }

  void _setScope(String? s) {
    setState(() =>
        _filter = _filter.copyWith(scope: s, clearScope: s == null));
  }

  void _reset() => setState(() => _filter = const EvenementFilter());

  static String scopeLabel(String s) => s == 'classe'
      ? 'Ma classe'
      : s == 'etablissement'
          ? 'Établissement'
          : s;

  @override
  Widget build(BuildContext context) {
    final filtresAsync = ref.watch(evenementsFiltresProvider);
    final archivesAsync = ref.watch(evenementsArchivesProvider(_filter));
    final enfantsAsync = ref.watch(mesEnfantsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(evenementsFiltresProvider);
          ref.invalidate(evenementsArchivesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── HEADER ─────────────────────────────────────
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
                      'Événements',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    archivesAsync.maybeWhen(
                      data: (list) => Text(
                        '${list.length} événement${list.length > 1 ? 's' : ''}'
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

            // ── FILTRES DYNAMIQUES ─────────────────────────
            SliverToBoxAdapter(
              child: filtresAsync.when(
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
                data: (filtres) => _FilterBar(
                  filtres: filtres,
                  filter: _filter,
                  onAnnee: _setAnnee,
                  onPeriode: _setPeriode,
                  onClasse: _setClasse,
                  onScope: _setScope,
                  onReset: _reset,
                  scopeLabel: scopeLabel,
                ),
              ),
            ),

            // ── CONTENU ────────────────────────────────────
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 140),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(evenementsArchivesProvider),
                ),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyEvenementsState(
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
                      _EvenementsHero(list: list, filter: _filter),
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
                            child: _EvenementCard(
                              evenement: entry.value[i],
                              index: i,
                              enfantsAsync: enfantsAsync,
                              scopeLabel: scopeLabel,
                              onAutoriser: (eleveId, autorise) =>
                                  _autoriser(ref, context,
                                      entry.value[i], eleveId, autorise),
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

  // ── Groupement par année ────────────────────────────────
  Map<String?, List<dynamic>> _groupByAnnee(List<dynamic> list) {
    final map = <String?, List<dynamic>>{};
    for (final e in list) {
      final key = e['annee_scolaire_libelle'] as String?;
      map.putIfAbsent(key, () => []).add(e);
    }
    return map;
  }

  // ── Autorisation ────────────────────────────────────────
  Future<void> _autoriser(
    WidgetRef ref,
    BuildContext context,
    Map<String, dynamic> e,
    String eleveId,
    bool autorise,
  ) async {
    try {
      await ref
          .read(parentRepositoryProvider)
          .autoriserEvenement(e['id'], eleveId, autorise);
      if (context.mounted) {
        showGomorSnack(
          context,
          autorise ? 'Autorisation accordée' : 'Autorisation refusée',
          error: !autorise,
        );
      }
    } catch (err) {
      if (context.mounted) {
        showGomorSnack(context, err.toString(), error: true);
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final EvenementFilter filter;
  final ValueChanged<String?> onAnnee;
  final ValueChanged<String?> onPeriode;
  final ValueChanged<String?> onClasse;
  final ValueChanged<String?> onScope;
  final VoidCallback onReset;
  final String Function(String) scopeLabel;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onAnnee,
    required this.onPeriode,
    required this.onClasse,
    required this.onScope,
    required this.onReset,
    required this.scopeLabel,
  });

  @override
  Widget build(BuildContext context) {
    final annees = (filtres['annees'] as List?) ?? [];
    final periodes = (filtres['periodes'] as List?) ?? [];
    final classes = (filtres['classes'] as List?) ?? [];
    final scopes = (filtres['scopes'] as List?) ?? [];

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
          // ── Portée (Établissement / Classe) ──────────
          if (scopes.length > 1)
            _FilterRow(
              label: 'Portée',
              icon: Icons.hub_rounded,
              chips: [
                _ChipData(
                  label: 'Tout',
                  active: filter.scope == null,
                  onTap: () => onScope(null),
                ),
                for (final s in scopes)
                  _ChipData(
                    label: scopeLabel(s as String),
                    active: filter.scope == s,
                    onTap: () => onScope(s),
                    accent: s == 'classe'
                        ? AppColors.accentTeal
                        : AppColors.accentNavy,
                  ),
              ],
            ),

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

          if (classes.length > 1)
            _FilterRow(
              label: 'Classe',
              icon: Icons.class_rounded,
              chips: [
                _ChipData(
                  label: 'Toutes',
                  active: filter.classeId == null,
                  onTap: () => onClasse(null),
                ),
                for (final c in classes)
                  _ChipData(
                    label: (c as Map)['libelle']?.toString() ?? '—',
                    active: filter.classeId == c['id'],
                    onTap: () => onClasse(c['id']),
                    accent: AppColors.accentTeal,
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
//  HERO ÉVÉNEMENTS — pattern adaptatif complet
// ═══════════════════════════════════════════════════════════════════

class _EvenementsHero extends StatelessWidget {
  final List<dynamic> list;
  final EvenementFilter filter;
  const _EvenementsHero({required this.list, required this.filter});

  @override
  Widget build(BuildContext context) {
    // ── 1. Agrégation des états ────────────────────────────
    final now = DateTime.now();
    int aVenir = 0;
    int passes = 0;
    int authRequises = 0; // événements futurs nécessitant autorisation
    int authUrgentes = 0; // événements futurs + auth requise < 7 jours

    for (final e in list) {
      final dateStr = e['date_debut']?.toString() ?? '';
      final d = DateTime.tryParse(dateStr);
      if (d == null) continue;

      final isFuture = d.isAfter(now);
      if (isFuture) {
        aVenir++;
        final needsAuth =
            e['necessite_autorisation_parentale'] == true;
        if (needsAuth) {
          authRequises++;
          // Urgent si < 7 jours
          if (d.difference(now).inDays <= 7) {
            authUrgentes++;
          }
        }
      } else {
        passes++;
      }
    }

    final total = list.length;
    final progress = total == 0 ? 0.0 : passes / total;

    // ── 2. Choix du gradient selon le pire cas ────────────
    // Rose   : autorisations urgentes à donner (< 7 jours)
    // Orange : événements à venir / autorisations à donner
    // Vert   : tout est passé / pas d'action requise
    // Violet : aucune donnée
    final Gradient gradient;
    if (total == 0) {
      gradient = AppGradients.parentHero;
    } else if (authUrgentes > 0) {
      gradient = AppGradients.pink;
    } else if (aVenir > 0 || authRequises > 0) {
      gradient = AppGradients.orange;
    } else {
      gradient = AppGradients.green;
    }

    // ── 3. Label + icône selon le contexte ─────────────────
    final String statutLabel;
    final IconData statutIcon;

    if (total == 0) {
      statutLabel = 'AUCUN ÉVÉNEMENT';
      statutIcon = Icons.event_busy_rounded;
    } else if (authUrgentes > 0) {
      statutLabel = 'AUTORISATION URGENTE';
      statutIcon = Icons.priority_high_rounded;
    } else if (authRequises > 0) {
      statutLabel = 'AUTORISATION REQUISE';
      statutIcon = Icons.assignment_turned_in_rounded;
    } else if (aVenir > 0) {
      statutLabel = 'À VENIR';
      statutIcon = Icons.upcoming_rounded;
    } else {
      statutLabel = 'ARCHIVES';
      statutIcon = Icons.history_rounded;
    }

    // ── 4. KPI central ─────────────────────────────────────
    final bool actionRequise = aVenir > 0 || authRequises > 0;
    final int kpiValue = actionRequise ? aVenir : passes;
    final String kpiLabel = actionRequise
        ? 'ÉVÉNEMENTS À VENIR'
        : 'ÉVÉNEMENTS PASSÉS';
    final String kpiSuffix = total > 0 ? '/ $total' : '';

    // ── 5. Sous-titre contextuel ───────────────────────────
    final String subTitle;
    final IconData subIcon;
    if (authUrgentes > 0) {
      subTitle =
          '$authUrgentes autorisation${authUrgentes > 1 ? 's' : ''} à donner cette semaine';
      subIcon = Icons.alarm_rounded;
    } else if (authRequises > 0) {
      subTitle =
          '$authRequises autorisation${authRequises > 1 ? 's' : ''} à donner';
      subIcon = Icons.assignment_turned_in_rounded;
    } else if (aVenir > 0) {
      subTitle =
          '$aVenir événement${aVenir > 1 ? 's' : ''} à venir';
      subIcon = Icons.upcoming_rounded;
    } else if (total > 0) {
      subTitle = 'Tout est archivé';
      subIcon = Icons.check_circle_rounded;
    } else {
      subTitle = '';
      subIcon = Icons.info_outline_rounded;
    }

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
            // ── Décor : 2 cercles flous ───────────────────
            Positioned(
              right: -30,
              top: -30,
              child: Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.10),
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
                  // ═══════════════════════════════════════
                  //  LIGNE 1 : icône + titre + illustration
                  // ═══════════════════════════════════════
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      // Icône-badge contextuelle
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
                        child: Icon(
                          statutIcon,
                          color: Colors.white,
                          size: 26,
                        ),
                      ),
                      const SizedBox(width: 12),

                      // Texte : statut + titre + sous-titre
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
                                color:
                                    Colors.white.withValues(alpha: 0.85),
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.2,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              filter.isEmpty
                                  ? 'Vie scolaire'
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
                            if (total > 0 && subTitle.isNotEmpty) ...[
                              const SizedBox(height: 3),
                              Row(
                                children: [
                                  Icon(
                                    subIcon,
                                    color: Colors.white
                                        .withValues(alpha: 0.85),
                                    size: 11,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      subTitle,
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
                      // Illustration
                      const SizedBox(
                        width: 72,
                        height: 72,
                        child: FittedBox(
                          child: EventSchoolIllustration(
                            size: 72,
                            animated: true,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // ═══════════════════════════════════════
                  //  LIGNE 2 : KPI central + progress
                  // ═══════════════════════════════════════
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
                                            padding: const EdgeInsets.only(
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
                            // Pill : % passés OU nb auth urgente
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
                                  Icon(
                                    authUrgentes > 0
                                        ? Icons.alarm_rounded
                                        : Icons.check_circle_outline_rounded,
                                    size: 12,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    authUrgentes > 0
                                        ? '$authUrgentes urgent'
                                        : '${(progress * 100).round()}%',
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
                        // Barre de progression intégrée
                        if (total > 0) ...[
                          const SizedBox(height: 10),
                          Container(
                            height: 6,
                            decoration: BoxDecoration(
                              color: Colors.white
                                  .withValues(alpha: 0.2),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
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
                                    borderRadius: BorderRadius.circular(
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

                  // ═══════════════════════════════════════
                  //  LIGNE 3 : pills stats secondaires
                  // ═══════════════════════════════════════
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (aVenir > 0)
                        _HeroPill(
                          icon: Icons.upcoming_rounded,
                          label: 'À venir',
                          value: '$aVenir',
                        ),
                      if (authRequises > 0)
                        _HeroPill(
                          icon: Icons.assignment_turned_in_rounded,
                          label: 'Autorisations',
                          value: '$authRequises',
                        ),
                      if (passes > 0)
                        _HeroPill(
                          icon: Icons.history_rounded,
                          label: 'Passés',
                          value: '$passes',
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

class _HeroStat extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _HeroStat({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 13),
          const SizedBox(width: 6),
          Text(
            '$label ',
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
              color: Colors.white.withValues(alpha: 0.75),
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              color: Colors.white,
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
//  CARTE ÉVÉNEMENT
// ═══════════════════════════════════════════════════════════════════

class _EvenementCard extends StatefulWidget {
  final Map<String, dynamic> evenement;
  final int index;
  final AsyncValue<List<dynamic>> enfantsAsync;
  final String Function(String) scopeLabel;
  final Future<void> Function(String eleveId, bool autorise) onAutoriser;

  const _EvenementCard({
    required this.evenement,
    required this.index,
    required this.enfantsAsync,
    required this.scopeLabel,
    required this.onAutoriser,
  });

  @override
  State<_EvenementCard> createState() => _EvenementCardState();
}

class _EvenementCardState extends State<_EvenementCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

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

  @override
  Widget build(BuildContext context) {
    final e = widget.evenement;
    final dateDebut =
        DateTime.tryParse(e['date_debut']?.toString() ?? '');
    final jour = dateDebut?.day.toString().padLeft(2, '0') ?? '--';
    final mois = dateDebut != null ? _moisCourt(dateDebut.month) : '---';
    final isFuture =
        dateDebut != null && dateDebut.isAfter(DateTime.now());
    final necessiteAuth = e['necessite_autorisation_parentale'] == true;
    final scope = e['scope']?.toString() ?? 'etablissement';
    final periodeLibelle = e['periode_libelle'] as String?;
    final classeLibelle = e['classe_libelle'] as String?;

    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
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
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // ── Chips méta : portée / période / classe ─
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _ScopeBadge(
                          label: widget.scopeLabel(scope),
                          color: scope == 'classe'
                              ? AppColors.accentTeal
                              : AppColors.accentNavy,
                        ),
                        if (periodeLibelle != null)
                          _ScopeBadge(
                            label: periodeLibelle,
                            color: AppColors.parentPrimary,
                            icon: Icons.schedule_rounded,
                          ),
                        if (classeLibelle != null)
                          _ScopeBadge(
                            label: classeLibelle,
                            color: AppColors.accentOrange,
                            icon: Icons.class_rounded,
                          ),
                        if (isFuture)
                          const _ScopeBadge(
                            label: 'À VENIR',
                            color: AppColors.success,
                            icon: Icons.upcoming_rounded,
                          )
                        else
                          const _ScopeBadge(
                            label: 'PASSÉ',
                            color: AppColors.textMuted,
                            icon: Icons.history_rounded,
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    // ── Date + titre ────────────────────────
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 56,
                          height: 60,
                          decoration: BoxDecoration(
                            gradient: AppGradients.orangeSoft,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: AppColors.accentOrange
                                  .withValues(alpha: 0.25),
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                jour,
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.accentOrange,
                                  letterSpacing: -0.8,
                                  height: 1,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                mois.toUpperCase(),
                                style: const TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1,
                                  color: AppColors.accentOrange,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                e['titre'] ?? 'Événement',
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                ),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                              if (e['description'] != null &&
                                  e['description']
                                      .toString()
                                      .isNotEmpty) ...[
                                const SizedBox(height: 4),
                                Text(
                                  e['description'].toString(),
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                    height: 1.4,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                              const SizedBox(height: 8),
                              if (e['lieu'] != null)
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.place_rounded,
                                      size: 12,
                                      color: AppColors.textMuted,
                                    ),
                                    const SizedBox(width: 4),
                                    Flexible(
                                      child: Text(
                                        e['lieu'].toString(),
                                        style: const TextStyle(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w600,
                                          color: AppColors.textMuted,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  ],
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              if (necessiteAuth && isFuture) ...[
                Container(
                  padding: const EdgeInsets.all(14),
                  margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(
                            Icons.assignment_turned_in_rounded,
                            size: 16,
                            color: AppColors.parentPrimary,
                          ),
                          SizedBox(width: 6),
                          Text(
                            'Autorisation parentale requise',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: AppColors.parentPrimary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      widget.enfantsAsync.when(
                        data: (tousEnfants) {
                          // Filtre : ne garder que les enfants de la classe
                          // concernée (ou tous si l'événement est établissement).
                          final classeEvent =
                              widget.evenement['classe_id'] as String?;
                          final eligibles = classeEvent == null
                              ? tousEnfants
                              : tousEnfants.where((e) {
                                  final c = e['classe'];
                                  return c is Map && c['id'] == classeEvent;
                                }).toList();

                          if (eligibles.isEmpty) {
                            return const Text(
                              'Aucun enfant de votre famille n\'est concerné.',
                              style: TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                                fontStyle: FontStyle.italic,
                              ),
                            );
                          }

                          return Column(
                            children: eligibles.map<Widget>((enfant) {
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: _AutorisationTile(
                                  evenementId:
                                      widget.evenement['id'] as String,
                                  eleveId: enfant['eleve_id'] as String,
                                  eleveNom:
                                      '${enfant['prenom']} ${enfant['nom']}',
                                  onAutoriser: widget.onAutoriser,
                                ),
                              );
                            }).toList(),
                          );
                        },
                        loading: () => const SizedBox.shrink(),
                        error: (_, __) => const SizedBox.shrink(),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  static String _moisCourt(int m) {
    const mois = [
      'janv', 'févr', 'mars', 'avr', 'mai', 'juin',
      'juil', 'août', 'sept', 'oct', 'nov', 'déc',
    ];
    return mois[(m - 1).clamp(0, 11)];
  }
}

class _ScopeBadge extends StatelessWidget {
  final String label;
  final Color color;
  final IconData? icon;
  const _ScopeBadge({
    required this.label,
    required this.color,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 11, color: color),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.4,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  AUTH BUTTON
// ═══════════════════════════════════════════════════════════════════

class _AuthButton extends StatelessWidget {
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _AuthButton({
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptyEvenementsState extends StatelessWidget {
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyEvenementsState({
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
            child: EventSchoolIllustration(size: 180),
          ),
          const SizedBox(height: 24),
          Text(
            hasFilters
                ? 'Aucun résultat pour ces filtres'
                : 'Aucun événement',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              hasFilters
                  ? 'Essayez de modifier ou de réinitialiser les filtres.'
                  : 'Les kermesses, sorties et autres événements apparaîtront ici.',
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










class _AutorisationTile extends ConsumerStatefulWidget {
  final String evenementId;
  final String eleveId;
  final String eleveNom;
  final Future<void> Function(String eleveId, bool autorise) onAutoriser;

  const _AutorisationTile({
    required this.evenementId,
    required this.eleveId,
    required this.eleveNom,
    required this.onAutoriser,
  });

  @override
  ConsumerState<_AutorisationTile> createState() => _AutorisationTileState();
}

class _AutorisationTileState extends ConsumerState<_AutorisationTile> {
  bool _sending = false;

  Future<void> _repondre(bool autorise) async {
    setState(() => _sending = true);
    try {
      await widget.onAutoriser(widget.eleveId, autorise);
      ref.invalidate(autorisationEvenementProvider((
        evenementId: widget.evenementId,
        eleveId: widget.eleveId,
      )));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(autorisationEvenementProvider((
      evenementId: widget.evenementId,
      eleveId: widget.eleveId,
    )));

    final autorise = async.maybeWhen(
      data: (d) => d['autorise'] as bool?,
      orElse: () => null,
    );
    final dejaRepondu = autorise != null;
    final isAutorise = autorise == true;

    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                widget.eleveNom,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            if (dejaRepondu && !_sending)
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: (isAutorise ? AppColors.success : AppColors.danger)
                      .withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      isAutorise
                          ? Icons.check_circle_rounded
                          : Icons.cancel_rounded,
                      size: 12,
                      color: isAutorise
                          ? AppColors.success
                          : AppColors.danger,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      isAutorise ? 'AUTORISÉ' : 'REFUSÉ',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.4,
                        color: isAutorise
                            ? AppColors.success
                            : AppColors.danger,
                      ),
                    ),
                  ],
                ),
              )
            else if (!_sending)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _AuthButton(
                    label: 'Autoriser',
                    color: AppColors.success,
                    onTap: () => _repondre(true),
                  ),
                  const SizedBox(width: 6),
                  _AuthButton(
                    label: 'Refuser',
                    color: AppColors.danger,
                    onTap: () => _repondre(false),
                  ),
                ],
              )
            else
              const SizedBox(
                width: 16, height: 16,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
          ],
        ),
        if (dejaRepondu && !_sending)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () => _repondre(!isAutorise),
                style: TextButton.styleFrom(
                  padding: EdgeInsets.zero,
                  minimumSize: const Size(0, 20),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text(
                  isAutorise ? 'Changer en Refus' : 'Changer en Autorisation',
                  style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.parentPrimary,
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

