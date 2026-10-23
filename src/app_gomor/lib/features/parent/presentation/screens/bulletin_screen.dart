// lib/features/parent/presentation/screens/bulletin_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:open_filex/open_filex.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN PRINCIPAL — Bulletins archivés avec filtres dynamiques
// ═══════════════════════════════════════════════════════════════════

class BulletinScreen extends ConsumerStatefulWidget {
  final String eleveId;
  const BulletinScreen({super.key, required this.eleveId});

  @override
  ConsumerState<BulletinScreen> createState() => _BulletinScreenState();
}

class _BulletinScreenState extends ConsumerState<BulletinScreen> {
  BulletinFilter _filter = const BulletinFilter();

  void _setAnnee(String? id) {
    setState(() {
      _filter = _filter.copyWith(
        anneeScolaireId: id,
        clearAnnee: id == null,
        clearPeriode: true, // reset période si on change d'année
      );
    });
  }

  void _setPeriode(String? id) {
    setState(() {
      _filter =
          _filter.copyWith(periodeId: id, clearPeriode: id == null);
    });
  }

  void _setClasse(String? id) {
    setState(() {
      _filter = _filter.copyWith(classeId: id, clearClasse: id == null);
    });
  }

  void _resetFilters() {
    setState(() => _filter = const BulletinFilter());
  }

  @override
  Widget build(BuildContext context) {
    final filtresAsync = ref.watch(bulletinsFiltresProvider(widget.eleveId));
    final archivesAsync = ref.watch(
      bulletinsArchivesProvider((
        eleveId: widget.eleveId,
        filter: _filter,
      )),
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(bulletinsFiltresProvider(widget.eleveId));
          ref.invalidate(bulletinsArchivesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ═══════════════════════════════════════════════
            //  HEADER
            // ═══════════════════════════════════════════════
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
                title: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Bulletins',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    archivesAsync.maybeWhen(
                      data: (list) => Text(
                        '${list.length} bulletin${list.length > 1 ? 's' : ''} '
                        '${_filter.isEmpty ? 'au total' : 'trouvé${list.length > 1 ? 's' : ''}'}',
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

            // ═══════════════════════════════════════════════
            //  FILTRES DYNAMIQUES
            // ═══════════════════════════════════════════════
            SliverToBoxAdapter(
              child: filtresAsync.when(
                loading: () => const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: _FilterBarSkeleton(),
                ),
                error: (_, __) => const SizedBox.shrink(),
                data: (filtres) => _FilterBar(
                  filtres: filtres,
                  filter: _filter,
                  onAnnee: _setAnnee,
                  onPeriode: _setPeriode,
                  onClasse: _setClasse,
                  onReset: _resetFilters,
                ),
              ),
            ),

            // ═══════════════════════════════════════════════
            //  CONTENU
            // ═══════════════════════════════════════════════
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 190),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(
                    bulletinsArchivesProvider,
                  ),
                ),
              ),
              data: (bulletins) {
                if (bulletins.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyBulletinState(
                      hasFilters: !_filter.isEmpty,
                      onReset: _resetFilters,
                    ),
                  );
                }

                // Groupe par année scolaire
                final grouped = _groupByAnnee(bulletins);

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── Hero résumé illustré ────────────────
                      _BulletinHero(
                        bulletins: bulletins,
                        filter: _filter,
                      ),

