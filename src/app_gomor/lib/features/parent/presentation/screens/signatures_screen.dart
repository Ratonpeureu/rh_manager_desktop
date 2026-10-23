// lib/features/parent/presentation/screens/signatures_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:signature/signature.dart';
import 'dart:convert';
import 'package:open_filex/open_filex.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Signatures à faire
// ═══════════════════════════════════════════════════════════════════

class SignaturesScreen extends ConsumerStatefulWidget {
  const SignaturesScreen({super.key});

  @override
  ConsumerState<SignaturesScreen> createState() =>
      _SignaturesScreenState();
}

class _SignaturesScreenState extends ConsumerState<SignaturesScreen> {
  String? _typeFiltre;
  String _vue = 'a_signer';// 'a_signer' | 'signes'

  // ── Helpers type ──────────────────────────────────────
  static const _typeLabels = {
    'reglement_interieur': 'Règlement intérieur',
    'decharge_sortie': 'Décharge de sortie',
    'accuse_bulletin': 'Accusé de bulletin',
    'autorisation': 'Autorisation',
    'autorisation_photo': 'Autorisation photo',
    'charte': 'Charte',
    'contrat': 'Contrat',
  };

  static const _typeIcons = {
    'reglement_interieur': Icons.menu_book_rounded,
    'decharge_sortie': Icons.directions_walk_rounded,
    'accuse_bulletin': Icons.description_rounded,
    'autorisation': Icons.assignment_turned_in_rounded,
    'autorisation_photo': Icons.photo_camera_rounded,
    'charte': Icons.gavel_rounded,
    'contrat': Icons.handshake_rounded,
  };

  static IconData typeIcon(String t) =>
      _typeIcons[t] ?? Icons.edit_document;

  static String typeLabel(String t) =>
      _typeLabels[t] ?? _prettify(t);

  static String _prettify(String s) {
    if (s.isEmpty) return 'Document';
    final r = s.replaceAll('_', ' ');
    return r[0].toUpperCase() + r.substring(1);
  }

  void _setType(String? t) => setState(() => _typeFiltre = t);
  void _reset() => setState(() => _typeFiltre = null);

  @override
  Widget build(BuildContext context) {
    final sigAsync = _vue == 'a_signer'
      ? ref.watch(signaturesEnAttenteProvider)
      : ref.watch(toutesSignaturesProvider).whenData(
          (list) => list.where((s) => (s as Map)['signe'] == true).toList(),
        );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(signaturesEnAttenteProvider);
          ref.invalidate(toutesSignaturesProvider);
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
                      'Signatures',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    sigAsync.maybeWhen(
                      data: (list) => Text(
                        _vue == 'a_signer'
                            ? (list.isEmpty
                                ? 'Tout est signé'
                                : '${list.length} document${list.length > 1 ? 's' : ''} à signer')
                            : '${list.length} document${list.length > 1 ? 's' : ''} signé${list.length > 1 ? 's' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: _vue == 'a_signer' && list.isNotEmpty
                              ? AppColors.danger
                              : AppColors.textMuted,
                        ),
                      ),
                      orElse: () => const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),

