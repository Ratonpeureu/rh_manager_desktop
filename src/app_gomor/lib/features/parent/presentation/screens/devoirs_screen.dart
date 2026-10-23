// lib/features/parent/presentation/screens/devoirs_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Devoirs archivés avec filtres dynamiques
// ═══════════════════════════════════════════════════════════════════

class DevoirsScreen extends ConsumerStatefulWidget {
  final String eleveId;
  const DevoirsScreen({super.key, required this.eleveId});

  @override
  ConsumerState<DevoirsScreen> createState() => _DevoirsScreenState();
}

class _DevoirsScreenState extends ConsumerState<DevoirsScreen> {
  DevoirFilter _filter = const DevoirFilter();

  // ── Helpers statut ─────────────────────────────────────
  static Color statutColor(String s) {
    switch (s) {
      case 'rendu':
        return AppColors.success;
      case 'en_retard':
        return AppColors.danger;
      case 'note':
        return AppColors.parentPrimary;
      default:
        return AppColors.warning;
    }
  }

  static IconData statutIcon(String s) {
    switch (s) {
      case 'rendu':
        return Icons.check_circle_rounded;
      case 'en_retard':
        return Icons.warning_rounded;
      case 'note':
        return Icons.grade_rounded;
      default:
        return Icons.pending_actions_rounded;
    }
  }

  static String statutLabel(String s) {
    switch (s) {
      case 'a_faire':
        return 'À faire';
      case 'en_retard':
        return 'En retard';
      case 'rendu':
        return 'Rendu';
      case 'note':
        return 'Noté';
      default:
        return s.replaceAll('_', ' ');
    }
  }

  // ── Setter filtres ─────────────────────────────────────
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

  void _setMatiere(String? id) {
    setState(() =>
        _filter = _filter.copyWith(matiereId: id, clearMatiere: id == null));
  }

  void _setStatut(String? s) {
    setState(() =>
        _filter = _filter.copyWith(statut: s, clearStatut: s == null));
  }

  void _reset() => setState(() => _filter = const DevoirFilter());

