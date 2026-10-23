// lib/features/parent/presentation/screens/messages_screen.dart
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/sheet_helpers.dart';
import '../providers/parent_providers.dart';
import '../../../../core/widgets/gomor_widgets.dart';
// ═══════════════════════════════════════════════════════════════════
//  PROVIDER — état d'archivage des conversations (local par appareil)
// ═══════════════════════════════════════════════════════════════════

class ArchivedConvsNotifier extends StateNotifier<Set<String>> {
  ArchivedConvsNotifier() : super({}) {
    _load();
  }

  static const _key = 'gomor_parent_archived_convs_v1';
  final _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<void> _load() async {
    try {
      final raw = await _storage.read(key: _key);
      if (raw != null) {
        state = (jsonDecode(raw) as List).cast<String>().toSet();
      }
    } catch (_) {}
  }

  String _k(String eleveId, String employeId) => '$eleveId::$employeId';

  bool isArchived(String eleveId, String employeId) =>
      state.contains(_k(eleveId, employeId));

  Future<void> archive(String eleveId, String employeId) async {
    state = {...state, _k(eleveId, employeId)};
    await _persist();
  }

  Future<void> unarchive(String eleveId, String employeId) async {
    state = state.where((x) => x != _k(eleveId, employeId)).toSet();
    await _persist();
  }

  Future<void> _persist() async {
    try {
      await _storage.write(key: _key, value: jsonEncode(state.toList()));
    } catch (_) {}
  }
}

final archivedConvsProvider =
    StateNotifierProvider<ArchivedConvsNotifier, Set<String>>((ref) {
  return ArchivedConvsNotifier();
});

// Toggle "voir les archives" — volatile, non persistant
final showArchivedProvider = StateProvider<bool>((ref) => false);

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN PRINCIPAL
// ═══════════════════════════════════════════════════════════════════

class MessagesScreen extends ConsumerStatefulWidget {
  const MessagesScreen({super.key});