                      // ── Timeline groupée par année ──────────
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
                            child: _BulletinCard(
                              bulletin: entry.value[i],
                              index: i,
                              showAnnee: false,
                              onTap: () => _openBulletinDetail(
                                context,
                                entry.value[i],
                              ),
                              onDownload: () =>
                                  _downloadPdf(context, entry.value[i]),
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

  // ── Groupement par année ──────────────────────────────────
  Map<String?, List<dynamic>> _groupByAnnee(List<dynamic> bulletins) {
    final map = <String?, List<dynamic>>{};
    for (final b in bulletins) {
      final key = b['annee_scolaire_libelle'] as String?;
      map.putIfAbsent(key, () => []).add(b);
    }
    return map;
  }

  // ── Actions ───────────────────────────────────────────────
    Future<void> _downloadPdf(
      BuildContext context, Map<String, dynamic> b) async {
    final bulletinId = b['id'] as String?;
    if (bulletinId == null) {
      showGomorSnack(context, 'Bulletin introuvable', error: true);
      return;
    }
    final periode = (b['periode_libelle'] ?? 'bulletin')
        .toString()
        .replaceAll(' ', '_');
    try {
      final repo = ref.read(parentRepositoryProvider);
      final path = await repo.downloadBulletinPdfToTemp(
        eleveId: widget.eleveId,
        bulletinId: bulletinId,
        filename: 'bulletin_$periode.pdf',
      );
      await OpenFilex.open(path);
    } catch (e) {
      if (context.mounted) {
        showGomorSnack(context, 'Erreur : ${e.toString()}', error: true);
      }
    }
  }

  void _openBulletinDetail(BuildContext context, Map<String, dynamic> b) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.75,
        maxChildSize: 0.95,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => _BulletinDetailSheet(
          bulletin: b,
          controller: scrollCtrl,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR — pilules horizontales
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final BulletinFilter filter;
  final ValueChanged<String?> onAnnee;
  final ValueChanged<String?> onPeriode;
  final ValueChanged<String?> onClasse;
  final VoidCallback onReset;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onAnnee,
    required this.onPeriode,
    required this.onClasse,
    required this.onReset,
  });