            // ═══════════════════════════════════════════════
            //  CONTENU
            // ═══════════════════════════════════════════════
            sigAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 110),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () =>
                      ref.invalidate(signaturesEnAttenteProvider),
                ),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return const SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptySignatures(),
                  );
                }

                // ── Filtre type ───────────────────────────
                final filtered = _typeFiltre == null
                    ? list
                    : list
                        .where((s) =>
                            (s as Map)['type_document'] == _typeFiltre)
                        .toList();

                // ── Types disponibles ─────────────────────
                final typesMap = <String, int>{};
                for (final s in list) {
                  final t =
                      ((s as Map)['type_document'] ?? 'autre').toString();
                  typesMap[t] = (typesMap[t] ?? 0) + 1;
                }

                // ── Groupement par type ───────────────────
                final grouped = _groupByType(filtered);

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── Hero ────────────────────────────
                      if (_vue == 'a_signer')
                        _SignaturesHero(
                          list: list,
                          typeFiltre: _typeFiltre,
                        ),

                      // ── Sélecteur À signer / Signés ─────
                      _VueSegmented(
                        vue: _vue,
                        onChange: (v) => setState(() {
                          _vue = v;
                          _typeFiltre = null; // reset filtre au changement d'onglet
                        }),
                      ),

                      // ── Filtre chips par type ───────────
                      if (typesMap.length > 1)
                        _FilterChips(
                          types: typesMap,
                          typeFiltre: _typeFiltre,
                          typeLabel: typeLabel,
                          onSelect: _setType,
                          onReset: _reset,
                        ),

                      // ── Liste groupée ───────────────────
                      for (final entry in grouped.entries) ...[
                        _TypeSeparator(
                          type: entry.key,
                          count: entry.value.length,
                          icon: typeIcon(entry.key),
                          label: typeLabel(entry.key),
                        ),
                        for (int i = 0; i < entry.value.length; i++)
                          Padding(
                            padding: EdgeInsets.only(
                              bottom: i < entry.value.length - 1
                                  ? 10
                                  : 4,
                            ),
                            child: _SignatureCard(
                              doc: entry.value[i],
                              index: i,
                              icon: typeIcon(entry.key),
                              typeLabel: typeLabel(entry.key),
                              onSign: () => _openSignaturePad(
                                  context, entry.value[i]),
                            ),
                          ),
                      ],

                      const SizedBox(height: 24),
                      const _FooterBranding(),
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

  // ── Groupement par type ─────────────────────────────────
  Map<String, List<dynamic>> _groupByType(List<dynamic> list) {
    final map = <String, List<dynamic>>{};
    for (final s in list) {
      final t = ((s as Map)['type_document'] ?? 'autre').toString();
      map.putIfAbsent(t, () => []).add(s);
    }
    // Tri par ordre logique
    const ordre = [
      'reglement_interieur',
      'charte',
      'contrat',
      'autorisation',
      'autorisation_photo',
      'decharge_sortie',
      'accuse_bulletin',
    ];
    final sorted = <String, List<dynamic>>{};
    for (final k in ordre) {
      if (map.containsKey(k)) sorted[k] = map[k]!;
    }
    for (final k in map.keys) {
      if (!sorted.containsKey(k)) sorted[k] = map[k]!;
    }
    return sorted;
  }

  // ═══════════════════════════════════════════════════════════════
  //  SIGNATURE PAD — bottom sheet
  // ═══════════════════════════════════════════════════════════════
    void _openSignaturePad(BuildContext context, Map<String, dynamic> doc) {
    final controller = SignatureController(
      penStrokeWidth: 3,
      penColor: AppColors.parentPrimary,
      exportBackgroundColor: Colors.white,
    );

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.85,
        maxChildSize: 0.95,
        minChildSize: 0.6,
        expand: false,
        builder: (_, scrollCtrl) {
          // Dispose du controller quand la sheet se ferme — peu importe
          // la manière (bouton, geste, pop système). Évite la fuite.
          return _SignatureSheetBody(
            doc: doc,
            controller: controller,
            scrollCtrl: scrollCtrl,
          );
        },
      ),
    ).whenComplete(() {
      controller.dispose();
    });
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO SIGNATURES — pattern adaptatif
// ═══════════════════════════════════════════════════════════════════

class _SignaturesHero extends StatelessWidget {
  final List<dynamic> list;
  final String? typeFiltre;
  const _SignaturesHero({required this.list, required this.typeFiltre});