  @override
  Widget build(BuildContext context) {
    final filtresAsync =
        ref.watch(devoirsFiltresProvider(widget.eleveId));
    final archivesAsync = ref.watch(
      devoirsArchivesProvider((
        eleveId: widget.eleveId,
        filter: _filter,
      )),
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(devoirsFiltresProvider(widget.eleveId));
          ref.invalidate(devoirsArchivesProvider);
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
                      'Devoirs',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    archivesAsync.maybeWhen(
                      data: (list) {
                        final aFaire = list.where((d) {
                          final s = (d['statut'] ?? '').toString();
                          return s == 'a_faire' || s == 'en_retard';
                        }).length;
                        if (_filter.isEmpty) {
                          return Text(
                            aFaire > 0
                                ? '$aFaire à faire · ${list.length} au total'
                                : '${list.length} devoir${list.length > 1 ? 's' : ''}',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textMuted,
                            ),
                          );
                        }
                        return Text(
                          '${list.length} résultat${list.length > 1 ? 's' : ''}',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textMuted,
                          ),
                        );
                      },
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
                  onMatiere: _setMatiere,
                  onStatut: _setStatut,
                  onReset: _reset,
                  statutColor: statutColor,
                  statutLabel: statutLabel,
                ),
              ),
            ),

            // ── CONTENU ────────────────────────────────────
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 100),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(devoirsArchivesProvider),
                ),
              ),
              data: (devoirs) {
                if (devoirs.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyDevoirsState(
                      hasFilters: !_filter.isEmpty,
                      onReset: _reset,
                    ),
                  );
                }

                // Groupe : Année → Matière
                final grouped = _groupByAnneeThenMatiere(devoirs);

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      _DevoirsHero(
                        list: devoirs,
                        filter: _filter,
                      ),
                      for (final anneeEntry in grouped.entries) ...[
                        _YearSeparator(
                          label: anneeEntry.key ?? 'Année inconnue',
                          count: anneeEntry.value.values.fold(0, (s, m) => s + m.length),
                        ),
                        for (final matiereEntry
                            in anneeEntry.value.entries) ...[
                          _MatiereSeparator(
                            label: matiereEntry.key,
                            count: matiereEntry.value.length,
                          ),
                          for (int i = 0;
                              i < matiereEntry.value.length;
                              i++)
                            Padding(
                              padding: EdgeInsets.only(
                                bottom: i < matiereEntry.value.length - 1
                                    ? 10
                                    : 4,
                              ),
                              child: _DevoirCard(
                                devoir: matiereEntry.value[i],
                                index: i,
                                statutColor: statutColor,
                                statutIcon: statutIcon,
                                statutLabel: statutLabel,
                                onTap: () => _openDevoirDetail(
                                    context, matiereEntry.value[i]),
                              ),
                            ),
                        ],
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

  // ── Groupement : Année → Matière ───────────────────────
  Map<String?, Map<String, List<dynamic>>> _groupByAnneeThenMatiere(
      List<dynamic> list) {
    final map = <String?, Map<String, List<dynamic>>>{};
    for (final d in list) {
      final annee = d['annee_scolaire_libelle'] as String?;
      final matiere = (d['matiere'] ?? 'Sans matière').toString();
      map.putIfAbsent(annee, () => {});
      map[annee]!.putIfAbsent(matiere, () => []);
      map[annee]![matiere]!.add(d);
    }
    return map;
  }

  // ── Bottom sheet détail ────────────────────────────────
  void _openDevoirDetail(BuildContext context, Map<String, dynamic> d) {
    final statut = (d['statut'] ?? '').toString();
    final accent = statutColor(statut);
    final icon = statutIcon(statut);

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
        minChildSize: 0.35,
        expand: false,
        builder: (_, scrollCtrl) => _DevoirDetailSheet(
          devoir: d,
          controller: scrollCtrl,
          accent: accent,
          icon: icon,
          statutLabel: statutLabel(statut),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final DevoirFilter filter;
  final ValueChanged<String?> onAnnee;
  final ValueChanged<String?> onPeriode;
  final ValueChanged<String?> onMatiere;
  final ValueChanged<String?> onStatut;
  final VoidCallback onReset;
  final Color Function(String) statutColor;
  final String Function(String) statutLabel;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onAnnee,
    required this.onPeriode,
    required this.onMatiere,
    required this.onStatut,
    required this.onReset,
    required this.statutColor,
    required this.statutLabel,
  });

  @override
  Widget build(BuildContext context) {
    final annees = (filtres['annees'] as List?) ?? [];
    final periodes = (filtres['periodes'] as List?) ?? [];
    final matieres = (filtres['matieres'] as List?) ?? [];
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
          // ── Matières (mise en avant, historique) ───────
          if (matieres.length > 1)
            _FilterRow(
              label: 'Matière',
              icon: Icons.menu_book_rounded,
              chips: [
                _ChipData(
                  label: 'Toutes',
                  active: filter.matiereId == null,
                  onTap: () => onMatiere(null),
                ),
                for (final m in matieres)
                  _ChipData(
                    label: (m as Map)['libelle']?.toString() ?? '—',
                    active: filter.matiereId == m['id'],
                    onTap: () => onMatiere(m['id']),
                    accent: AppColors.accentPurple,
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
                    label: statutLabel(s as String),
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
//  HERO DEVOIRS — pattern adaptatif complet
// ═══════════════════════════════════════════════════════════════════

class _DevoirsHero extends StatelessWidget {
  final List<dynamic> list;
  final DevoirFilter filter;
  const _DevoirsHero({required this.list, required this.filter});

  @override
  Widget build(BuildContext context) {
    // ── 1. Agrégation des statuts ─────────────────────────
    int aFaire = 0;
    int enRetard = 0;
    int rendus = 0;
    int notes = 0;

    for (final d in list) {
      final s = (d['statut'] ?? '').toString();
      switch (s) {
        case 'a_faire':
          aFaire++;
          break;
        case 'en_retard':
          enRetard++;
          break;
        case 'rendu':
          rendus++;
          break;
        case 'note':
          notes++;
          break;
      }
    }

    final total = list.length;
    final traites = rendus + notes;
    final enAttente = aFaire + enRetard;
    final progress = total == 0 ? 0.0 : traites / total;

    // ── 2. Choix du gradient selon le pire cas ────────────
    // Rose   : devoirs en retard (deadline dépassée)
    // Orange : devoirs à faire (action requise)
    // Vert   : tout rendu / noté
    // Violet : aucune donnée
    final Gradient gradient;
    if (total == 0) {
      gradient = AppGradients.parentHero;
    } else if (enRetard > 0) {
      gradient = AppGradients.pink;
    } else if (aFaire > 0) {
      gradient = AppGradients.orange;
    } else {
      gradient = AppGradients.green;
    }

    // ── 3. Label + icône selon le contexte ─────────────────
    final String statutLabel;
    final IconData statutIcon;

    if (total == 0) {
      statutLabel = 'AUCUN DEVOIR';
      statutIcon = Icons.assignment_outlined;
    } else if (enRetard > 0) {
      statutLabel = 'EN RETARD';
      statutIcon = Icons.warning_amber_rounded;
    } else if (aFaire > 0) {
      statutLabel = 'À FAIRE';
      statutIcon = Icons.pending_actions_rounded;
    } else {
      statutLabel = 'TOUT EST RENDU';
      statutIcon = Icons.check_circle_rounded;
    }

    // ── 4. KPI central ─────────────────────────────────────
    final bool allOk = enAttente == 0;
    final int kpiValue = allOk ? traites : enAttente;
    final String kpiLabel = allOk
        ? 'DEVOIRS TRAITÉS'
        : 'EN ATTENTE';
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
            // ── Décor : 2 cercles flous ───────────────────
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

                      // Texte : statut + sous-titre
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
                                  ? 'Mes devoirs'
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
                                        : enRetard > 0
                                            ? Icons.alarm_rounded
                                            : Icons.timer_rounded,
                                    color: Colors.white
                                        .withValues(alpha: 0.85),
                                    size: 11,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      allOk
                                          ? 'Aucun devoir en attente'
                                          : enRetard > 0
                                              ? '$enRetard devoir${enRetard > 1 ? 's' : ''} en retard'
                                              : '$aFaire devoir${aFaire > 1 ? 's' : ''} à rendre',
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
                          child: YoungGirlWBookIllustration(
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
                            // Pill % traité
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
                      if (aFaire > 0)
                        _HeroPill(
                          icon: Icons.pending_actions_rounded,
                          label: 'À faire',
                          value: '$aFaire',
                        ),
                      if (enRetard > 0)
                        _HeroPill(
                          icon: Icons.warning_amber_rounded,
                          label: 'En retard',
                          value: '$enRetard',
                        ),
                      if (rendus > 0)
                        _HeroPill(
                          icon: Icons.check_circle_rounded,
                          label: 'Rendus',
                          value: '$rendus',
                        ),
                      if (notes > 0)
                        _HeroPill(
                          icon: Icons.grade_rounded,
                          label: 'Notés',
                          value: '$notes',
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
      padding: const EdgeInsets.fromLTRB(2, 20, 2, 8),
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
//  SÉPARATEUR MATIÈRE — historique par matière
// ═══════════════════════════════════════════════════════════════════

class _MatiereSeparator extends StatelessWidget {
  final String label;
  final int count;
  const _MatiereSeparator({required this.label, required this.count});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 12, 2, 8),
      child: Row(
        children: [
          Container(
            width: 22,
            height: 22,
            decoration: BoxDecoration(
              gradient: AppGradients.purpleSoft,
              borderRadius: BorderRadius.circular(6),
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.menu_book_rounded,
              size: 12,
              color: AppColors.parentPrimary,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.2,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          Text(
            '$count devoir${count > 1 ? 's' : ''}',
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CARTE DEVOIR
// ═══════════════════════════════════════════════════════════════════

class _DevoirCard extends StatefulWidget {
  final Map<String, dynamic> devoir;
  final int index;
  final Color Function(String) statutColor;
  final IconData Function(String) statutIcon;
  final String Function(String) statutLabel;
  final VoidCallback onTap;

  const _DevoirCard({
    required this.devoir,
    required this.index,
    required this.statutColor,
    required this.statutIcon,
    required this.statutLabel,
    required this.onTap,
  });

  @override
  State<_DevoirCard> createState() => _DevoirCardState();
}

class _DevoirCardState extends State<_DevoirCard>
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

    Future.delayed(Duration(milliseconds: 60 * widget.index), () {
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
    final d = widget.devoir;
    final statut = (d['statut'] ?? '').toString();
    final accent = widget.statutColor(statut);
    final icon = widget.statutIcon(statut);
    final periodeLibelle = d['periode_libelle'] as String?;
    final hasNote = d['note'] != null;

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
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(AppRadius.xl),
                border: Border.all(color: AppColors.divider),
                boxShadow: AppShadows.soft,
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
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
                          d['titre'] ?? 'Devoir',
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 10,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            _MiniMeta(
                              icon: Icons.event_rounded,
                              label:
                                  'Limite ${Formatters.date(d['date_limite'])}',
                            ),
                            if (periodeLibelle != null)
                              _MiniMeta(
                                icon: Icons.schedule_rounded,
                                label: periodeLibelle,
                              ),
                            if (hasNote)
                              _MiniMeta(
                                icon: Icons.grade_rounded,
                                label: '${d['note']}/20',
                                color: AppColors.parentPrimary,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 6),
                  GomorBadge(
                    label: widget.statutLabel(statut).toUpperCase(),
                    color: accent,
                    icon: icon,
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

class _MiniMeta extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color? color;
  const _MiniMeta({required this.icon, required this.label, this.color});

  @override
  Widget build(BuildContext context) {
    final c = color ?? AppColors.textMuted;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 11, color: c),
        const SizedBox(width: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: c,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL BOTTOM SHEET
// ═══════════════════════════════════════════════════════════════════

class _DevoirDetailSheet extends StatelessWidget {
  final Map<String, dynamic> devoir;
  final ScrollController controller;
  final Color accent;
  final IconData icon;
  final String statutLabel;

  const _DevoirDetailSheet({
    required this.devoir,
    required this.controller,
    required this.accent,
    required this.icon,
    required this.statutLabel,
  });

  @override
  Widget build(BuildContext context) {
    final d = devoir;
    final periodeLibelle = d['periode_libelle'] as String?;
    final anneeLibelle = d['annee_scolaire_libelle'] as String?;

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
                      d['titre'] ?? 'Devoir',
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
                        if (d['matiere'] != null) d['matiere'],
                        if (anneeLibelle != null) anneeLibelle,
                        if (periodeLibelle != null) periodeLibelle,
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
              GomorBadge(
                label: statutLabel.toUpperCase(),
                color: accent,
                icon: icon,
              ),
            ],
          ),
        ),
        const Divider(height: 1, color: AppColors.divider),
        Expanded(
          child: ListView(
            controller: controller,
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            children: [
              Row(
                children: [
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.calendar_today_rounded,
                      label: 'Donné le',
                      value: Formatters.date(d['date_donnee']),
                      color: AppColors.parentPrimary,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.event_rounded,
                      label: 'À rendre le',
                      value: Formatters.date(d['date_limite']),
                      color: AppColors.accentOrange,
                    ),
                  ),
                ],
              ),

              if (d['note'] != null) ...[
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: _InfoBlock(
                        icon: Icons.grade_rounded,
                        label: 'Note obtenue',
                        value: '${d['note']}/20',
                        color: AppColors.success,
                      ),
                    ),
                    if (d['coefficient'] != null) ...[
                      const SizedBox(width: 10),
                      Expanded(
                        child: _InfoBlock(
                          icon: Icons.balance_rounded,
                          label: 'Coefficient',
                          value: '${d['coefficient']}',
                          color: AppColors.parentPrimary,
                        ),
                      ),
                    ],
                  ],
                ),
              ],

              if (d['consignes'] != null &&
                  d['consignes'].toString().trim().isNotEmpty) ...[
                const SizedBox(height: 22),
                const _SectionLabel(label: 'Consignes'),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Text(
                    d['consignes'].toString(),
                    style: const TextStyle(
                      fontSize: 13.5,
                      height: 1.5,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
              ],

              if (d['appreciation'] != null &&
                  d['appreciation'].toString().isNotEmpty) ...[
                const SizedBox(height: 22),
                const _SectionLabel(label: 'Appréciation'),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.tealSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.format_quote_rounded,
                          color: AppColors.teacherPrimary, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          d['appreciation'].toString(),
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

class _InfoBlock extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color color;

  const _InfoBlock({
    required this.icon,
    required this.label,
    required this.value,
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
              Icon(icon, size: 13, color: color),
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
              fontSize: 13.5,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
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

class _EmptyDevoirsState extends StatelessWidget {
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyDevoirsState({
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
            child: YoungGirlWBookIllustration(size: 180),
          ),
          const SizedBox(height: 24),
          Text(
            hasFilters
                ? 'Aucun devoir pour ces filtres'
                : 'Aucun devoir',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              hasFilters
                  ? 'Essayez de modifier ou de réinitialiser les filtres.'
                  : 'Les devoirs assignés par les enseignants apparaîtront ici.',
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