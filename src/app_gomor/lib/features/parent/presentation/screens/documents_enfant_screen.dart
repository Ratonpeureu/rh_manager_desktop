// lib/features/parent/presentation/screens/documents_enfant_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:open_filex/open_filex.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Documents enfant
// ═══════════════════════════════════════════════════════════════════

class DocumentsEnfantScreen extends ConsumerStatefulWidget {
  final String eleveId;
  final String eleveNom;
  const DocumentsEnfantScreen({
    super.key,
    required this.eleveId,
    this.eleveNom = '',
  });

  @override
  ConsumerState<DocumentsEnfantScreen> createState() =>
      _DocumentsEnfantScreenState();
}

class _DocumentsEnfantScreenState
    extends ConsumerState<DocumentsEnfantScreen> {
  String? _typeFiltre;

  // ── Helpers type ──────────────────────────────────────
  static const _typeLabels = {
    'acte_naissance': 'Acte de naissance',
    'certificat_medical': 'Certificat médical',
    'bulletin_externe': 'Bulletin externe',
    'piece_identite_parent': 'Pièce d\'identité parent',
    'photo_identite': 'Photo d\'identité',
    'vaccination': 'Vaccination',
    'carte_scolaire': 'Carte scolaire',
  };

  static const _typeIcons = {
    'acte_naissance': Icons.description_rounded,
    'certificat_medical': Icons.medical_information_rounded,
    'bulletin_externe': Icons.school_rounded,
    'piece_identite_parent': Icons.badge_rounded,
    'photo_identite': Icons.portrait_rounded,
    'vaccination': Icons.vaccines_rounded,
    'carte_scolaire': Icons.credit_card_rounded,
  };

  static const _typeColors = {
    'acte_naissance': AppColors.parentPrimary,
    'certificat_medical': AppColors.danger,
    'bulletin_externe': AppColors.accentTeal,
    'piece_identite_parent': AppColors.accentNavy,
    'photo_identite': AppColors.accentPurple,
    'vaccination': AppColors.success,
    'carte_scolaire': AppColors.accentBlue,
  };

  static IconData typeIcon(String t) =>
      _typeIcons[t] ?? Icons.insert_drive_file_rounded;

  static String typeLabel(String t) => _typeLabels[t] ?? t;

  static Color typeColor(String t) =>
      _typeColors[t] ?? AppColors.accentOrange;

  void _setType(String? t) => setState(() => _typeFiltre = t);
  void _reset() => setState(() => _typeFiltre = null);

  @override
  Widget build(BuildContext context) {
    final docsAsync =
        ref.watch(documentsEnfantProvider(widget.eleveId));
    final repo = ref.read(parentRepositoryProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async =>
            ref.invalidate(documentsEnfantProvider(widget.eleveId)),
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
                      'Documents',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    docsAsync.maybeWhen(
                      data: (list) => Text(
                        widget.eleveNom.isNotEmpty
                            ? '${widget.eleveNom} · ${list.length} fichier${list.length > 1 ? 's' : ''}'
                            : '${list.length} fichier${list.length > 1 ? 's' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted,
                        ),
                      ),
                      orElse: () => widget.eleveNom.isNotEmpty
                          ? Text(
                              widget.eleveNom,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textMuted,
                              ),
                            )
                          : const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),

            // ═══════════════════════════════════════════════
            //  CONTENU
            // ═══════════════════════════════════════════════
            docsAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 88),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(
                      documentsEnfantProvider(widget.eleveId)),
                ),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return const SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyDocuments(),
                  );
                }

                // ── Filtre type ───────────────────────────
                final docsFiltres = _typeFiltre == null
                    ? list
                    : list
                        .where((d) =>
                            (d as Map)['type_document'] == _typeFiltre)
                        .toList();

                // ── Types disponibles (avec compte) ────────
                final typesMap = <String, int>{};
                for (final d in list) {
                  final t = ((d as Map)['type_document'] ?? 'autre')
                      .toString();
                  typesMap[t] = (typesMap[t] ?? 0) + 1;
                }

                // ── Groupement par type ───────────────────
                final grouped = _groupByType(docsFiltres);

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── Hero ─────────────────────────────
                      _DocumentsHero(
                        list: list,
                        typeFiltre: _typeFiltre,
                      ),

                      // ── Filtres types ────────────────────
                      if (typesMap.length > 1)
                        _FilterChips(
                          types: typesMap,
                          typeFiltre: _typeFiltre,
                          typeLabel: typeLabel,
                          typeColor: typeColor,
                          onSelect: _setType,
                          onReset: _reset,
                        ),

                      // ── Liste groupée par type ───────────
                      for (final entry in grouped.entries) ...[
                        _TypeSeparator(
                          type: entry.key,
                          count: entry.value.length,
                          icon: typeIcon(entry.key),
                          color: typeColor(entry.key),
                          label: typeLabel(entry.key),
                        ),
                        for (int i = 0; i < entry.value.length; i++)
                          Padding(
                            padding: EdgeInsets.only(
                              bottom:
                                  i < entry.value.length - 1 ? 10 : 4,
                            ),
                            child: _DocCard(
                              doc: entry.value[i],
                              index: i,
                              icon: typeIcon(entry.key),
                              color: typeColor(entry.key),
                              label: typeLabel(entry.key),
                              onOpen: () async {
                                final doc = entry.value[i];
                                final filename =
                                    (doc['nom_fichier_original'] ?? 'document').toString();
                                try {
                                  final path =
                                      await repo.downloadDocumentToTemp(
                                    eleveId: widget.eleveId,
                                    documentId: doc['id'] as String,
                                    filename: filename,
                                  );
                                  await OpenFilex.open(path);
                                } catch (e) {
                                  if (context.mounted) {
                                    showGomorSnack(
                                      context,
                                      'Impossible d\'ouvrir le document : $e',
                                      error: true,
                                    );
                                  }
                                }
                              },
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
    for (final d in list) {
      final t = ((d as Map)['type_document'] ?? 'autre').toString();
      map.putIfAbsent(t, () => []).add(d);
    }
    // Tri par ordre défini
    const ordre = [
      'carte_scolaire',
      'acte_naissance',
      'bulletin_externe',
      'certificat_medical',
      'vaccination',
      'photo_identite',
      'piece_identite_parent',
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
}

// ═══════════════════════════════════════════════════════════════════
//  HERO DOCUMENTS — pattern adaptatif
// ═══════════════════════════════════════════════════════════════════

class _DocumentsHero extends StatelessWidget {
  final List<dynamic> list;
  final String? typeFiltre;
  const _DocumentsHero({required this.list, required this.typeFiltre});

  @override
  Widget build(BuildContext context) {
    final total = list.length;

    // Nombre de types distincts
    final typesSet = <String>{};
    for (final d in list) {
      typesSet.add(((d as Map)['type_document'] ?? 'autre').toString());
    }
    final nbTypes = typesSet.length;

    // Date du document le plus récent
    DateTime? dernierAjout;
    for (final d in list) {
      final s = (d as Map)['created_at']?.toString();
      if (s == null) continue;
      final dt = DateTime.tryParse(s);
      if (dt == null) continue;
      if (dernierAjout == null || dt.isAfter(dernierAjout)) {
        dernierAjout = dt;
      }
    }

    // ── Choix du gradient selon l'état ────────────────────
    // Vert  : au moins 3 documents (dossier complet)
    // Orange: 1-2 documents (dossier en construction)
    // Violet: aucun document
    final Gradient gradient;
    final String statutLabel;
    final IconData statutIcon;

    if (total == 0) {
      gradient = AppGradients.parentHero;
      statutLabel = 'AUCUN DOCUMENT';
      statutIcon = Icons.folder_off_rounded;
    } else if (total >= 3) {
      gradient = AppGradients.green;
      statutLabel = 'DOSSIER COMPLET';
      statutIcon = Icons.folder_special_rounded;
    } else {
      gradient = AppGradients.orange;
      statutLabel = 'DOSSIER EN COURS';
      statutIcon = Icons.folder_open_rounded;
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
                                  ? 'Dossier élève'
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
                            if (total > 0) ...[
                              const SizedBox(height: 3),
                              Row(
                                children: [
                                  Icon(
                                    Icons.check_circle_rounded,
                                    color: Colors.white
                                        .withValues(alpha: 0.85),
                                    size: 11,
                                  ),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                      '$nbTypes type${nbTypes > 1 ? 's' : ''} de document${nbTypes > 1 ? 's' : ''}',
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
                          child: BookStackLargeurIllustration(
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
                                'DOCUMENTS AU DOSSIER',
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
                                        'fichier${total > 1 ? 's' : ''}',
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
                        if (dernierAjout != null)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color:
                                  Colors.white.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(
                                  AppRadius.pill),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.schedule_rounded,
                                  size: 12,
                                  color: Colors.white,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  'Récent',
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
                      if (dernierAjout != null)
                        _HeroPill(
                          icon: Icons.update_rounded,
                          label: 'Dernier ajout',
                          value: _formatShortDate(dernierAjout),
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
    final diff = now.difference(dt);
    if (diff.inDays == 0) return 'aujourd\'hui';
    if (diff.inDays == 1) return 'hier';
    if (diff.inDays < 7) return 'il y a ${diff.inDays}j';
    if (diff.inDays < 30) return 'il y a ${(diff.inDays / 7).floor()}sem';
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
  final Color Function(String) typeColor;
  final ValueChanged<String?> onSelect;
  final VoidCallback onReset;

  const _FilterChips({
    required this.types,
    required this.typeFiltre,
    required this.typeLabel,
    required this.typeColor,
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
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 8, 18, 6),
            child: Row(
              children: [
                const Icon(
                  Icons.filter_list_rounded,
                  size: 13,
                  color: AppColors.textMuted,
                ),
                const SizedBox(width: 6),
                const Text(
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
                  accent: typeColor(entry.key),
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
  final Color color;
  final String label;

  const _TypeSeparator({
    required this.type,
    required this.count,
    required this.icon,
    required this.color,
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
              color: color.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(6),
            ),
            alignment: Alignment.center,
            child: Icon(icon, size: 12, color: color),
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
            '$count fichier${count > 1 ? 's' : ''}',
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
//  CARTE DOCUMENT — animée + overflow-proof
// ═══════════════════════════════════════════════════════════════════

class _DocCard extends StatefulWidget {
  final Map<String, dynamic> doc;
  final int index;
  final IconData icon;
  final Color color;
  final String label;
  final VoidCallback onOpen;

  const _DocCard({
    required this.doc,
    required this.index,
    required this.icon,
    required this.color,
    required this.label,
    required this.onOpen,
  });

  @override
  State<_DocCard> createState() => _DocCardState();
}

class _DocCardState extends State<_DocCard>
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

  String _tailleLisible(int o) {
    if (o < 1024) return '$o o';
    if (o < 1024 * 1024) return '${(o / 1024).toStringAsFixed(0)} Ko';
    return '${(o / (1024 * 1024)).toStringAsFixed(1)} Mo';
  }

  @override
  Widget build(BuildContext context) {
    final d = widget.doc;
    final filename = (d['nom_fichier_original'] ?? '').toString();
    final taille = (d['taille_octets'] as num?)?.toInt() ?? 0;
    final date = d['created_at'] as String?;
    final extension = (d['extension'] ?? '').toString().toUpperCase();

    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            onTap: widget.onOpen,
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
                  // Icône du type
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          widget.color.withValues(alpha: 0.18),
                          widget.color.withValues(alpha: 0.08),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      widget.icon,
                      color: widget.color,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 14),

                  // Infos
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                filename.isEmpty ? widget.label : filename,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                ),
                              ),
                            ),
                            if (extension.isNotEmpty) ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: widget.color
                                      .withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  extension,
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.5,
                                    color: widget.color,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Text(
                              _tailleLisible(taille),
                              style: const TextStyle(
                                fontSize: 11,
                                color: AppColors.textMuted,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            if (date != null) ...[
                              const Text(
                                ' • ',
                                style: TextStyle(
                                  color: AppColors.textMuted,
                                  fontSize: 11,
                                ),
                              ),
                              Flexible(
                                child: Text(
                                  _formatDate(date),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: AppColors.textMuted,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),

                  // Bouton download
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: widget.color.withValues(alpha: 0.12),
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.download_rounded,
                      color: widget.color,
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

  String _formatDate(String iso) {
    try {
      final dt = DateTime.parse(iso);
      return '${dt.day.toString().padLeft(2, '0')}/'
          '${dt.month.toString().padLeft(2, '0')}/'
          '${dt.year}';
    } catch (_) {
      return iso.split('T').first;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE
// ═══════════════════════════════════════════════════════════════════

class _EmptyDocuments extends StatelessWidget {
  const _EmptyDocuments();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 10,
            child: BookStackLargeurIllustration(size: 170),
          ),
          const SizedBox(height: 24),
          Text(
            'Aucun document',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              'Les documents ajoutés au dossier de votre enfant apparaîtront ici.',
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
              'assets/images/books_face_alone/books_face_alone.png',
              width: 48,
              height: 48,
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Dossier élève',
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