  @override
  Widget build(BuildContext context) {
    final total = list.length;

    // Nombre de types distincts
    final typesSet = <String>{};
    for (final s in list) {
      typesSet.add(((s as Map)['type_document'] ?? 'autre').toString());
    }
    final nbTypes = typesSet.length;

    // Documents avec deadline proche (< 7 jours)
    int urgents = 0;
    DateTime? plusProche;
    for (final s in list) {
      final dl = (s as Map)['date_limite']?.toString();
      if (dl == null || dl.isEmpty) continue;
      final dt = DateTime.tryParse(dl);
      if (dt == null) continue;
      final diff = dt.difference(DateTime.now()).inDays;
      if (diff <= 7 && diff >= -1) urgents++;
      if (plusProche == null || dt.isBefore(plusProche)) {
        plusProche = dt;
      }
    }

    // ── Choix du gradient selon l'état ────────────────────
    // Rose  : urgences < 7 jours
    // Orange: documents à signer
    // Vert  : tout signé (ne s'affiche jamais ici car empty state)
    final Gradient gradient;
    final String statutLabel;
    final IconData statutIcon;

    if (total == 0) {
      gradient = AppGradients.green;
      statutLabel = 'TOUT EST SIGNÉ';
      statutIcon = Icons.verified_rounded;
    } else if (urgents > 0) {
      gradient = AppGradients.pink;
      statutLabel = 'URGENT';
      statutIcon = Icons.priority_high_rounded;
    } else {
      gradient = AppGradients.orange;
      statutLabel = 'À SIGNER';
      statutIcon = Icons.edit_document;
    }

    final subTitle = total == 0
        ? 'Aucune action en attente'
        : urgents > 0
            ? '$urgents document${urgents > 1 ? 's' : ''} urgent${urgents > 1 ? 's' : ''} (< 7j)'
            : '$nbTypes type${nbTypes > 1 ? 's' : ''} de document${nbTypes > 1 ? 's' : ''}';

    final subIcon = total == 0
        ? Icons.check_circle_rounded
        : urgents > 0
            ? Icons.alarm_rounded
            : Icons.category_rounded;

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
            // ── Décor ─────────────────────────────────────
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
                              typeFiltre == null
                                  ? 'Mes signatures'
                                  : 'Filtré par type',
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
                        ),
                      ),
                      const SizedBox(width: 8),
                      const SizedBox(
                        width: 72,
                        height: 72,
                        child: FittedBox(
                          child: SettingIllustration(
                            size: 72,
                            animated: true,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // ═══════════════════════════════════════
                  //  LIGNE 2 : KPI central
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
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'DOCUMENTS À SIGNER',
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
                                      value: total,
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
                                    Padding(
                                      padding: const EdgeInsets.only(
                                          bottom: 3, left: 4),
                                      child: Text(
                                        'document${total > 1 ? 's' : ''}',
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
                        if (urgents > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color:
                                  Colors.white.withValues(alpha: 0.25),
                              borderRadius: BorderRadius.circular(
                                  AppRadius.pill),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.alarm_rounded,
                                  size: 12,
                                  color: Colors.white,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  '$urgents urgent${urgents > 1 ? 's' : ''}',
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
                  //  LIGNE 3 : pills stats
                  // ═══════════════════════════════════════
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _HeroPill(
                        icon: Icons.category_rounded,
                        label: 'Types',
                        value: '$nbTypes',
                      ),
                      if (urgents > 0)
                        _HeroPill(
                          icon: Icons.priority_high_rounded,
                          label: 'Urgents',
                          value: '$urgents',
                        ),
                      if (plusProche != null)
                        _HeroPill(
                          icon: Icons.event_rounded,
                          label: 'Échéance',
                          value: _formatShortDate(plusProche),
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

  static String _formatShortDate(DateTime dt) {
    final now = DateTime.now();
    final diff = dt.difference(now).inDays;
    if (diff < 0) return 'dépassé';
    if (diff == 0) return 'aujourd\'hui';
    if (diff == 1) return 'demain';
    if (diff <= 7) return 'dans ${diff}j';
    return '${dt.day}/${dt.month}/${dt.year % 100}';
  }
}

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
//  FILTRE CHIPS — par type
// ═══════════════════════════════════════════════════════════════════

class _FilterChips extends StatelessWidget {
  final Map<String, int> types;
  final String? typeFiltre;
  final String Function(String) typeLabel;
  final ValueChanged<String?> onSelect;
  final VoidCallback onReset;

  const _FilterChips({
    required this.types,
    required this.typeFiltre,
    required this.typeLabel,
    required this.onSelect,
    required this.onReset,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 4, bottom: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(18, 8, 18, 6),
            child: Row(
              children: [
                Icon(
                  Icons.filter_list_rounded,
                  size: 13,
                  color: AppColors.textMuted,
                ),
                SizedBox(width: 6),
                Text(
                  'FILTRER PAR TYPE',
                  style: TextStyle(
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
              itemCount: types.length + 1,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                if (i == 0) {
                  return _ModernChip(
                    label: 'Tous',
                    active: typeFiltre == null,
                    onTap: () => onSelect(null),
                  );
                }
                final entry = types.entries.elementAt(i - 1);
                return _ModernChip(
                  label: typeLabel(entry.key),
                  badge: entry.value,
                  active: typeFiltre == entry.key,
                  onTap: () => onSelect(entry.key),
                );
              },
            ),
          ),
          if (typeFiltre != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: TextButton.icon(
                onPressed: onReset,
                icon: const Icon(
                  Icons.filter_alt_off_rounded,
                  size: 16,
                ),
                label: const Text('Réinitialiser le filtre'),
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

class _ModernChip extends StatelessWidget {
  final String label;
  final int? badge;
  final bool active;
  final VoidCallback onTap;
  const _ModernChip({
    required this.label,
    required this.active,
    required this.onTap,
    this.badge,
  });

  @override
  Widget build(BuildContext context) {
    const c = AppColors.parentPrimary;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        gradient: active
            ? const LinearGradient(
                colors: [c, AppColors.parentPrimaryDark],
              )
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
            padding:
                const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.1,
                    color:
                        active ? Colors.white : AppColors.textSecondary,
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
                      borderRadius:
                          BorderRadius.circular(AppRadius.pill),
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
//  SÉPARATEUR TYPE
// ═══════════════════════════════════════════════════════════════════

class _TypeSeparator extends StatelessWidget {
  final String type;
  final int count;
  final IconData icon;
  final String label;

  const _TypeSeparator({
    required this.type,
    required this.count,
    required this.icon,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 16, 2, 8),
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
            child: Icon(
              icon,
              size: 12,
              color: AppColors.parentPrimary,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.2,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          Text(
            '$count doc${count > 1 ? 's' : ''}',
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
//  CARTE SIGNATURE — animée + overflow-proof
// ═══════════════════════════════════════════════════════════════════

class _SignatureCard extends StatefulWidget {
  final Map<String, dynamic> doc;
  final int index;
  final IconData icon;
  final String typeLabel;
  final VoidCallback onSign;

  const _SignatureCard({
    required this.doc,
    required this.index,
    required this.icon,
    required this.typeLabel,
    required this.onSign,
  });

  @override
  State<_SignatureCard> createState() => _SignatureCardState();
}

class _SignatureCardState extends State<_SignatureCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 480),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: _c, curve: Curves.easeOutCubic),
    );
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
    final d = widget.doc;
    final titre = d['titre']?.toString() ?? 'Document';
    final typeDoc = d['type_document']?.toString() ?? '';
    final dateLimite = d['date_limite']?.toString();
    final eleveNom = d['eleve_nom']?.toString() ?? d['eleve']?.toString();

    // État d'urgence
    bool urgent = false;
    String? deadlineLabel;
    if (dateLimite != null && dateLimite.isNotEmpty) {
      final dt = DateTime.tryParse(dateLimite);
      if (dt != null) {
        final diff = dt.difference(DateTime.now()).inDays;
        if (diff < 0) {
          urgent = true;
          deadlineLabel = 'Dépassé';
        } else if (diff == 0) {
          urgent = true;
          deadlineLabel = 'Aujourd\'hui';
        } else if (diff <= 3) {
          urgent = true;
          deadlineLabel = 'Dans $diff jour${diff > 1 ? 's' : ''}';
        } else if (diff <= 7) {
          deadlineLabel = 'Dans $diff jours';
        } else {
          deadlineLabel = Formatters.date(dateLimite);
        }
      }
    }

    final accent =
        urgent ? AppColors.danger : AppColors.parentPrimary;

    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            onTap: d['signe'] == true ? null : widget.onSign,
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(AppRadius.xl),
                border: Border.all(
                  color: urgent
                      ? accent.withValues(alpha: 0.35)
                      : AppColors.divider,
                  width: urgent ? 1.5 : 1,
                ),
                boxShadow: urgent
                    ? AppShadows.colored(accent, alpha: 0.15)
                    : AppShadows.soft,
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Icône type
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          accent.withValues(alpha: 0.18),
                          accent.withValues(alpha: 0.08),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      widget.icon,
                      color: accent,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Titre
                        Text(
                          titre,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                            height: 1.25,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // Type badge + élève
                        Wrap(
                          spacing: 8,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            if (typeDoc.isNotEmpty)
                              Text(
                                widget.typeLabel,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            if (eleveNom != null &&
                                eleveNom.isNotEmpty)
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.child_care_rounded,
                                    size: 11,
                                    color: AppColors.textMuted,
                                  ),
                                  const SizedBox(width: 3),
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
                        ),
                        if (d['signe'] == true && d['date_signature'] != null) ...[
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: AppColors.success.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(AppRadius.pill),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.check_circle_rounded,
                                  size: 10,
                                  color: AppColors.success,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Signé le ${Formatters.dateTime(d['date_signature'])}',
                                  style: const TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.2,
                                    color: AppColors.success,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                        if (deadlineLabel != null) ...[
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(
                                  AppRadius.pill),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  urgent
                                      ? Icons.alarm_rounded
                                      : Icons.event_rounded,
                                  size: 10,
                                  color: accent,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  deadlineLabel,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.2,
                                    color: accent,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  // Bouton signer compact
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      gradient: AppGradients.parentHero,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: AppShadows.colored(
                        AppColors.parentPrimary,
                        alpha: 0.35,
                      ),
                    ),
                    alignment: Alignment.center,
                    child: const Icon(
                      Icons.draw_rounded,
                      color: Colors.white,
                      size: 18,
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

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptySignatures extends StatelessWidget {
  const _EmptySignatures();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 10,
            child: SettingIllustration(size: 180, animated: true),
          ),
          const SizedBox(height: 24),
          Text(
            'Aucune signature en attente',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              'Vous serez notifié ici lorsqu\'un document nécessitera votre signature.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textSecondary),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FOOTER
// ═══════════════════════════════════════════════════════════════════

class _FooterBranding extends StatelessWidget {
  const _FooterBranding();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        children: [
          Opacity(
            opacity: 0.5,
            child: Image.asset(
              'assets/images/setting/setting.png',
              width: 48,
              height: 48,
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Portail Parent',
            style: TextStyle(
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













class _SignatureSheetBody extends ConsumerStatefulWidget {
  final Map<String, dynamic> doc;
  final SignatureController controller;
  final ScrollController scrollCtrl;

  const _SignatureSheetBody({
    required this.doc,
    required this.controller,
    required this.scrollCtrl,
  });

  @override
  ConsumerState<_SignatureSheetBody> createState() =>
      _SignatureSheetBodyState();
}

class _SignatureSheetBodyState extends ConsumerState<_SignatureSheetBody> {
  bool _saving = false;

  Future<void> _valider() async {
    if (widget.controller.isEmpty) {
      showGomorSnack(context, 'Veuillez signer avant de valider', error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final bytes = await widget.controller.toPngBytes();
      if (bytes == null || bytes.isEmpty) {
        throw Exception('Échec de capture du tracé');
      }
      final b64 = base64Encode(bytes);

      await ref
          .read(parentRepositoryProvider)
          .signer(widget.doc['id'] as String, signaturePngB64: b64);

      ref.invalidate(signaturesEnAttenteProvider);
      ref.invalidate(toutesSignaturesProvider);

      if (!mounted) return;

      // ── Capture AVANT l'async gap suivant ────────────────────
      final navigator = Navigator.of(context);
      navigator.pop();
      showGomorSnack(context, 'Document signé');
    } catch (e) {
      if (!mounted) return;
      showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final doc = widget.doc;
    final documentUrl = doc['document_url'] as String?;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          const _SheetHandle(),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: Row(
              children: [
                Container(
                  width: 44, height: 44,
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(Icons.draw_rounded,
                      color: AppColors.parentPrimary, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Signature',
                          style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3)),
                      Text(
                        doc['titre']?.toString() ?? '',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textSecondary,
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
              controller: widget.scrollCtrl,
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
              children: [
                // ── Document à signer (aperçu) ──────────────
                if (documentUrl != null && documentUrl.isNotEmpty) ...[
                  const _SectionLabel(label: 'Document à signer'),
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceAlt,
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      border: Border.all(color: AppColors.divider),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.description_rounded,
                            color: AppColors.parentPrimary, size: 22),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            doc['titre']?.toString() ?? 'Document',
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        TextButton.icon(
                          onPressed: () async {
                            try {
                              final repo =
                                  ref.read(parentRepositoryProvider);
                              // Le doc parent doit être téléchargé via le
                              // même mécanisme Bearer — on utilise l'ID
                              // s'il existe, sinon on ne tente pas.
                              final docId = doc['id'] as String?;
                              final eleveId = doc['eleve_id'] as String?;
                              if (docId == null || eleveId == null) return;
                              final path = await repo
                                  .downloadDocumentToTemp(
                                eleveId: eleveId,
                                documentId: docId,
                                filename:
                                    '${doc['titre'] ?? 'document'}.pdf',
                              );
                              await OpenFilex.open(path);
                            } catch (e) {
                              if (mounted) {
                                showGomorSnack(context, e.toString(),
                                    error: true);
                              }
                            }
                          },
                          icon: const Icon(Icons.open_in_new_rounded,
                              size: 16),
                          label: const Text('Ouvrir'),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                ],

                // ── Info signataire ────────────────────────
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.infoSoft,
                    borderRadius: BorderRadius.circular(AppRadius.md),
                    border: Border.all(
                        color: AppColors.info.withValues(alpha: 0.2)),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.info_outline_rounded,
                          size: 16, color: AppColors.info),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Signez dans le cadre ci-dessous. Votre signature '
                          'sera horodatée et liée à votre identité.',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                            height: 1.4,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // ── Cadre de signature ──────────────────────
                Container(
                  height: 220,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                    border: Border.all(
                      color: AppColors.parentPrimary
                          .withValues(alpha: 0.3),
                      width: 1.5,
                    ),
                    boxShadow: AppShadows.soft,
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Stack(
                    children: [
                      Positioned.fill(
                        child: Signature(
                          controller: widget.controller,
                          backgroundColor: Colors.white,
                        ),
                      ),
                      Positioned(
                        left: 30, right: 30, bottom: 40,
                        child: Container(
                          height: 1,
                          color: AppColors.textMuted
                              .withValues(alpha: 0.2),
                        ),
                      ),
                      Positioned(
                        left: 30, bottom: 24,
                        child: Text(
                          'Signez ici',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textMuted
                                .withValues(alpha: 0.7),
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),

                // ── Actions ────────────────────────────────
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _saving
                            ? null
                            : () => widget.controller.clear(),
                        icon: const Icon(Icons.refresh_rounded,
                            size: 18),
                        label: const Text('Effacer'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 2,
                      child: ElevatedButton.icon(
                        onPressed: _saving ? null : _valider,
                        icon: _saving
                            ? const SizedBox(
                                width: 16, height: 16,
                                child: CircularProgressIndicator(
                                    color: Colors.white, strokeWidth: 2),
                              )
                            : const Icon(Icons.check_rounded, size: 18),
                        label: Text(_saving
                            ? 'Envoi…'
                            : 'Valider la signature'),
                      ),
                    ),
                  ],
                ),
              ],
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


class _VueSegmented extends StatelessWidget {
  final String vue;
  final ValueChanged<String> onChange;
  const _VueSegmented({required this.vue, required this.onChange});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
      child: Row(
        children: [
          Expanded(
            child: _SegBtn(
              label: 'À signer',
              icon: Icons.edit_document,
              active: vue == 'a_signer',
              onTap: () => onChange('a_signer'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _SegBtn(
              label: 'Signés',
              icon: Icons.verified_rounded,
              active: vue == 'signes',
              onTap: () => onChange('signes'),
            ),
          ),
        ],
      ),
    );
  }
}

class _SegBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool active;
  final VoidCallback onTap;
  const _SegBtn({
    required this.label,
    required this.icon,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? AppColors.parentPrimary : Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            border: Border.all(
              color: active ? Colors.transparent : AppColors.divider,
              width: 1.4,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 15,
                color: active ? Colors.white : AppColors.textSecondary,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                  color: active ? Colors.white : AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}