  @override
  ConsumerState<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends ConsumerState<MessagesScreen> {
  @override
  Widget build(BuildContext context) {
    final enfantsAsync = ref.watch(mesEnfantsProvider);
    final showArchived = ref.watch(showArchivedProvider);

    return enfantsAsync.when(
      loading: () => const Scaffold(
        backgroundColor: AppColors.background,
        body: GomorSkeletonList(itemHeight: 100),
      ),
      error: (e, _) => Scaffold(
        backgroundColor: AppColors.background,
        body: GomorErrorView(
          message: e.toString(),
          onRetry: () => ref.invalidate(mesEnfantsProvider),
        ),
      ),
      data: (enfants) {
        if (enfants.isEmpty) {
          return const Scaffold(
            backgroundColor: AppColors.background,
            body: GomorEmptyView(
              message: 'Aucun enfant lié',
              subtitle: 'Liez un enfant pour contacter ses enseignants.',
              icon: Icons.school_rounded,
            ),
          );
        }

        final hasMultiple = enfants.length > 1;

        return Scaffold(
          backgroundColor: AppColors.background,
          body: RefreshIndicator(
            color: AppColors.parentPrimary,
            onRefresh: () async {
              for (final e in enfants) {
                ref.invalidate(enseignantsContactablesProvider(
                    e['eleve_id'] as String));
              }
              ref.invalidate(mesEnfantsProvider);
            },
            child: CustomScrollView(
              physics: const BouncingScrollPhysics(
                parent: AlwaysScrollableScrollPhysics(),
              ),
              slivers: [
                // ── HEADER ────────────────────────────────
                SliverAppBar(
                  pinned: true,
                  expandedHeight: 90,
                  backgroundColor: AppColors.background,
                  surfaceTintColor: Colors.transparent,
                  elevation: 0,
                  automaticallyImplyLeading: false,
                  actions: [_buildAppBarMenu(context, showArchived)],
                  flexibleSpace: FlexibleSpaceBar(
                    titlePadding:
                        const EdgeInsets.fromLTRB(20, 0, 60, 14),
                    title: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          showArchived ? 'Archives' : 'Messagerie',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.4,
                          ),
                        ),
                        Text(
                          showArchived
                              ? 'Conversations archivées'
                              : hasMultiple
                                  ? 'Échangez avec les profs de vos enfants'
                                  : 'Contactez les enseignants de votre enfant',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── Hero global ────────────────────
                      if (!showArchived)
                        _MessagerieHero(nbEnfants: enfants.length),
                      if (showArchived) _ArchiveHero(),

                      // ── Sections par enfant ────────────
                      ..._buildChildrenSections(
                        context,
                        enfants: enfants,
                        hasMultiple: hasMultiple,
                        showArchived: showArchived,
                      ),

                      // ── État vide archives ─────────────
                      if (showArchived) _buildArchiveEmptyHint(enfants),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  // ── Menu 3 points ─────────────────────────────────────────
  Widget _buildAppBarMenu(BuildContext context, bool showArchived) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: Material(
        color: Colors.white,
        shape: const CircleBorder(),
        child: PopupMenuButton<String>(
          icon: const Icon(Icons.more_vert_rounded, size: 20),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          onSelected: (v) {
            if (v == 'toggle_archive') {
              ref.read(showArchivedProvider.notifier).state = !showArchived;
            }
          },
          itemBuilder: (_) => [
            PopupMenuItem(
              value: 'toggle_archive',
              child: Row(
                children: [
                  Icon(
                    showArchived
                        ? Icons.mark_chat_unread_rounded
                        : Icons.archive_rounded,
                    size: 18,
                    color: AppColors.parentPrimary,
                  ),
                  const SizedBox(width: 10),
                  Text(
                    showArchived
                        ? 'Voir les actives'
                        : 'Voir les archives',
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Sections par enfant ───────────────────────────────────
  List<Widget> _buildChildrenSections(
    BuildContext context, {
    required List<dynamic> enfants,
    required bool hasMultiple,
    required bool showArchived,
  }) {
    final widgets = <Widget>[];

    for (int i = 0; i < enfants.length; i++) {
      final e = enfants[i] as Map<String, dynamic>;
      final eleveId = e['eleve_id'] as String;

      widgets.add(const SizedBox(height: 20));
      if (hasMultiple) {
        widgets.add(_EnfantSectionHeader(enfant: e, index: i));
        widgets.add(const SizedBox(height: 10));
      }
      widgets.add(
        _EnseignantsSection(
          eleveId: eleveId,
          eleveNom: '${e['prenom']} ${e['nom']}'.trim(),
          showArchived: showArchived,
          onOpen: (enseignant) => _openConversation(
            context,
            eleveId: eleveId,
            eleveNom: '${e['prenom']} ${e['nom']}'.trim(),
            enseignant: enseignant,
          ),
        ),
      );
    }

    return widgets;
  }

  // ── Indice archives vides ─────────────────────────────────
  Widget _buildArchiveEmptyHint(List<dynamic> enfants) {
    final archiveNotifier = ref.read(archivedConvsProvider.notifier);

    // Compter les archives totales
    int total = 0;
    for (final e in enfants) {
      final eleveId = (e as Map)['eleve_id'] as String;
      // On compte via les clés stockées
      for (final k in ref.read(archivedConvsProvider)) {
        if (k.startsWith('$eleveId::')) total++;
      }
    }

    if (total > 0) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(top: 32),
      child: Column(
        children: [
          const GomorFloat(
            amplitude: 8,
            child: SettingIllustration(size: 140),
          ),
          const SizedBox(height: 20),
          const Text(
            'Aucune conversation archivée',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.textPrimary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 6),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 24),
            child: Text(
              'Balayez une conversation vers la gauche pour l\'archiver.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 12.5,
                color: AppColors.textSecondary,
                height: 1.4,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _openConversation(
    BuildContext context, {
    required String eleveId,
    required String eleveNom,
    required Map<String, dynamic> enseignant,
  }) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      isDismissible: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ConversationSheet(
        eleveId: eleveId,
        eleveNom: eleveNom,
        enseignant: enseignant,
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO ARCHIVES
// ═══════════════════════════════════════════════════════════════════

class _ArchiveHero extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 8, bottom: 6),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF64748B), Color(0xFF334155)],
        ),
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: AppColors.textMuted.withValues(alpha: 0.3),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.18),
              shape: BoxShape.circle,
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.35),
                width: 2,
              ),
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.archive_rounded,
              color: Colors.white,
              size: 22,
            ),
          ),
          const SizedBox(width: 14),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'ARCHIVES',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.2,
                    color: Colors.white70,
                  ),
                ),
                SizedBox(height: 3),
                Text(
                  'Conversations rangées',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                    letterSpacing: -0.4,
                    height: 1.15,
                  ),
                ),
                SizedBox(height: 3),
                Text(
                  'Balayez vers la droite pour restaurer',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: Colors.white70,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HEADER SECTION ENFANT
// ═══════════════════════════════════════════════════════════════════

class _EnfantSectionHeader extends StatelessWidget {
  final Map<String, dynamic> enfant;
  final int index;

  const _EnfantSectionHeader({required this.enfant, required this.index});

  @override
  Widget build(BuildContext context) {
    final prenom = (enfant['prenom'] ?? '').toString();
    final nom = (enfant['nom'] ?? '').toString();
    final nomComplet = '$prenom $nom'.trim();
    final sexe = (enfant['sexe'] ?? 'M').toString();
    final photo = enfant['photo_url'] as String?;
    final classeLibelle = (enfant['classe'] is Map)
        ? (enfant['classe']['libelle']?.toString())
        : null;

    final accents = [
      AppColors.parentPrimary,
      AppColors.accentTeal,
      AppColors.accentOrange,
      AppColors.accentPink,
      AppColors.accentPurple,
      AppColors.accentBlue,
    ];
    final accent = accents[index % accents.length];

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
      child: Row(
        children: [
          GomorChildAvatar(
            photoUrl: photo,
            sexe: sexe,
            accent: accent,
            size: 38,
            ring: true,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  nomComplet.isEmpty ? 'Enfant' : nomComplet,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: AppColors.textPrimary,
                  ),
                ),
                if (classeLibelle != null && classeLibelle.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    classeLibelle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: accent,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SECTION ENSEIGNANTS D'UN ENFANT
// ═══════════════════════════════════════════════════════════════════

class _EnseignantsSection extends ConsumerWidget {
  final String eleveId;
  final String eleveNom;
  final bool showArchived;
  final void Function(Map<String, dynamic> enseignant) onOpen;

  const _EnseignantsSection({
    required this.eleveId,
    required this.eleveNom,
    required this.showArchived,
    required this.onOpen,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(enseignantsContactablesProvider(eleveId));
    final archivedState = ref.watch(archivedConvsProvider);
    final archiveNotifier = ref.read(archivedConvsProvider.notifier);

    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.symmetric(vertical: 8),
        child: GomorSkeletonList(itemHeight: 84, count: 3),
      ),
      error: (e, _) => GomorErrorView(
        message: e.toString(),
        onRetry: () =>
            ref.invalidate(enseignantsContactablesProvider(eleveId)),
      ),
      data: (data) {
        final allProfs = (data['enseignants'] as List? ?? [])
            .cast<Map<String, dynamic>>();

        // ── Filtrage archive ─────────────────────────────
        final profs = allProfs.where((p) {
          final employeId = p['employe_id'] as String? ?? '';
          final isArchived =
              archivedState.contains('$eleveId::$employeId');
          return showArchived ? isArchived : !isArchived;
        }).toList();

        // ── Tri : dernier message le plus récent en haut ─
        profs.sort((a, b) {
          final da = a['derniere_date'] as String?;
          final db = b['derniere_date'] as String?;
          if (da == null && db == null) return 0;
          if (da == null) return 1;
          if (db == null) return -1;
          return db.compareTo(da); // desc
        });

        if (profs.isEmpty) {
          if (showArchived) return const SizedBox.shrink();
          return _EmptyEnseignantsCard();
        }

        return Column(
          children: [
            for (int i = 0; i < profs.length; i++)
              Padding(
                padding: EdgeInsets.only(
                  bottom: i < profs.length - 1 ? 10 : 0,
                ),
                child: _FadeSlideIn(
                  delay: 60 * i,
                  child: _SwipeableEnseignantCard(
                    enseignant: profs[i],
                    eleveId: eleveId,
                    isArchived: showArchived,
                    onArchive: () {
                      archiveNotifier.archive(
                          eleveId, profs[i]['employe_id'] as String);
                      showGomorSnack(
                        context,
                        '${profs[i]['nom_complet']} archivé',
                        icon: Icons.archive_rounded,
                      );
                    },
                    onUnarchive: () {
                      archiveNotifier.unarchive(
                          eleveId, profs[i]['employe_id'] as String);
                      showGomorSnack(
                        context,
                        '${profs[i]['nom_complet']} restauré',
                        icon: Icons.unarchive_rounded,
                      );
                    },
                    onTap: () => onOpen(profs[i]),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _EmptyEnseignantsCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: const [
          GomorIconBadge(
            icon: Icons.school_rounded,
            color: AppColors.textMuted,
            size: 40,
          ),
          SizedBox(width: 12),
          Expanded(
            child: Text(
              'Aucun enseignant affecté pour le moment.',
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SWIPE-TO-ARCHIVE WRAPPER
// ═══════════════════════════════════════════════════════════════════

class _SwipeableEnseignantCard extends StatelessWidget {
  final Map<String, dynamic> enseignant;
  final String eleveId;
  final bool isArchived;
  final VoidCallback onArchive;
  final VoidCallback onUnarchive;
  final VoidCallback onTap;

  const _SwipeableEnseignantCard({
    required this.enseignant,
    required this.eleveId,
    required this.isArchived,
    required this.onArchive,
    required this.onUnarchive,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Dismissible(
      key: ValueKey('${eleveId}::${enseignant['employe_id']}'),
      direction: isArchived
          ? DismissDirection.startToEnd
          : DismissDirection.endToStart,
      confirmDismiss: (_) async {
        if (isArchived) {
          onUnarchive();
        } else {
          onArchive();
        }
        return false; // on ne veut pas retirer visuellement — le state gère
      },
      background: _buildSwipeBg(
        alignment: Alignment.centerLeft,
        color: AppColors.success,
        icon: Icons.unarchive_rounded,
        label: 'Restaurer',
      ),
      secondaryBackground: _buildSwipeBg(
        alignment: Alignment.centerRight,
        color: AppColors.accentOrange,
        icon: Icons.archive_rounded,
        label: 'Archiver',
      ),
      child: _EnseignantCard(
        enseignant: enseignant,
        isArchived: isArchived,
        onTap: onTap,
      ),
    );
  }

  Widget _buildSwipeBg({
    required Alignment alignment,
    required Color color,
    required IconData icon,
    required String label,
  }) {
    return Container(
      alignment: alignment,
      padding: const EdgeInsets.symmetric(horizontal: 20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            color.withValues(alpha: 0.85),
            color,
          ],
        ),
        borderRadius: BorderRadius.circular(AppRadius.xl),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 22),
          const SizedBox(width: 8),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 13,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.1,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CARTE ENSEIGNANT — moderne avec tags non-lus
// ═══════════════════════════════════════════════════════════════════

class _EnseignantCard extends StatelessWidget {
  final Map<String, dynamic> enseignant;
  final bool isArchived;
  final VoidCallback onTap;

  const _EnseignantCard({
    required this.enseignant,
    required this.isArchived,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final nomComplet = enseignant['nom_complet']?.toString() ?? '—';
    final photoB64 = enseignant['photo_b64'] as String?;
    final poste = enseignant['poste']?.toString() ?? '';
    final matieres = (enseignant['matieres'] as List?) ?? [];
    final nbNonLus = (enseignant['non_lus'] as int?) ?? 0;
    final dernier = enseignant['dernier_message'] as String?;
    final derniereDate = enseignant['derniere_date'] as String?;
    final hasUnread = nbNonLus > 0;

    final matiereLabel = matieres.length == 1
        ? (matieres.first as Map)['libelle']?.toString() ?? ''
        : matieres.length > 1
            ? '${matieres.length} matières'
            : '';

    // Style adapté si archivé
    final accent = isArchived ? AppColors.textMuted : AppColors.parentPrimary;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(
              color: hasUnread && !isArchived
                  ? accent.withValues(alpha: 0.4)
                  : AppColors.divider,
              width: hasUnread && !isArchived ? 1.6 : 1,
            ),
            boxShadow: hasUnread && !isArchived
                ? AppShadows.colored(accent, alpha: 0.14)
                : AppShadows.soft,
          ),
          child: Row(
            children: [
              // ── Avatar + badge non-lus ────────────────
              Stack(
                clipBehavior: Clip.none,
                children: [
                  Opacity(
                    opacity: isArchived ? 0.55 : 1.0,
                    child: GomorTeacherAvatar(
                      photoB64: photoB64,
                      size: 52,
                      ring: !isArchived,
                    ),
                  ),
                  if (hasUnread && !isArchived)
                    Positioned(
                      right: -3,
                      top: -3,
                      child: _UnreadBadge(count: nbNonLus),
                    ),
                ],
              ),
              const SizedBox(width: 14),

              // ── Contenu ────────────────────────────────
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Ligne 1 : nom + date relative
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            nomComplet,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: hasUnread
                                  ? FontWeight.w800
                                  : FontWeight.w700,
                              letterSpacing: -0.2,
                              color: isArchived
                                  ? AppColors.textSecondary
                                  : AppColors.textPrimary,
                            ),
                          ),
                        ),
                        if (hasUnread && !isArchived)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 8, vertical: 3),
                            margin: const EdgeInsets.only(left: 6),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [
                                  Color(0xFFFF5757),
                                  Color(0xFFE13D3D),
                                ],
                              ),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.danger
                                      .withValues(alpha: 0.3),
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Text(
                              'NOUVEAU',
                              style: const TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                                letterSpacing: 0.6,
                              ),
                            ),
                          ),
                        const SizedBox(width: 6),
                        if (derniereDate != null)
                          Text(
                            _formatRelative(derniereDate),
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: hasUnread && !isArchived
                                  ? AppColors.parentPrimary
                                  : AppColors.textMuted,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 3),

                    // Ligne 2 : matière · poste
                    if (matiereLabel.isNotEmpty)
                      Row(
                        children: [
                          Icon(
                            matieres.length > 1
                                ? Icons.auto_stories_rounded
                                : Icons.menu_book_rounded,
                            size: 11,
                            color: accent,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              matiereLabel,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: accent,
                              ),
                            ),
                          ),
                          if (poste.isNotEmpty) ...[
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                '· $poste',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                  color: AppColors.textMuted,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    const SizedBox(height: 5),

                    // Ligne 3 : dernier message
                    Text(
                      dernier != null && dernier.isNotEmpty
                          ? dernier
                          : 'Aucun message pour le moment',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: hasUnread
                            ? FontWeight.w700
                            : FontWeight.w500,
                        color: dernier != null
                            ? (hasUnread
                                ? AppColors.textPrimary
                                : AppColors.textSecondary)
                            : AppColors.textMuted,
                        fontStyle: dernier == null
                            ? FontStyle.italic
                            : FontStyle.normal,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              // ── Flèche ou icône archive ────────────────
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(
                  isArchived
                      ? Icons.unarchive_rounded
                      : Icons.arrow_forward_rounded,
                  color: accent,
                  size: 16,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _formatRelative(String iso) {
    try {
      final d = DateTime.parse(iso);
      final now = DateTime.now();
      final diff = now.difference(d);
      if (diff.inMinutes < 1) return 'à l\'instant';
      if (diff.inHours < 1) return '${diff.inMinutes}min';
      if (diff.inDays < 1) return '${diff.inHours}h';
      if (diff.inDays < 7) return '${diff.inDays}j';
      return Formatters.date(iso);
    } catch (_) {
      return '';
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BADGE NON-LUS — pulsant
// ═══════════════════════════════════════════════════════════════════

class _UnreadBadge extends StatefulWidget {
  final int count;
  const _UnreadBadge({required this.count});

  @override
  State<_UnreadBadge> createState() => _UnreadBadgeState();
}

class _UnreadBadgeState extends State<_UnreadBadge>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
    _scale = Tween<double>(begin: 1.0, end: 1.1).animate(
      CurvedAnimation(parent: _c, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final label = widget.count > 99 ? '99+' : '${widget.count}';
    return ScaleTransition(
      scale: _scale,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [Color(0xFFFF5757), Color(0xFFE13D3D)],
          ),
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: Colors.white, width: 2),
          boxShadow: [
            BoxShadow(
              color: AppColors.danger.withValues(alpha: 0.4),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            color: Colors.white,
            height: 1.1,
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO GLOBAL
// ═══════════════════════════════════════════════════════════════════

class _MessagerieHero extends StatelessWidget {
  final int nbEnfants;
  const _MessagerieHero({required this.nbEnfants});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 8, bottom: 6),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.parentHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.parentPrimary),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            Positioned(
              right: -20,
              top: -30,
              child: Container(
                width: 130,
                height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 30,
              bottom: -50,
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
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius:
                                BorderRadius.circular(AppRadius.pill),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.bolt_rounded,
                                color: Colors.white,
                                size: 11,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                nbEnfants > 1
                                    ? 'MESSAGERIE MULTI-ENFANTS'
                                    : 'RÉPONSE RAPIDE',
                                style: TextStyle(
                                  color:
                                      Colors.white.withValues(alpha: 0.9),
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 10),
                        const Text(
                          'Échangez avec les profs',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            height: 1.2,
                            letterSpacing: -0.4,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          nbEnfants > 1
                              ? 'Glissez vers la gauche pour archiver.'
                              : 'Glissez une conversation pour l\'archiver.',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w500,
                            height: 1.35,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  const SizedBox(
                    width: 100,
                    height: 100,
                    child: FittedBox(
                      child: MessagerieIllustration(size: 100),
                    ),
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
//  CONVERSATION — WhatsApp style
// ═══════════════════════════════════════════════════════════════════

class _ConversationSheet extends ConsumerStatefulWidget {
  final String eleveId;
  final String eleveNom;
  final Map<String, dynamic> enseignant;

  const _ConversationSheet({
    required this.eleveId,
    required this.eleveNom,
    required this.enseignant,
  });

  @override
  ConsumerState<_ConversationSheet> createState() =>
      _ConversationSheetState();
}

class _ConversationSheetState extends ConsumerState<_ConversationSheet> {
  final _scrollCtrl = ScrollController();
  final _messageCtrl = TextEditingController();
  final _focusNode = FocusNode();

  String? _motifChoisi;
  bool _sending = false;

  static const _suggestions = [
    ('note', 'Note', Icons.grade_rounded),
    ('devoir', 'Devoir', Icons.assignment_rounded),
    ('comportement', 'Comportement', Icons.psychology_rounded),
    ('difficulte', 'Difficulté', Icons.help_outline_rounded),
    ('absence', 'Absence', Icons.event_busy_rounded),
  ];

  @override
  void initState() {
    super.initState();
    _messageCtrl.addListener(_onTextChanged);
  }

  @override
  void dispose() {
    _messageCtrl.removeListener(_onTextChanged);
    _messageCtrl.dispose();
    _focusNode.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _onTextChanged() {
    if (mounted) setState(() {});
  }

  void _invalidateAll() {
    ref.invalidate(messagesEnseignantProvider((
      eleveId: widget.eleveId,
      employeId: widget.enseignant['employe_id'] as String,
    )));
    ref.invalidate(enseignantsContactablesProvider(widget.eleveId));
  }

  void _scrollToBottom({bool animated = true}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        final target = _scrollCtrl.position.maxScrollExtent;
        if (animated) {
          _scrollCtrl.animateTo(
            target,
            duration: const Duration(milliseconds: 280),
            curve: Curves.easeOut,
          );
        } else {
          _scrollCtrl.jumpTo(target);
        }
      }
    });
  }

  Future<void> _envoyer() async {
    final contenu = _messageCtrl.text.trim();
    if (contenu.isEmpty || _sending) return;

    final sujet = _sujetLabel(_motifChoisi ?? 'message');

    setState(() => _sending = true);
    try {
      await ref.read(parentRepositoryProvider).envoyerMessageEnseignant(
            widget.eleveId,
            employeId: widget.enseignant['employe_id'] as String,
            sujet: sujet,
            contenu: contenu,
            motifCategorie: _motifChoisi,
            
          );

      _messageCtrl.clear();
      _focusNode.unfocus();
      _invalidateAll();
      Future.delayed(const Duration(milliseconds: 300),
          () => _scrollToBottom());
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  String _sujetLabel(String code) {
    switch (code) {
      case 'note':
        return 'Question sur une note';
      case 'devoir':
        return 'Question sur un devoir';
      case 'comportement':
        return 'Comportement en classe';
      case 'difficulte':
        return 'Difficulté pédagogique';
      case 'absence':
        return 'Absence ou retard';
      default:
        return 'Message';
    }
  }

  Future<void> _marquerLu(List<dynamic> messages) async {
    final nonLus = messages
        .where((m) =>
            (m as Map)['lu'] != true &&
            m['expediteur_type'] == 'etablissement')
        .toList();
    if (nonLus.isEmpty) return;
    for (final m in nonLus) {
      try {
        await ref
            .read(parentRepositoryProvider)
            .marquerLuEnseignant((m as Map)['id']);
      } catch (_) {}
    }
    ref.invalidate(enseignantsContactablesProvider(widget.eleveId));
  }

  @override
  Widget build(BuildContext context) {
    final nom = widget.enseignant['nom_complet']?.toString() ?? '—';
    final photoB64 = widget.enseignant['photo_b64'] as String?;
    final matieres = (widget.enseignant['matieres'] as List?) ?? [];
    final matiereLabel = matieres.length == 1
        ? (matieres.first as Map)['libelle']?.toString() ?? ''
        : matieres.length > 1
            ? '${matieres.length} matières'
            : '';
    final poste = widget.enseignant['poste']?.toString() ?? '';

    final messagesAsync = ref.watch(messagesEnseignantProvider((
      eleveId: widget.eleveId,
      employeId: widget.enseignant['employe_id'] as String,
    )));

    ref.listen<AsyncValue<List<dynamic>>>(
      messagesEnseignantProvider((
        eleveId: widget.eleveId,
        employeId: widget.enseignant['employe_id'] as String,
      )),
      (previous, next) {
        next.whenData((list) {
          if (list.isNotEmpty) {
            _marquerLu(list);
            _scrollToBottom();
          }
        });
      },
    );

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.92,
        maxChildSize: 0.96,
        minChildSize: 0.5,
        expand: false,
        builder: (_, __) => Column(
          children: [
            // Handle
            const SizedBox(height: 10),
            Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.divider,
                borderRadius: BorderRadius.circular(99),
              ),
            ),
            const SizedBox(height: 14),

            // Header
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                children: [
                  GomorTeacherAvatar(
                    photoB64: photoB64,
                    size: 48,
                    ring: true,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          nom,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                          ),
                        ),
                        Text(
                          [
                            if (matiereLabel.isNotEmpty) matiereLabel,
                            if (poste.isNotEmpty) poste,
                            'Concernant ${widget.eleveNom}',
                          ].join(' · '),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => Navigator.pop(context),
                      child: const Padding(
                        padding: EdgeInsets.all(8),
                        child: Icon(Icons.close_rounded, size: 18),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            const Divider(height: 1, color: AppColors.divider),

            // Messages
            Expanded(
              child: messagesAsync.when(
                loading: () => const Center(child: GomorLoading()),
                error: (e, _) => GomorErrorView(
                  message: e.toString(),
                  onRetry: _invalidateAll,
                ),
                data: (messages) {
                  final isEmpty = messages.isEmpty;
                  return Column(
                    children: [
                      if (isEmpty) _buildMotifBar(),
                      Expanded(
                        child: isEmpty
                            ? _EmptyConversationState(
                                enseignantNom: nom,
                                eleveNom: widget.eleveNom,
                              )
                            : ListView.builder(
                                controller: _scrollCtrl,
                                padding: const EdgeInsets.fromLTRB(
                                    20, 16, 20, 8),
                                itemCount: messages.length,
                                itemBuilder: (_, i) {
                                  final m =
                                      messages[i] as Map<String, dynamic>;
                                  return Padding(
                                    padding: EdgeInsets.only(
                                      bottom: i < messages.length - 1
                                          ? 12
                                          : 0,
                                    ),
                                    child: _MessageBubble(
                                      message: m,
                                      isMine:
                                          m['expediteur_type'] == 'parent',
                                    ),
                                  );
                                },
                              ),
                      ),
                    ],
                  );
                },
              ),
            ),

            // Composer
            _buildComposer(context),
          ],
        ),
      ),
    );
  }

  Widget _buildMotifBar() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.only(left: 4, bottom: 8),
            child: Text(
              'MOTIF DU CONTACT',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.1,
                color: AppColors.textMuted,
              ),
            ),
          ),
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _suggestions.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final (code, label, icon) = _suggestions[i];
                final active = _motifChoisi == code;
                return GestureDetector(
                  onTap: () => setState(
                      () => _motifChoisi = active ? null : code),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    curve: Curves.easeOutCubic,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      gradient: active ? AppGradients.parentHero : null,
                      color: active ? null : Colors.white,
                      borderRadius:
                          BorderRadius.circular(AppRadius.pill),
                      border: Border.all(
                        color: active
                            ? Colors.transparent
                            : AppColors.divider,
                        width: 1.2,
                      ),
                      boxShadow: active
                          ? AppShadows.colored(
                              AppColors.parentPrimary,
                              alpha: 0.25)
                          : null,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          icon,
                          size: 13,
                          color: active
                              ? Colors.white
                              : AppColors.textSecondary,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          label,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: active
                                ? Colors.white
                                : AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildComposer(BuildContext context) {
    final canSend = _messageCtrl.text.trim().isNotEmpty && !_sending;

    return Container(
      padding: EdgeInsets.fromLTRB(
        14,
        10,
        14,
        sheetBottomInset(context, extra: 8),
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(
          top: BorderSide(
            color: AppColors.divider.withValues(alpha: 0.6),
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: AppColors.surfaceAlt,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: AppColors.divider),
              ),
              child: TextField(
                controller: _messageCtrl,
                focusNode: _focusNode,
                minLines: 1,
                maxLines: 5,
                textCapitalization: TextCapitalization.sentences,
                keyboardType: TextInputType.multiline,
                style: const TextStyle(
                  fontSize: 14,
                  height: 1.35,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textPrimary,
                ),
                decoration: const InputDecoration(
                  hintText: 'Écrire un message…',
                  hintStyle: TextStyle(
                    fontSize: 14,
                    color: AppColors.textMuted,
                    fontWeight: FontWeight.w500,
                  ),
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: canSend ? _envoyer : null,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                gradient: canSend ? AppGradients.parentHero : null,
                color: canSend ? null : AppColors.divider,
                shape: BoxShape.circle,
                boxShadow: canSend
                    ? AppShadows.colored(AppColors.parentPrimary,
                        alpha: 0.35)
                    : null,
              ),
              alignment: Alignment.center,
              child: _sending
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2.2,
                      ),
                    )
                  : Icon(
                      Icons.send_rounded,
                      color: canSend
                          ? Colors.white
                          : AppColors.textMuted,
                      size: 20,
                    ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTAT VIDE — première conversation
// ═══════════════════════════════════════════════════════════════════

class _EmptyConversationState extends StatelessWidget {
  final String enseignantNom;
  final String eleveNom;

  const _EmptyConversationState({
    required this.enseignantNom,
    required this.eleveNom,
  });

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 12),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 8,
            child: MessagerieIllustration(size: 110),
          ),
          const SizedBox(height: 16),
          const Text(
            'Démarrez la conversation',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.textPrimary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 6),
          Text(
            'Écrivez directement à $enseignantNom au sujet de $eleveNom.',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 12.5,
              height: 1.4,
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BULLE DE MESSAGE
// ═══════════════════════════════════════════════════════════════════

class _MessageBubble extends StatelessWidget {
  final Map<String, dynamic> message;
  final bool isMine;

  const _MessageBubble({required this.message, required this.isMine});

  @override
  Widget build(BuildContext context) {
    final contenu = message['contenu']?.toString() ?? '';
    final sujet = message['sujet']?.toString() ?? '';
    final date = message['created_at']?.toString();

    return Row(
      mainAxisAlignment:
          isMine ? MainAxisAlignment.end : MainAxisAlignment.start,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (!isMine) ...[
          Container(
            width: 28,
            height: 28,
            margin: const EdgeInsets.only(right: 8),
            decoration: BoxDecoration(
              gradient: AppGradients.purpleSoft,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.school_rounded,
              size: 14,
              color: AppColors.parentPrimary,
            ),
          ),
        ],
        Flexible(
          child: Container(
            padding: const EdgeInsets.symmetric(
              horizontal: 14,
              vertical: 10,
            ),
            decoration: BoxDecoration(
              gradient: isMine ? AppGradients.parentHero : null,
              color: isMine ? null : Colors.white,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(16),
                topRight: const Radius.circular(16),
                bottomLeft: Radius.circular(isMine ? 16 : 4),
                bottomRight: Radius.circular(isMine ? 4 : 16),
              ),
              border:
                  isMine ? null : Border.all(color: AppColors.divider),
              boxShadow: isMine
                  ? AppShadows.colored(AppColors.parentPrimary,
                      alpha: 0.2)
                  : AppShadows.soft,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                if (sujet.isNotEmpty && sujet != 'Message') ...[
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.label_rounded,
                        size: 11,
                        color: isMine
                            ? Colors.white.withValues(alpha: 0.85)
                            : AppColors.parentPrimary,
                      ),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          sujet,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.1,
                            color: isMine
                                ? Colors.white.withValues(alpha: 0.9)
                                : AppColors.parentPrimary,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                ],
                Text(
                  contenu,
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.4,
                    fontWeight: FontWeight.w500,
                    color: isMine ? Colors.white : AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      date != null ? Formatters.dateTime(date) : '',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: isMine
                            ? Colors.white.withValues(alpha: 0.75)
                            : AppColors.textMuted,
                      ),
                    ),
                    if (isMine) ...[
                      const SizedBox(width: 6),
                      Icon(
                        message['lu'] == true
                            ? Icons.done_all_rounded
                            : Icons.done_rounded,
                        size: 12,
                        color: Colors.white.withValues(alpha: 0.85),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ANIMATION — fade + slide entrée
// ═══════════════════════════════════════════════════════════════════

class _FadeSlideIn extends StatefulWidget {
  final Widget child;
  final int delay;
  const _FadeSlideIn({required this.child, this.delay = 0});

  @override
  State<_FadeSlideIn> createState() => _FadeSlideInState();
}

class _FadeSlideInState extends State<_FadeSlideIn>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 480),
    );
    _fade = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _ctrl, curve: Curves.easeOutCubic));
    Future.delayed(Duration(milliseconds: widget.delay), () {
      if (mounted) _ctrl.forward();
    });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: widget.child,
      ),
    );
  }
}