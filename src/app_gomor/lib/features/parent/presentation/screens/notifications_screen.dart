// lib/features/parent/presentation/screens/notifications_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Notifications archivables et animées
// ═══════════════════════════════════════════════════════════════════

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  NotifFilter _filter = const NotifFilter(statut: 'non_lues');

  // ── Helpers ────────────────────────────────────────────
  static IconData typeIcon(String t) {
    switch (t) {
      case 'absence':
        return Icons.event_busy_rounded;
      case 'retard':
        return Icons.schedule_rounded;
      case 'impaye':
        return Icons.payments_rounded;
      case 'bulletin_disponible':
        return Icons.description_rounded;
      case 'sanction':
        return Icons.gavel_rounded;
      case 'urgence_sante':
        return Icons.emergency_rounded;
      default:
        return Icons.notifications_rounded;
    }
  }

  static Color typeColor(String t) {
    switch (t) {
      case 'impaye':
      case 'urgence_sante':
      case 'sanction':
        return AppColors.danger;
      case 'retard':
        return AppColors.warning;
      case 'bulletin_disponible':
        return AppColors.parentPrimary;
      case 'absence':
        return AppColors.accentOrange;
      default:
        return AppColors.parentPrimary;
    }
  }

  static String typeLabel(String t) {
    switch (t) {
      case 'absence':
        return 'Absence';
      case 'retard':
        return 'Retard';
      case 'impaye':
        return 'Impayé';
      case 'bulletin_disponible':
        return 'Bulletin';
      case 'sanction':
        return 'Sanction';
      case 'urgence_sante':
        return 'Urgence santé';
      default:
        return 'Info';
    }
  }

  static String bucketLabel(String b) {
    switch (b) {
      case 'aujourd_hui':
        return "Aujourd'hui";
      case 'hier':
        return 'Hier';
      case 'cette_semaine':
        return 'Cette semaine';
      case 'ce_mois':
        return 'Ce mois';
      default:
        return 'Plus ancien';
    }
  }

  // ── Setters ────────────────────────────────────────────
  void _setStatut(String? s) => setState(() => _filter =
      _filter.copyWith(statut: s, clearStatut: s == null));
  void _setType(String? t) => setState(() =>
      _filter = _filter.copyWith(typeNotification: t, clearType: t == null));
  void _setEleve(String? id) => setState(() =>
      _filter = _filter.copyWith(eleveId: id, clearEleve: id == null));
  void _reset() =>
      setState(() => _filter = const NotifFilter(statut: 'non_lues'));

  // ── Actions ────────────────────────────────────────────
  Future<void> _marquerLue(String id) async {
    try {
      await ref.read(parentRepositoryProvider).marquerNotifLue(id);
      _invalidateAll();
    } catch (_) {}
  }

  Future<void> _marquerNonLue(String id) async {
    try {
      await ref.read(parentRepositoryProvider).marquerNotifNonLue(id);
      _invalidateAll();
      if (mounted) showGomorSnack(context, 'Marquée non lue');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _archiver(String id, {bool undo = false}) async {
    try {
      if (undo) {
        await ref.read(parentRepositoryProvider).desarchiverNotif(id);
      } else {
        await ref.read(parentRepositoryProvider).archiverNotif(id);
      }
      _invalidateAll();
      if (mounted && !undo) {
        ScaffoldMessenger.of(context).hideCurrentSnackBar();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppColors.textPrimary,
            behavior: SnackBarBehavior.floating,
            margin: const EdgeInsets.all(16),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            content: const Row(
              children: [
                Icon(Icons.archive_rounded, color: Colors.white, size: 20),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Notification archivée',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            action: SnackBarAction(
              label: 'ANNULER',
              textColor: AppColors.accentYellow,
              onPressed: () => _archiver(id, undo: true),
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _toutMarquerLu() async {
    try {
      await ref.read(parentRepositoryProvider).marquerToutesLues();
      _invalidateAll();
      if (mounted) showGomorSnack(context, 'Toutes marquées lues');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _archiverToutLus() async {
    try {
      await ref.read(parentRepositoryProvider).archiverToutesLues();
      _invalidateAll();
      if (mounted) showGomorSnack(context, 'Notifications lues archivées');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  void _invalidateAll() {
    ref.invalidate(notifsFiltresProvider);
    ref.invalidate(notifsArchivesProvider);
    ref.invalidate(notificationsProvider);
  }

  // ── Ouverture détail ──────────────────────────────────
  void _openDetail(Map<String, dynamic> n) {
    if (n['lu'] != true) _marquerLue(n['id']);

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        maxChildSize: 0.9,
        minChildSize: 0.35,
        expand: false,
        builder: (_, scrollCtrl) => _NotifDetailSheet(
          notif: n,
          controller: scrollCtrl,
          onArchive: () {
            Navigator.pop(context);
            _archiver(n['id']);
          },
          onToggleLue: () {
            Navigator.pop(context);
            if (n['lu'] == true) {
              _marquerNonLue(n['id']);
            } else {
              _marquerLue(n['id']);
            }
          },
          typeIcon: typeIcon,
          typeColor: typeColor,
          typeLabel: typeLabel,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtresAsync = ref.watch(notifsFiltresProvider);
    final archivesAsync = ref.watch(notifsArchivesProvider(_filter));

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async => _invalidateAll(),
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── HEADER ────────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 100,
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
              actions: [
                // Menu actions groupées
                PopupMenuButton<String>(
                  icon: const Icon(Icons.more_vert_rounded),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  onSelected: (v) {
                    if (v == 'tout_lu') _toutMarquerLu();
                    if (v == 'archiver_lus') _archiverToutLus();
                    if (v == 'reset') _reset();
                  },
                  itemBuilder: (_) => [
                    PopupMenuItem(
                      value: 'tout_lu',
                      child: Row(
                        children: const [
                          Icon(Icons.done_all_rounded, size: 18),
                          SizedBox(width: 10),
                          Text('Tout marquer lu'),
                        ],
                      ),
                    ),
                    PopupMenuItem(
                      value: 'archiver_lus',
                      child: Row(
                        children: const [
                          Icon(Icons.archive_rounded, size: 18),
                          SizedBox(width: 10),
                          Text('Archiver les lues'),
                        ],
                      ),
                    ),
                    PopupMenuItem(
                      value: 'reset',
                      child: Row(
                        children: const [
                          Icon(Icons.filter_alt_off_rounded, size: 18),
                          SizedBox(width: 10),
                          Text('Réinitialiser filtres'),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(width: 4),
              ],
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(56, 0, 16, 14),
                title: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Notifications',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    filtresAsync.maybeWhen(
                      data: (f) {
                        final cpt = (f['compteurs'] as Map?) ?? {};
                        final nl = (cpt['non_lues'] as int?) ?? 0;
                        return Text(
                          nl > 0
                              ? '$nl non lue${nl > 1 ? 's' : ''}'
                              : 'Tout est à jour',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: nl > 0
                                ? AppColors.danger
                                : AppColors.textMuted,
                          ),
                        );
                      },
                      orElse: () => const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),

            // ── FILTRES ───────────────────────────────────
            SliverToBoxAdapter(
              child: filtresAsync.when(
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
                data: (filtres) => _FilterBar(
                  filtres: filtres,
                  filter: _filter,
                  onStatut: _setStatut,
                  onType: _setType,
                  onEleve: _setEleve,
                  typeLabel: typeLabel,
                  typeColor: typeColor,
                ),
              ),
            ),

            // ── CONTENU ───────────────────────────────────
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 90),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => _invalidateAll(),
                ),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyNotifsState(
                      statut: _filter.statut,
                      hasFilters: !_filter.isEmpty &&
                          _filter.typeNotification != null,
                      onReset: _reset,
                    ),
                  );
                }

                final grouped = _groupByBucket(list);
                final filtres = filtresAsync.maybeWhen(
                  data: (f) => f,
                  orElse: () => <String, dynamic>{},
                );

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      _NotifsHero(
                        compteurs:
                            (filtres['compteurs'] as Map?)?.cast<String, dynamic>() ??
                                const {},
                        filter: _filter,
                      ),
                      for (final entry in grouped.entries) ...[
                        _BucketSeparator(
                          label: bucketLabel(entry.key),
                          count: entry.value.length,
                        ),
                        for (int i = 0; i < entry.value.length; i++)
                          Padding(
                            padding: EdgeInsets.only(
                              bottom: i < entry.value.length - 1 ? 10 : 4,
                            ),
                            child: _NotifCard(
                              notif: entry.value[i],
                              index: i,
                              typeIcon: typeIcon,
                              typeColor: typeColor,
                              typeLabel: typeLabel,
                              onTap: () => _openDetail(entry.value[i]),
                              onArchive: () => _archiver(entry.value[i]['id']),
                              onToggleLue: () {
                                if (entry.value[i]['lu'] == true) {
                                  _marquerNonLue(entry.value[i]['id']);
                                } else {
                                  _marquerLue(entry.value[i]['id']);
                                }
                              },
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

  // ── Groupement par bucket temporel ─────────────────────
  Map<String, List<dynamic>> _groupByBucket(List<dynamic> list) {
    const order = ['aujourd_hui', 'hier', 'cette_semaine', 'ce_mois', 'plus_ancien'];
    final map = <String, List<dynamic>>{};
    for (final n in list) {
      final b = (n['bucket_date'] as String?) ?? 'plus_ancien';
      map.putIfAbsent(b, () => []).add(n);
    }
    // Ordre chronologique
    final sorted = <String, List<dynamic>>{};
    for (final k in order) {
      if (map.containsKey(k)) sorted[k] = map[k]!;
    }
    return sorted;
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final NotifFilter filter;
  final ValueChanged<String?> onStatut;
  final ValueChanged<String?> onType;
  final ValueChanged<String?> onEleve;
  final String Function(String) typeLabel;
  final Color Function(String) typeColor;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onStatut,
    required this.onType,
    required this.onEleve,
    required this.typeLabel,
    required this.typeColor,
  });

  @override
  Widget build(BuildContext context) {
    final types = (filtres['types'] as List?) ?? [];
    final enfants = (filtres['enfants'] as List?) ?? [];
    final cpt = (filtres['compteurs'] as Map?)?.cast<String, dynamic>() ?? {};

    return Padding(
      padding: const EdgeInsets.only(top: 4, bottom: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ── Statut principal ─────────────────────────
          _FilterRow(
            label: 'Statut',
            icon: Icons.flag_rounded,
            chips: [
              _ChipData(
                label: 'Non lues',
                badge: cpt['non_lues'] as int?,
                active: filter.statut == 'non_lues',
                onTap: () => onStatut('non_lues'),
                accent: AppColors.danger,
              ),
              _ChipData(
                label: 'Lues',
                badge: cpt['lues'] as int?,
                active: filter.statut == 'lues',
                onTap: () => onStatut('lues'),
                accent: AppColors.info,
              ),
              _ChipData(
                label: 'Archivées',
                badge: cpt['archivees'] as int?,
                active: filter.statut == 'archivees',
                onTap: () => onStatut('archivees'),
                accent: AppColors.textMuted,
              ),
              _ChipData(
                label: 'Toutes',
                badge: cpt['total'] as int?,
                active: filter.statut == 'toutes',
                onTap: () => onStatut('toutes'),
                accent: AppColors.parentPrimary,
              ),
            ],
          ),

          // ── Type ─────────────────────────────────────
          if (types.length > 1)
            _FilterRow(
              label: 'Type',
              icon: Icons.category_rounded,
              chips: [
                _ChipData(
                  label: 'Tous',
                  active: filter.typeNotification == null,
                  onTap: () => onType(null),
                ),
                for (final t in types)
                  _ChipData(
                    label: typeLabel((t as Map)['id']?.toString() ?? ''),
                    badge: t['count'] as int?,
                    active: filter.typeNotification == t['id'],
                    onTap: () => onType(t['id']),
                    accent: typeColor(t['id']?.toString() ?? ''),
                  ),
              ],
            ),

          // ── Enfant ───────────────────────────────────
          if (enfants.length > 1)
            _FilterRow(
              label: 'Enfant',
              icon: Icons.child_care_rounded,
              chips: [
                _ChipData(
                  label: 'Tous',
                  active: filter.eleveId == null,
                  onTap: () => onEleve(null),
                ),
                for (final e in enfants)
                  _ChipData(
                    label: (e as Map)['nom']?.toString() ?? '—',
                    active: filter.eleveId == e['eleve_id'],
                    onTap: () => onEleve(e['eleve_id']),
                    accent: AppColors.accentTeal,
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

class _ChipData {
  final String label;
  final int? badge;
  final bool active;
  final VoidCallback onTap;
  final Color? accent;
  _ChipData({
    required this.label,
    required this.active,
    required this.onTap,
    this.badge,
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
          height: 40,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: chips.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, i) => _ModernChip(
              label: chips[i].label,
              badge: chips[i].badge,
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
  final int? badge;
  final bool active;
  final VoidCallback onTap;
  final Color? accent;
  const _ModernChip({
    required this.label,
    required this.active,
    required this.onTap,
    this.badge,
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
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.1,
                    color: active ? Colors.white : AppColors.textSecondary,
                  ),
                ),
                if (badge != null && badge! > 0) ...[
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(
                      color: active
                          ? Colors.white.withValues(alpha: 0.25)
                          : c.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(AppRadius.pill),
                    ),
                    child: Text(
                      '$badge',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: active ? Colors.white : c,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO — résumé animé
// ═══════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════
//  HERO NOTIFICATIONS — pattern adaptatif complet
// ═══════════════════════════════════════════════════════════════════

class _NotifsHero extends StatelessWidget {
  final Map<String, dynamic> compteurs;
  final NotifFilter filter;
  const _NotifsHero({required this.compteurs, required this.filter});

  @override
  Widget build(BuildContext context) {
    // ── 1. Compteurs ──────────────────────────────────────
    final nonLues = (compteurs['non_lues'] as int?) ?? 0;
    final urgences = (compteurs['urgences'] as int?) ?? 0;
    final total = (compteurs['total'] as int?) ?? 0;
    final archivees = (compteurs['archivees'] as int?) ?? 0;
    final lues = (compteurs['lues'] as int?) ?? 0;

    // Total non archivées (base de calcul du progress)
    final actives = total - archivees;
    final traitees = actives - nonLues;
    final progress = actives == 0 ? 0.0 : traitees / actives;

    // ── 2. Choix du gradient selon le pire cas ────────────
    // Rose   : urgences non lues (action immédiate requise)
    // Orange : notifications non lues (à consulter)
    // Vert   : tout lu
    // Violet : aucune notification active
    final Gradient gradient;
    if (actives == 0) {
      gradient = AppGradients.parentHero;
    } else if (urgences > 0) {
      gradient = AppGradients.pink;
    } else if (nonLues > 0) {
      gradient = AppGradients.orange;
    } else {
      gradient = AppGradients.green;
    }

    // ── 3. Label + icône selon le contexte ─────────────────
    final String statutLabel;
    final IconData statutIcon;

    if (actives == 0) {
      statutLabel = 'AUCUNE NOTIFICATION';
      statutIcon = Icons.notifications_none_rounded;
    } else if (urgences > 0) {
      statutLabel = 'ATTENTION REQUISE';
      statutIcon = Icons.priority_high_rounded;
    } else if (nonLues > 0) {
      statutLabel = 'À LIRE';
      statutIcon = Icons.mark_email_unread_rounded;
    } else {
      statutLabel = 'TOUT EST À JOUR';
      statutIcon = Icons.check_circle_rounded;
    }

    // ── 4. KPI central : non lues en priorité ──────────────
    final bool actionRequise = nonLues > 0;
    final int kpiValue = actionRequise ? nonLues : traitees;
    final String kpiLabel = actionRequise
        ? 'NON LUE${nonLues > 1 ? 'S' : ''}'
        : 'NOTIFICATIONS LUES';
    final String kpiSuffix = actionRequise
        ? ''
        : (actives > 0 ? '/ $actives' : '');

    // ── 5. Sous-titre contextuel ───────────────────────────
    final String subTitle;
    final IconData subIcon;
    if (urgences > 0) {
      subTitle =
          '$urgences urgence${urgences > 1 ? 's' : ''} à traiter';
      subIcon = Icons.warning_amber_rounded;
    } else if (nonLues > 0) {
      subTitle =
          '$nonLues notification${nonLues > 1 ? 's' : ''} à consulter';
      subIcon = Icons.visibility_outlined;
    } else if (actives > 0) {
      subTitle = 'Tout est lu, vous êtes à jour';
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

                      // Texte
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
                                  ? 'Mes alertes'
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
                            if (actives > 0 && subTitle.isNotEmpty) ...[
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
                      SizedBox(
                        width: 72,
                        height: 72,
                        child: FittedBox(
                          child: NotificationIllustration(
                            size: 72,
                            animated: nonLues > 0,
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
                            // Pill : urgences OU % lu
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
                                    urgences > 0
                                        ? Icons.priority_high_rounded
                                        : Icons.check_circle_outline_rounded,
                                    size: 12,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    urgences > 0
                                        ? '$urgences urgent'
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
                        // Barre de progression
                        if (actives > 0) ...[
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
                      if (urgences > 0)
                        _HeroPill(
                          icon: Icons.priority_high_rounded,
                          label: 'Urgences',
                          value: '$urgences',
                        ),
                      if (nonLues > 0)
                        _HeroPill(
                          icon: Icons.mark_email_unread_rounded,
                          label: 'Non lues',
                          value: '$nonLues',
                        ),
                      if (lues > 0)
                        _HeroPill(
                          icon: Icons.mark_email_read_rounded,
                          label: 'Lues',
                          value: '$lues',
                        ),
                      if (archivees > 0)
                        _HeroPill(
                          icon: Icons.archive_rounded,
                          label: 'Archivées',
                          value: '$archivees',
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
//  SÉPARATEUR BUCKET
// ═══════════════════════════════════════════════════════════════════

class _BucketSeparator extends StatelessWidget {
  final String label;
  final int count;
  const _BucketSeparator({required this.label, required this.count});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 18, 2, 10),
      child: Row(
        children: [
          Container(
            width: 4,
            height: 20,
            decoration: BoxDecoration(
              gradient: AppGradients.parentHero,
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(width: 10),
          Text(
            label,
            style: const TextStyle(
              fontSize: 14,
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
//  CARTE NOTIFICATION — swipe archiver
// ═══════════════════════════════════════════════════════════════════

class _NotifCard extends StatefulWidget {
  final Map<String, dynamic> notif;
  final int index;
  final IconData Function(String) typeIcon;
  final Color Function(String) typeColor;
  final String Function(String) typeLabel;
  final VoidCallback onTap;
  final VoidCallback onArchive;
  final VoidCallback onToggleLue;

  const _NotifCard({
    required this.notif,
    required this.index,
    required this.typeIcon,
    required this.typeColor,
    required this.typeLabel,
    required this.onTap,
    required this.onArchive,
    required this.onToggleLue,
  });

  @override
  State<_NotifCard> createState() => _NotifCardState();
}

class _NotifCardState extends State<_NotifCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _c, curve: Curves.easeOutCubic));

    Future.delayed(Duration(milliseconds: 50 * widget.index), () {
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
    final n = widget.notif;
    final type = (n['type_notification'] ?? '').toString();
    final accent = widget.typeColor(type);
    final icon = widget.typeIcon(type);
    final nonLue = n['lu'] != true;
    final archivee = n['archivee'] == true;
    final eleveNom = n['eleve_nom'] as String?;
    final contenu = (n['contenu'] ?? '').toString();
    final createdAt = n['created_at'] as String?;

    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: Dismissible(
          key: ValueKey(n['id']),
          direction: DismissDirection.endToStart,
          background: Container(
            alignment: Alignment.centerRight,
            padding: const EdgeInsets.only(right: 20),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  AppColors.accentOrange.withValues(alpha: 0.15),
                  AppColors.accentOrange.withValues(alpha: 0.35),
                ],
              ),
              borderRadius: BorderRadius.circular(AppRadius.xl),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  archivee
                      ? Icons.unarchive_rounded
                      : Icons.archive_rounded,
                  color: Colors.white,
                  size: 22,
                ),
                const SizedBox(width: 8),
                Text(
                  archivee ? 'Restaurer' : 'Archiver',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 12.5,
                  ),
                ),
              ],
            ),
          ),
          confirmDismiss: (_) async {
            widget.onArchive();
            return false;
          },
          child: Material(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            child: InkWell(
              borderRadius: BorderRadius.circular(AppRadius.xl),
              onTap: widget.onTap,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(AppRadius.xl),
                  border: Border.all(
                    color: nonLue
                        ? accent.withValues(alpha: 0.35)
                        : AppColors.divider,
                    width: nonLue ? 1.5 : 1,
                  ),
                  boxShadow: nonLue
                      ? AppShadows.colored(accent, alpha: 0.15)
                      : AppShadows.soft,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Icône type
                    Stack(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: accent.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          alignment: Alignment.center,
                          child: Icon(icon, color: accent, size: 20),
                        ),
                        if (nonLue)
                          Positioned(
                            right: 0,
                            top: 0,
                            child: Container(
                              width: 10,
                              height: 10,
                              decoration: BoxDecoration(
                                color: AppColors.danger,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: Colors.white,
                                  width: 1.8,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(
                                  color: accent.withValues(alpha: 0.12),
                                  borderRadius:
                                      BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Text(
                                  widget.typeLabel(type).toUpperCase(),
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.5,
                                    color: accent,
                                  ),
                                ),
                              ),
                              if (archivee) ...[
                                const SizedBox(width: 6),
                                const Icon(
                                  Icons.archive_rounded,
                                  size: 11,
                                  color: AppColors.textMuted,
                                ),
                              ],
                              const Spacer(),
                              Text(
                                Formatters.dateTime(createdAt),
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.textMuted,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            contenu,
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13,
                              height: 1.4,
                              fontWeight: nonLue
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          if (eleveNom != null) ...[
                            const SizedBox(height: 6),
                            Row(
                              children: [
                                const Icon(
                                  Icons.child_care_rounded,
                                  size: 11,
                                  color: AppColors.textMuted,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  eleveNom,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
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
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL BOTTOM SHEET
// ═══════════════════════════════════════════════════════════════════

class _NotifDetailSheet extends StatelessWidget {
  final Map<String, dynamic> notif;
  final ScrollController controller;
  final VoidCallback onArchive;
  final VoidCallback onToggleLue;
  final IconData Function(String) typeIcon;
  final Color Function(String) typeColor;
  final String Function(String) typeLabel;

  const _NotifDetailSheet({
    required this.notif,
    required this.controller,
    required this.onArchive,
    required this.onToggleLue,
    required this.typeIcon,
    required this.typeColor,
    required this.typeLabel,
  });

  @override
  Widget build(BuildContext context) {
    final n = notif;
    final type = (n['type_notification'] ?? '').toString();
    final accent = typeColor(type);
    final icon = typeIcon(type);
    final archivee = n['archivee'] == true;
    final lu = n['lu'] == true;
    final eleveNom = n['eleve_nom'] as String?;
    final canal = (n['canal'] ?? '').toString();
    final createdAt = n['created_at'] as String?;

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
                      typeLabel(type),
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    Text(
                      [
                        if (eleveNom != null) eleveNom,
                        if (canal.isNotEmpty) canal.toUpperCase(),
                        if (archivee) 'ARCHIVÉE',
                      ].join(' · '),
                      style: TextStyle(
                        fontSize: 11.5,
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
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            children: [
              // Contenu principal
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surfaceAlt,
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                  border: Border.all(color: AppColors.divider),
                ),
                child: Text(
                  (n['contenu'] ?? '').toString(),
                  style: const TextStyle(
                    fontSize: 14,
                    height: 1.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.event_rounded,
                      label: 'Reçue le',
                      value: Formatters.dateTime(createdAt),
                      color: AppColors.parentPrimary,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _InfoBlock(
                      icon: lu
                          ? Icons.mark_email_read_rounded
                          : Icons.mark_email_unread_rounded,
                      label: 'Statut',
                      value: lu ? 'Lue' : 'Non lue',
                      color: lu ? AppColors.success : AppColors.danger,
                    ),
                  ),
                ],
              ),
              if (n['lu_le'] != null) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: _InfoBlock(
                        icon: Icons.visibility_rounded,
                        label: 'Vue le',
                        value: Formatters.dateTime(n['lu_le']),
                        color: AppColors.info,
                      ),
                    ),
                    if (archivee) ...[
                      const SizedBox(width: 10),
                      Expanded(
                        child: _InfoBlock(
                          icon: Icons.archive_rounded,
                          label: 'Archivée le',
                          value: Formatters.dateTime(n['archivee_le']),
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ],
                ),
              ],
              const SizedBox(height: 24),
              // Actions
              Row(
                children: [
                  Expanded(
                    child: _ActionButton(
                      icon: lu
                          ? Icons.mark_email_unread_rounded
                          : Icons.mark_email_read_rounded,
                      label: lu ? 'Marquer non lue' : 'Marquer lue',
                      color: AppColors.parentPrimary,
                      onTap: onToggleLue,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _ActionButton(
                      icon: archivee
                          ? Icons.unarchive_rounded
                          : Icons.archive_rounded,
                      label: archivee ? 'Restaurer' : 'Archiver',
                      color: AppColors.accentOrange,
                      onTap: onArchive,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
  const _ActionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 20, color: color),
              const SizedBox(height: 6),
              Text(
                label,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: color,
                ),
              ),
            ],
          ),
        ),
      ),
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
              Expanded(
                child: Text(
                  label.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.8,
                    color: color,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            value,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 12.5,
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
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptyNotifsState extends StatelessWidget {
  final String? statut;
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyNotifsState({
    required this.statut,
    required this.hasFilters,
    required this.onReset,
  });

  @override
  Widget build(BuildContext context) {
    final message = statut == 'non_lues'
        ? 'Aucune notification non lue'
        : statut == 'lues'
            ? 'Aucune notification lue'
            : statut == 'archivees'
                ? 'Aucune notification archivée'
                : 'Aucune notification';

    final subtitle = statut == 'non_lues'
        ? 'Vous êtes à jour, tout va bien.'
        : statut == 'archivees'
            ? 'Les notifications archivées apparaîtront ici.'
            : hasFilters
                ? 'Essayez de modifier ou de réinitialiser les filtres.'
                : 'Vous serez notifié ici des événements concernant votre enfant.';

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 10,
            child: NotificationIllustration(size: 180),
          ),
          const SizedBox(height: 24),
          Text(
            message,
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              subtitle,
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