  @override
  Widget build(BuildContext context) {
    final annees = (filtres['annees'] as List?) ?? [];
    final periodes = (filtres['periodes'] as List?) ?? [];
    final classes = (filtres['classes'] as List?) ?? [];

    // Ne garde que les périodes de l'année sélectionnée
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
          // ── Années scolaires ────────────────────────────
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

          // ── Périodes ────────────────────────────────────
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

          // ── Classes ─────────────────────────────────────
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
                  ),
              ],
            ),

          // ── Reset ───────────────────────────────────────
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
  _ChipData({
    required this.label,
    required this.active,
    required this.onTap,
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
            itemBuilder: (_, i) {
              final c = chips[i];
              return _ModernChip(
                label: c.label,
                active: c.active,
                onTap: c.onTap,
              );
            },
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
  const _ModernChip({
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        gradient: active ? AppGradients.parentHero : null,
        color: active ? null : Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(
          color: active ? Colors.transparent : AppColors.divider,
        ),
        boxShadow: active ? AppShadows.colored(AppColors.parentPrimary) : null,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.pill),
          onTap: onTap,
          child: Padding(
            padding:
                const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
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

class _FilterBarSkeleton extends StatelessWidget {
  const _FilterBarSkeleton();
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          margin: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          height: 14,
          width: 80,
          decoration: BoxDecoration(
            color: AppColors.divider,
            borderRadius: BorderRadius.circular(8),
          ),
        ),
        SizedBox(
          height: 38,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: 4,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, __) => Container(
              width: 90,
              decoration: BoxDecoration(
                color: AppColors.divider,
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO — résumé illustré dynamique
// ═══════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════
//  HERO BULLETIN — pattern adaptatif (identique au _ChildHeroCard)
// ═══════════════════════════════════════════════════════════════════

class _BulletinHero extends StatelessWidget {
  final List<dynamic> bulletins;
  final BulletinFilter filter;
  const _BulletinHero({required this.bulletins, required this.filter});

  @override
  Widget build(BuildContext context) {
    // ── 1. Calcul des KPIs ────────────────────────────────
    final moyennes = bulletins
        .map((b) => b['moyenne_generale'])
        .where((m) => m != null)
        .map((m) => (m as num).toDouble())
        .toList();

    final moyenneGenerale = moyennes.isEmpty
        ? 0.0
        : moyennes.reduce((a, b) => a + b) / moyennes.length;

    final meilleureMoyenne =
        moyennes.isEmpty ? 0.0 : moyennes.reduce((a, b) => a > b ? a : b);

    final plusFaibleMoyenne =
        moyennes.isEmpty ? 0.0 : moyennes.reduce((a, b) => a < b ? a : b);

    // Progression : compare la première et la dernière période publiée
    // (dans l'ordre chronologique) pour détecter la tendance.
    final bulletinsChrono = [...bulletins];
    bulletinsChrono.sort((a, b) {
      final oa = (a['periode_ordre'] as int?) ?? 0;
      final ob = (b['periode_ordre'] as int?) ?? 0;
      return oa.compareTo(ob);
    });
    final premiereMoy = bulletinsChrono.isNotEmpty
        ? (bulletinsChrono.first['moyenne_generale'] as num?)?.toDouble()
        : null;
    final derniereMoy = bulletinsChrono.isNotEmpty
        ? (bulletinsChrono.last['moyenne_generale'] as num?)?.toDouble()
        : null;
    final double? evolution = (premiereMoy != null && derniereMoy != null)
        ? derniereMoy - premiereMoy
        : null;

    final nbAnnees = bulletins
        .map((b) => b['annee_scolaire_id'])
        .where((a) => a != null)
        .toSet()
        .length;

    final nbPeriodes = bulletins
        .map((b) => b['periode_id'])
        .where((p) => p != null)
        .toSet()
        .length;

    // Meilleur rang (le plus petit chiffre = meilleure position)
    final rangs = bulletins
        .map((b) => b['rang_classe'])
        .where((r) => r != null)
        .map((r) => (r as num).toInt())
        .toList();
    final meilleurRang = rangs.isEmpty
        ? null
        : rangs.reduce((a, b) => a < b ? a : b);

    // ── 2. Choix du gradient adaptatif ────────────────────
    // Vert : moyenne >= 14 (félicitations)
    // Orange : moyenne >= 10 (passable/AB)
    // Rose : moyenne < 10 (avertissement)
    // Violet (neutre) : aucune donnée
    final Gradient gradient;
    if (moyennes.isEmpty) {
      gradient = AppGradients.parentHero;
    } else if (moyenneGenerale >= 14) {
      gradient = AppGradients.green;
    } else if (moyenneGenerale >= 10) {
      gradient = AppGradients.orange;
    } else {
      gradient = AppGradients.pink;
    }

    // ── 3. Label contextuel selon la moyenne ──────────────
    final String statutLabel;
    final IconData statutIcon;
    if (moyennes.isEmpty) {
      statutLabel = 'AUCUN BULLETIN';
      statutIcon = Icons.description_outlined;
    } else if (moyenneGenerale >= 16) {
      statutLabel = 'FÉLICITATIONS';
      statutIcon = Icons.workspace_premium_rounded;
    } else if (moyenneGenerale >= 14) {
      statutLabel = 'TABLEAU D\'HONNEUR';
      statutIcon = Icons.emoji_events_rounded;
    } else if (moyenneGenerale >= 12) {
      statutLabel = 'ENCOURAGEMENTS';
      statutIcon = Icons.trending_up_rounded;
    } else if (moyenneGenerale >= 10) {
      statutLabel = 'PASSABLE';
      statutIcon = Icons.check_circle_rounded;
    } else {
      statutLabel = 'AVERTISSEMENT';
      statutIcon = Icons.warning_amber_rounded;
    }

    // Label de la 2e pill contextuelle (Années ou Périodes)
    final String scopeLabel = nbAnnees > 1
        ? '$nbAnnees année${nbAnnees > 1 ? 's' : ''}'
        : '$nbPeriodes période${nbPeriodes > 1 ? 's' : ''}';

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
            // ── Décor : 2 cercles flous en arrière-plan ────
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
                                  ? 'Moyenne générale'
                                  : 'Moyenne filtrée',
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
                            if (evolution != null) ...[
                              const SizedBox(height: 3),
                              Row(
                                children: [
                                  Icon(
                                    evolution >= 0
                                        ? Icons.trending_up_rounded
                                        : Icons.trending_down_rounded,
                                    color: Colors.white
                                        .withValues(alpha: 0.85),
                                    size: 11,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      evolution >= 0
                                          ? '+${evolution.toStringAsFixed(1)} pt depuis le début'
                                          : '${evolution.toStringAsFixed(1)} pt depuis le début',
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
                          child: TrophyIllustration(size: 72, animated: true),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // ═══════════════════════════════════════
                  //  LIGNE 2 : KPI central + action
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
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'MOYENNE ACTUELLE',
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
                                      value: moyenneGenerale,
                                      suffix: '',
                                      decimals: 2,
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
                                    Padding(
                                      padding: const EdgeInsets.only(
                                          bottom: 3, left: 3),
                                      child: Text(
                                        '/20',
                                        style: TextStyle(
                                          color: Colors.white
                                              .withValues(alpha: 0.75),
                                          fontSize: 13,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        // Action : scroll vers la liste (ou rien si tu préfères)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color:
                                Colors.white.withValues(alpha: 0.2),
                            borderRadius:
                                BorderRadius.circular(AppRadius.pill),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                '${bulletins.length} bulletin'
                                '${bulletins.length > 1 ? 's' : ''}',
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
                  ),

                  const SizedBox(height: 12),

                  // ═══════════════════════════════════════
                  //  LIGNE 3 : stats secondaires
                  // ═══════════════════════════════════════
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _HeroPill(
                        icon: Icons.emoji_events_rounded,
                        label: 'Meilleure',
                        value: meilleureMoyenne.toStringAsFixed(1),
                      ),
                      if (moyennes.length > 1)
                        _HeroPill(
                          icon: Icons.arrow_downward_rounded,
                          label: 'Plus faible',
                          value: plusFaibleMoyenne.toStringAsFixed(1),
                        ),
                      if (meilleurRang != null)
                        _HeroPill(
                          icon: Icons.leaderboard_rounded,
                          label: 'Meilleur rang',
                          value: '$meilleurRang',
                        ),
                      _HeroPill(
                        icon: Icons.calendar_month_rounded,
                        label: nbAnnees > 1 ? 'Années' : 'Périodes',
                        value: scopeLabel.split(' ').first,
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
//  PILL STAT — petite pastille translucide pour stats secondaires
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


class _MiniStat extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _MiniStat({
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
//  SÉPARATEUR ANNÉE — Timeline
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
//  CARTE BULLETIN — période + classe + stats + progress
// ═══════════════════════════════════════════════════════════════════

class _BulletinCard extends StatefulWidget {
  final Map<String, dynamic> bulletin;
  final int index;
  final VoidCallback onTap;
  final VoidCallback onDownload;
  final bool showAnnee;

  const _BulletinCard({
    required this.bulletin,
    required this.index,
    required this.onTap,
    required this.onDownload,
    this.showAnnee = false,
  });

  @override
  State<_BulletinCard> createState() => _BulletinCardState();
}

class _BulletinCardState extends State<_BulletinCard>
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
    final b = widget.bulletin;
    final moyenne = b['moyenne_generale'] != null
        ? (b['moyenne_generale'] as num).toDouble()
        : null;
    final rang = b['rang_classe'];
    final effectif = b['effectif_classe'];
    final mention = b['mention'] as String?;
    final pdfUrl = b['pdf_url'] as String?;
    final periodeLibelle = b['periode_libelle'] as String?;
    final classeLibelle = b['classe_libelle'] as String?;
    final anneeLibelle = b['annee_scolaire_libelle'] as String?;

    final accent = moyenne != null && moyenne >= 14
        ? AppColors.success
        : moyenne != null && moyenne >= 10
            ? AppColors.accentOrange
            : moyenne != null
                ? AppColors.danger
                : AppColors.textMuted;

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
                  // ── Bandeau haut ──────────────────────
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
                          child: Icon(
                            Icons.description_rounded,
                            color: accent,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                periodeLibelle ?? 'Période',
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Wrap(
                                spacing: 6,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  if (classeLibelle != null)
                                    _MetaTag(
                                      icon: Icons.class_rounded,
                                      label: classeLibelle,
                                    ),
                                  if (widget.showAnnee &&
                                      anneeLibelle != null)
                                    _MetaTag(
                                      icon: Icons.calendar_today_rounded,
                                      label: anneeLibelle,
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        if (mention != null && mention.isNotEmpty)
                          GomorBadge(
                            label: mention.toUpperCase(),
                            color: accent,
                            icon: Icons.workspace_premium_rounded,
                            gradient: true,
                          ),
                      ],
                    ),
                  ),

                  // ── Stats ──────────────────────────────
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: _StatBox(
                                label: 'Moyenne',
                                value: moyenne != null
                                    ? moyenne.toStringAsFixed(2)
                                    : '—',
                                suffix: '/20',
                                icon: Icons.grade_rounded,
                                color: accent,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _StatBox(
                                label: 'Rang',
                                value: rang != null ? '$rang' : '—',
                                suffix: effectif != null
                                    ? '/$effectif'
                                    : '',
                                icon: Icons.leaderboard_rounded,
                                color: AppColors.parentPrimary,
                              ),
                            ),
                          ],
                        ),
                        if (moyenne != null) ...[
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Text(
                                'Progression',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.textSecondary
                                      .withValues(alpha: 0.9),
                                ),
                              ),
                              const Spacer(),
                              Text(
                                '${((moyenne / 20) * 100).round()}%',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: accent,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          GomorProgressBar(
                            value: moyenne / 20,
                            color: accent,
                            height: 7,
                          ),
                        ],
                      ],
                    ),
                  ),

                  // ── Actions ────────────────────────────
                  if (pdfUrl != null && pdfUrl.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      child: SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: widget.onDownload,
                          icon:
                              const Icon(Icons.download_rounded, size: 16),
                          label: const Text('Télécharger le PDF'),
                        ),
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

// ═══════════════════════════════════════════════════════════════════
//  STAT BOX
// ═══════════════════════════════════════════════════════════════════

class _StatBox extends StatelessWidget {
  final String label;
  final String value;
  final String suffix;
  final IconData icon;
  final Color color;

  const _StatBox({
    required this.label,
    required this.value,
    required this.suffix,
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
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Flexible(
                child: Text(
                  value,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.8,
                    height: 1,
                  ),
                ),
              ),
              if (suffix.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: 2, left: 2),
                  child: Text(
                    suffix,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textMuted,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL DU BULLETIN
// ═══════════════════════════════════════════════════════════════════

class _BulletinDetailSheet extends StatelessWidget {
  final Map<String, dynamic> bulletin;
  final ScrollController controller;

  const _BulletinDetailSheet({
    required this.bulletin,
    required this.controller,
  });

  @override
  Widget build(BuildContext context) {
    final b = bulletin;
    final matieres = (b['detail_matieres'] as List?) ?? [];
    final appreciation = b['appreciation_generale'] as String?;
    final mention = b['mention'] as String?;
    final moyenne = b['moyenne_generale'] != null
        ? (b['moyenne_generale'] as num).toDouble()
        : null;
    final periodeLibelle = b['periode_libelle'] as String?;
    final classeLibelle = b['classe_libelle'] as String?;
    final anneeLibelle = b['annee_scolaire_libelle'] as String?;

    final accent = moyenne != null && moyenne >= 14
        ? AppColors.success
        : moyenne != null && moyenne >= 10
            ? AppColors.accentOrange
            : moyenne != null
                ? AppColors.danger
                : AppColors.textMuted;

    return Column(
      children: [
        const _SheetHandle(),

        // ── En-tête ──────────────────────────────────────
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
                child: Icon(
                  Icons.description_rounded,
                  color: accent,
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      periodeLibelle ?? 'Bulletin',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    Text(
                      [
                        if (anneeLibelle != null) anneeLibelle,
                        if (classeLibelle != null) classeLibelle,
                        if (mention != null && mention.isNotEmpty) mention,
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

        // ── Contenu scrollable ───────────────────────────
        Expanded(
          child: ListView(
            controller: controller,
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
            children: [
              Row(
                children: [
                  Expanded(
                    child: _StatBox(
                      label: 'Moyenne',
                      value: moyenne != null
                          ? moyenne.toStringAsFixed(2)
                          : '—',
                      suffix: '/20',
                      icon: Icons.grade_rounded,
                      color: accent,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _StatBox(
                      label: 'Rang',
                      value: '${b['rang_classe'] ?? '—'}',
                      suffix: b['effectif_classe'] != null
                          ? '/${b['effectif_classe']}'
                          : '',
                      icon: Icons.leaderboard_rounded,
                      color: AppColors.parentPrimary,
                    ),
                  ),
                ],
              ),

              if (appreciation != null && appreciation.isNotEmpty) ...[
                const SizedBox(height: 18),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        Icons.format_quote_rounded,
                        color: AppColors.parentPrimary,
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          appreciation,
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

              if (matieres.isNotEmpty) ...[
                const SizedBox(height: 20),
                Row(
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
                    const Text(
                      'Détail par matière',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                ...matieres.asMap().entries.map((entry) {
                  final m = entry.value as Map<String, dynamic>;
                  return Padding(
                    padding: EdgeInsets.only(
                      bottom: entry.key < matieres.length - 1 ? 10 : 0,
                    ),
                    child: _MatiereTile(matiere: m),
                  );
                }),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  MATIÈRE
// ═══════════════════════════════════════════════════════════════════

class _MatiereTile extends StatelessWidget {
  final Map<String, dynamic> matiere;
  const _MatiereTile({required this.matiere});

  @override
  Widget build(BuildContext context) {
    final moyenne = matiere['moyenne'] != null
        ? (matiere['moyenne'] as num).toDouble()
        : null;
    final coefficient = (matiere['coefficient'] as num?)?.toDouble() ?? 1;
    final appreciation = matiere['appreciation'] as String?;

    final accent = moyenne != null && moyenne >= 14
        ? AppColors.success
        : moyenne != null && moyenne >= 10
            ? AppColors.accentOrange
            : moyenne != null
                ? AppColors.danger
                : AppColors.textMuted;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  matiere['matiere'] ?? '—',
                  style: const TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
              if (moyenne != null)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: accent.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                  ),
                  child: Text(
                    '${moyenne.toStringAsFixed(2)}/20',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: accent,
                    ),
                  ),
                )
              else
                const GomorBadge(
                  label: 'NON NOTÉ',
                  color: AppColors.textMuted,
                ),
            ],
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              const Icon(
                Icons.balance_rounded,
                size: 11,
                color: AppColors.textMuted,
              ),
              const SizedBox(width: 4),
              Text(
                'Coef. ${coefficient.toStringAsFixed(coefficient % 1 == 0 ? 0 : 1)}',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          if (appreciation != null && appreciation.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              appreciation,
              style: const TextStyle(
                fontSize: 11.5,
                color: AppColors.textSecondary,
                fontStyle: FontStyle.italic,
                height: 1.4,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptyBulletinState extends StatelessWidget {
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyBulletinState({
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
            child: BulletinNotesIllustration(size: 180),
          ),
          const SizedBox(height: 24),
          Text(
            hasFilters
                ? 'Aucun bulletin pour ces filtres'
                : 'Aucun bulletin publié',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              hasFilters
                  ? 'Essayez de modifier ou de réinitialiser les filtres.'
                  : 'Les bulletins apparaîtront ici dès que l\'établissement les aura publiés.',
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