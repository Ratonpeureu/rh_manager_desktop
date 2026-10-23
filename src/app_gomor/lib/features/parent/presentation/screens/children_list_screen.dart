// lib/features/parent/presentation/screens/children_list_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/gomor_widgets.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN D'ACCUEIL PARENT
//  - Accordéon par établissement
//  - Widgets simplifiés (ajout / suppression / réordonnancement clair)
//  - Avatars enfants illustrés
// ═══════════════════════════════════════════════════════════════════

class ChildrenListScreen extends ConsumerStatefulWidget {
  const ChildrenListScreen({super.key});

  @override
  ConsumerState<ChildrenListScreen> createState() =>
      _ChildrenListScreenState();
}

class _ChildrenListScreenState extends ConsumerState<ChildrenListScreen> {
  bool _editMode = false;
  String? _switchingId;
  final Set<String> _collapsedEtabs = {};

  List<dynamic>? _optimisticWidgets;

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final profile = auth.parentProfile ?? const {};
    final prenom = (profile['prenom'] ?? '').toString().trim();

    final etabsAsync = ref.watch(parentEtablissementsProvider);
    final enfantsAsync = ref.watch(mesEnfantsProvider);
    final widgetsDataAsync = ref.watch(widgetsDataProvider);
    final hasEtab = auth.entrepriseActiveId != null;
    final hasChild = (enfantsAsync.valueOrNull ?? const []).isNotEmpty;
    final setupComplete = hasEtab && hasChild;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(parentEtablissementsProvider);
          ref.invalidate(mesEnfantsProvider);
          ref.invalidate(widgetsDataProvider);
          ref.invalidate(widgetsConfigProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ══════════════════════════════════════════════
            //  HEADER
            // ══════════════════════════════════════════════
            SliverAppBar(
              pinned: true,
              expandedHeight: 108,
              backgroundColor: AppColors.background,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              automaticallyImplyLeading: false,
              actions: [
                if (!_editMode) ...[
                  // Icône — Connecter un établissement (toujours actif)
                  Padding(
                    padding: const EdgeInsets.only(right: 4),
                    child: Material(
                      color: Colors.white,
                      shape: const CircleBorder(),
                      child: InkWell(
                        customBorder: const CircleBorder(),
                        onTap: () => context.push('/parent/connect-ecole'),
                        child: const Padding(
                          padding: EdgeInsets.all(10),
                          child: Icon(
                            Icons.school_rounded,
                            size: 18,
                            color: AppColors.parentPrimary,
                          ),
                        ),
                      ),
                    ),
                  ),
                  // Icône — Personnalisation widgets (grisée si setup incomplet)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: Material(
                      color: setupComplete ? Colors.white : AppColors.surfaceAlt,
                      shape: const CircleBorder(),
                      child: InkWell(
                        customBorder: const CircleBorder(),
                        onTap: setupComplete
                            ? () => setState(() => _editMode = true)
                            : null,
                        child: Padding(
                          padding: const EdgeInsets.all(10),
                          child: Icon(
                            Icons.dashboard_customize_rounded,
                            size: 18,
                            color: setupComplete
                                ? AppColors.parentPrimary
                                : AppColors.textMuted,
                          ),
                        ),
                      ),
                    ),
                  ),
                ] else
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: Material(
                      color: AppColors.parentPrimary,
                      borderRadius: BorderRadius.circular(AppRadius.pill),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                        onTap: () => setState(() => _editMode = false),
                        child: const Padding(
                          padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                          child: Row(
                            children: [
                              Icon(Icons.check_rounded, size: 16, color: Colors.white),
                              SizedBox(width: 6),
                              Text(
                                'Terminer',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 12.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
              ],



              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(20, 0, 60, 12),
                title: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (prenom.isNotEmpty && !_editMode)
                            Text(
                              'Bonjour $prenom 👋',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              softWrap: false,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textMuted,
                              ),
                            ),
                          Text(
                            _editMode ? 'Personnaliser' : 'Mes enfants',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            softWrap: false,
                            style:
                                Theme.of(context).textTheme.headlineMedium,
                          ),
                        ],
                      ),
                    ),
                    if (!_editMode) ...[
                      const SizedBox(width: 10),
                      _AddChildPill(
                        onTap: hasEtab
                            ? () => context.push('/parent/link-child')
                            : null,
                      ),
                    ],
                  ],
                ),
              ),
            ),

            // ══════════════════════════════════════════════
            //  CONTENU
            // ══════════════════════════════════════════════
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  if (!_editMode) const _ChildrenHero(),

                  // ── Accordéon établissements ────────────
                  etabsAsync.when(
                    loading: () => const Padding(
                      padding: EdgeInsets.only(top: 16),
                      child: GomorSkeletonCard(height: 120),
                    ),
                    error: (e, _) => Padding(
                      padding: const EdgeInsets.only(top: 16),
                      child: GomorErrorView(
                        message: e.toString(),
                        onRetry: () =>
                            ref.invalidate(parentEtablissementsProvider),
                      ),
                    ),
                    data: (etabs) {
                      // ── Aucune école : carte d'appel à l'action ──
                      if (etabs.isEmpty) {
                        return _NoEstablishmentCard(
                          onActivate: () =>
                              context.push('/parent/connect-ecole'),
                        );
                      }
                      return _buildEtabAccordionSection(
                        etabs: etabs,
                        activeId: auth.entrepriseActiveId,
                        enfantsAsync: enfantsAsync,
                      );
                    },
                  ),

                  // ── Zone widgets ────────────────────────
                  widgetsDataAsync.maybeWhen(
                    data: (data) {
                      final widgets =
                          _optimisticWidgets ?? (data['widgets'] as List?) ?? [];
                      if (widgets.isEmpty && !_editMode) {
                        return const SizedBox.shrink();
                      }
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _SectionLabel(
                            title: _editMode
                                ? 'Vos widgets'
                                : 'Accès rapides',
                            count: widgets.length,
                          ),
                          if (_editMode)
                            _WidgetsEditList(
                              widgets: widgets,
                              onDelete: _supprimerWidget,
                              onReorder: (o, n) =>
                                  _reorderWidgets(widgets, o, n),
                              onAdd: _openWidgetPicker,
                            )
                          else if (widgets.isNotEmpty)
                            _WidgetsCarousel(widgets: widgets),
                        ],
                      );
                    },
                    orElse: () => const SizedBox.shrink(),
                  ),

                  const SizedBox(height: 24),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  ACCORDÉON ÉTABLISSEMENTS
  // ═══════════════════════════════════════════════════════════════
  Widget _buildEtabAccordionSection({
    required List<dynamic> etabs,
    required String? activeId,
    required AsyncValue<List<dynamic>> enfantsAsync,
  }) {
    final sorted = [...etabs];
    sorted.sort((a, b) {
      final aId = (a as Map)['entreprise_id'];
      final bId = (b as Map)['entreprise_id'];
      if (aId == activeId) return -1;
      if (bId == activeId) return 1;
      return 0;
    });

    final showSectionTitle = sorted.length > 1;
    final enfantsActifs = enfantsAsync.valueOrNull ?? const [];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (showSectionTitle)
          _SectionLabel(title: 'Mes établissements', count: sorted.length)
        else
          const Padding(padding: EdgeInsets.only(top: 16)),

        for (int i = 0; i < sorted.length; i++) ...[
          Builder(
            builder: (_) {
              final e = sorted[i] as Map;
              final id = e['entreprise_id']?.toString() ?? '';
              final nom = e['etablissement_nom']?.toString() ??
                  'Établissement';
              final logo = e['etablissement_logo']?.toString();
              final isActive = id == activeId;
              final isSwitching = _switchingId == id;
              final isCollapsed = _collapsedEtabs.contains(id);
              final isExpanded = isActive && !isCollapsed;

              final enfantsAffiches = isActive ? enfantsActifs : const [];

              return Padding(
                padding: EdgeInsets.only(
                  bottom: i < sorted.length - 1 ? 12 : 0,
                ),
                child: _EtabAccordion(
                  nom: nom,
                  logoUrl: logo,
                  isActive: isActive,
                  isLoading: isSwitching,
                  isExpanded: isExpanded,
                  enfants: enfantsAffiches,
                  enfantsLoading: isActive && enfantsAsync.isLoading,
                  enfantsError: isActive && enfantsAsync.hasError
                      ? enfantsAsync.error.toString()
                      : null,
                  onToggle: () => _toggleCollapse(id),
                  onSwitch: () => _switchEtab(id, nom),
                  onRetry: () => ref.invalidate(mesEnfantsProvider),
                  onChildTap: (enfant) {
                    final eleveId = enfant['eleve_id']?.toString() ?? '';
                    final nomComplet =
                        '${enfant['prenom']} ${enfant['nom']}'.trim();
                    if (eleveId.isNotEmpty) {
                      context.push(
                        '/parent/child/$eleveId',
                        extra: nomComplet,
                      );
                    }
                  },
                  onLinkChild: () => context.push('/parent/link-child'),
                ),
              );
            },
          ),
        ],
      ],
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  HANDLERS
  // ═══════════════════════════════════════════════════════════════
  void _toggleCollapse(String etabId) {
    setState(() {
      if (_collapsedEtabs.contains(etabId)) {
        _collapsedEtabs.remove(etabId);
      } else {
        _collapsedEtabs.add(etabId);
      }
    });
  }

  Future<void> _switchEtab(String id, String nom) async {
    if (_switchingId != null) return;

    final auth = ref.read(authProvider);
    if (auth.entrepriseActiveId == id) {
      _toggleCollapse(id);
      return;
    }

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: Text('Basculer vers $nom ?'),
        content: const Text(
          'Vous verrez les enfants et les informations de cet établissement.',
          style: TextStyle(fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Basculer'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    setState(() => _switchingId = id);
    try {
      await ref.read(authProvider.notifier).entrerEtablissement(
            entrepriseId: id,
            entrepriseNom: nom,
          );

      ref.invalidate(mesEnfantsProvider);
      ref.invalidate(widgetsDataProvider);
      ref.invalidate(widgetsConfigProvider);
      ref.invalidate(enfantsLiesProvider);
      ref.invalidate(bootstrapProvider);
      ref.invalidate(signaturesEnAttenteProvider);
      ref.invalidate(notificationsProvider);
      ref.invalidate(convocationsFiltresProvider);
      ref.invalidate(evenementsFiltresProvider);
      ref.invalidate(notifsFiltresProvider);
      ref.invalidate(feedUnifieAllProvider);

      _collapsedEtabs.remove(id);

      if (mounted) {
        showGomorSnack(context, 'Vous êtes maintenant dans $nom',
            icon: Icons.school_rounded);
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _switchingId = null);
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  WIDGETS — ajout / suppression / réordonnancement
  // ═══════════════════════════════════════════════════════════════
  void _openWidgetPicker() async {
    final result = await Navigator.of(context).push<Map<String, dynamic>>(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => const _WidgetsPickerPage(),
      ),
    );

    if (result == null) return;

    try {
      await ref.read(parentRepositoryProvider).ajouterWidget(
            widgetType: result['widget_type'] as String,
            eleveId: result['eleve_id'] as String?,
          );
      ref.invalidate(widgetsDataProvider);
      ref.invalidate(widgetsConfigProvider);
      if (mounted) showGomorSnack(context, 'Widget ajouté');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _supprimerWidget(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Retirer ce widget ?'),
        content: const Text(
          'Vous pourrez toujours le rajouter plus tard.',
          style: TextStyle(fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Retirer'),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    try {
      await ref.read(parentRepositoryProvider).supprimerWidget(id);
      ref.invalidate(widgetsDataProvider);
      ref.invalidate(widgetsConfigProvider);
      if (mounted) showGomorSnack(context, 'Widget retiré');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

    Future<void> _reorderWidgets(
      List<dynamic> widgets, int oldIndex, int newIndex) async {
    if (newIndex > oldIndex) newIndex--;
    final list = List<dynamic>.from(widgets);
    final item = list.removeAt(oldIndex);
    list.insert(newIndex, item);

    // Mise à jour optimiste : la liste bouge tout de suite à l'écran.
    setState(() => _optimisticWidgets = list);

    final payload = <Map<String, dynamic>>[];
    for (final w in list) {
      final map = w as Map;
      payload.add({
        'widget_type': map['widget_type'],
        'eleve_id': map['eleve_id'],
        'taille': map['taille'] ?? 'normal',
      });
    }

    try {
      await ref.read(parentRepositoryProvider).updateWidgetsConfig(payload);
      // Rafraîchit la vraie source — la liste optimiste disparaît
      // quand les données serveur reviennent (mêmes valeurs).
      ref.invalidate(widgetsDataProvider);
      if (mounted) setState(() => _optimisticWidgets = null);
    } catch (e) {
      // Rollback visuel : on repart de la liste serveur
      if (mounted) {
        setState(() => _optimisticWidgets = null);
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO
// ═══════════════════════════════════════════════════════════════════

class _ChildrenHero extends StatelessWidget {
  const _ChildrenHero();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.parentHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: AppColors.parentPrimary.withValues(alpha: 0.35),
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
              right: -30, top: -30,
              child: Container(
                width: 120, height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 30, bottom: -50,
              child: Container(
                width: 90, height: 90,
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
                              const Icon(Icons.auto_awesome_rounded,
                                  color: Colors.white, size: 11),
                              const SizedBox(width: 4),
                              Text(
                                'ÉCOLE · FAMILLE',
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
                          'Suivez leur réussite,\njour après jour.',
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
                        const SizedBox(height: 8),
                        Text(
                          'Notes, absences, finances et communication.',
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
                    width: 100, height: 100,
                    child: FittedBox(
                      child: YoungGirlLearningIllustration(size: 100),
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
//  SECTION LABEL
// ═══════════════════════════════════════════════════════════════════

class _SectionLabel extends StatelessWidget {
  final String title;
  final int count;
  const _SectionLabel({required this.title, required this.count});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 24, 2, 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.titleLarge,
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              gradient: AppGradients.parentHero,
              borderRadius: BorderRadius.circular(AppRadius.pill),
            ),
            child: Text(
              '$count',
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BOUTON "LIER" (Header)
// ═══════════════════════════════════════════════════════════════════
class _AddChildPill extends StatelessWidget {
  final VoidCallback? onTap;
  const _AddChildPill({required this.onTap});

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            gradient: enabled ? AppGradients.parentHero : null,
            color: enabled ? null : AppColors.divider,
            borderRadius: BorderRadius.circular(AppRadius.pill),
            boxShadow: enabled
                ? AppShadows.colored(AppColors.parentPrimary)
                : null,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.add_rounded,
                color: enabled ? Colors.white : AppColors.textMuted,
                size: 15,
              ),
              const SizedBox(width: 4),
              Text(
                'Lier',
                style: TextStyle(
                  color: enabled ? Colors.white : AppColors.textMuted,
                  fontWeight: FontWeight.w800,
                  fontSize: 12,
                  letterSpacing: -0.2,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ACCORDÉON ÉTABLISSEMENT
// ═══════════════════════════════════════════════════════════════════

class _EtabAccordion extends StatelessWidget {
  final String nom;
  final String? logoUrl;
  final bool isActive;
  final bool isLoading;
  final bool isExpanded;
  final List<dynamic> enfants;
  final bool enfantsLoading;
  final String? enfantsError;
  final VoidCallback onToggle;
  final VoidCallback onSwitch;
  final VoidCallback onRetry;
  final void Function(Map<String, dynamic> enfant) onChildTap;
  final VoidCallback onLinkChild;

  const _EtabAccordion({
    required this.nom,
    this.logoUrl,
    required this.isActive,
    required this.isLoading,
    required this.isExpanded,
    required this.enfants,
    required this.enfantsLoading,
    required this.enfantsError,
    required this.onToggle,
    required this.onSwitch,
    required this.onRetry,
    required this.onChildTap,
    required this.onLinkChild,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        border: Border.all(
          color: isActive
              ? AppColors.parentPrimary.withValues(alpha: 0.35)
              : AppColors.divider,
          width: isActive ? 1.6 : 1,
        ),
        boxShadow: isActive
            ? AppShadows.colored(AppColors.parentPrimary, alpha: 0.18)
            : AppShadows.soft,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _EtabHeader(
              nom: nom,
              logoUrl: logoUrl,
              isActive: isActive,
              isLoading: isLoading,
              isExpanded: isExpanded,
              nbEnfants: isActive ? enfants.length : null,
              onTap: isActive ? onToggle : onSwitch,
            ),
            if (isActive)
              AnimatedSize(
                duration: const Duration(milliseconds: 260),
                curve: Curves.easeOutCubic,
                child: isExpanded
                    ? _EtabBody(
                        enfants: enfants,
                        isLoading: enfantsLoading,
                        error: enfantsError,
                        onRetry: onRetry,
                        onChildTap: onChildTap,
                        onLinkChild: onLinkChild,
                      )
                    : const SizedBox.shrink(),
              ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
//  HEADER D'ÉTABLISSEMENT
// ─────────────────────────────────────────────────────────────
class _EtabHeader extends StatelessWidget {
  final String nom;
  final String? logoUrl;
  final bool isActive;
  final bool isLoading;
  final bool isExpanded;
  final int? nbEnfants;
  final VoidCallback onTap;

  const _EtabHeader({
    required this.nom,
    this.logoUrl,
    required this.isActive,
    required this.isLoading,
    required this.isExpanded,
    required this.nbEnfants,
    required this.onTap,
  });

  String get _sousTitre {
    if (isActive) {
      final n = nbEnfants ?? 0;
      if (n == 0) return 'Aucun enfant pour le moment';
      if (n == 1) return '1 enfant';
      return '$n enfants';
    }
    return 'Appuyer pour voir les enfants';
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: isLoading ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              // Avatar établissement (logo ou initiales)
              isLoading
                  ? Container(
                      width: 48, height: 48,
                      decoration: BoxDecoration(
                        color: AppColors.parentPrimary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      alignment: Alignment.center,
                      child: const SizedBox(
                        width: 20, height: 20,
                        child: CircularProgressIndicator(
                            strokeWidth: 2.2,
                            color: AppColors.parentPrimary),
                      ),
                    )
                  : GomorEtabAvatar(
                      logoUrl: logoUrl,
                      nom: nom,
                      size: 48,
                      isActive: isActive,
                    ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      nom,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: AppColors.textPrimary,
                        letterSpacing: -0.3,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      _sousTitre,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: isActive
                            ? AppColors.parentPrimary
                            : AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              if (isActive) ...[
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.parentPrimary.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.check_circle_rounded,
                          size: 11, color: AppColors.parentPrimary),
                      SizedBox(width: 4),
                      Text(
                        'ACTIF',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.6,
                          color: AppColors.parentPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                AnimatedRotation(
                  turns: isExpanded ? 0.5 : 0,
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOutCubic,
                  child: Container(
                    width: 26, height: 26,
                    decoration: BoxDecoration(
                      color: AppColors.parentPrimary.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: const Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 18,
                      color: AppColors.parentPrimary,
                    ),
                  ),
                ),
              ] else
                Container(
                  width: 32, height: 32,
                  decoration: BoxDecoration(
                    color: AppColors.surfaceAlt,
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.divider),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.arrow_forward_rounded,
                    size: 15,
                    color: AppColors.textSecondary,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
//  CORPS D'ÉTABLISSEMENT — liste des enfants
// ─────────────────────────────────────────────────────────────
class _EtabBody extends StatelessWidget {
  final List<dynamic> enfants;
  final bool isLoading;
  final String? error;
  final VoidCallback onRetry;
  final void Function(Map<String, dynamic>) onChildTap;
  final VoidCallback onLinkChild;

  const _EtabBody({
    required this.enfants,
    required this.isLoading,
    required this.error,
    required this.onRetry,
    required this.onChildTap,
    required this.onLinkChild,
  });

  static const _accents = [
    AppColors.parentPrimary,
    AppColors.accentTeal,
    AppColors.accentOrange,
    AppColors.accentPink,
    AppColors.accentBlue,
    AppColors.accentPurple,
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        border: Border(
          top: BorderSide(color: AppColors.divider, width: 1),
        ),
      ),
      padding: const EdgeInsets.fromLTRB(10, 10, 10, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (isLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 24),
              child: Center(
                child: SizedBox(
                  width: 22, height: 22,
                  child: CircularProgressIndicator(strokeWidth: 2.2),
                ),
              ),
            )
          else if (error != null)
            Padding(
              padding: const EdgeInsets.all(8),
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.dangerSoft,
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline_rounded,
                        color: AppColors.danger, size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        error!,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: onRetry,
                      child: const Text('Réessayer'),
                    ),
                  ],
                ),
              ),
            )
          else if (enfants.isEmpty)
            _EmptyEtabChildren(onLinkChild: onLinkChild)
          else ...[
            for (int i = 0; i < enfants.length; i++)
              Padding(
                padding: EdgeInsets.only(
                  bottom: i < enfants.length - 1 ? 6 : 0,
                ),
                child: _ChildRow(
                  enfant: enfants[i] as Map<String, dynamic>,
                  accent: _accents[i % _accents.length],
                  onTap: () => onChildTap(enfants[i]),
                ),
              ),
            const SizedBox(height: 8),
            _LinkChildInlineButton(onTap: onLinkChild),
          ],
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
//  LIGNE ENFANT — avatar illustré par défaut
// ─────────────────────────────────────────────────────────────
class _ChildRow extends StatelessWidget {
  final Map<String, dynamic> enfant;
  final Color accent;
  final VoidCallback onTap;

  const _ChildRow({
    required this.enfant,
    required this.accent,
    required this.onTap,
  });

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
    final niveauLibelle = (enfant['niveau'] is Map)
        ? (enfant['niveau']['libelle']?.toString())
        : null;

    final sousTitre = (classeLibelle?.isNotEmpty == true)
        ? classeLibelle!
        : (niveauLibelle?.isNotEmpty == true ? niveauLibelle! : '—');

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
          child: Row(
            children: [
              GomorChildAvatar(
                photoUrl: photo,
                sexe: sexe,
                accent: accent,
                size: 44,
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
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      sousTitre,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: accent,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                width: 28, height: 28,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(
                  Icons.arrow_forward_rounded,
                  size: 14,
                  color: accent,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
//  CTA "LIER UN ENFANT"
// ─────────────────────────────────────────────────────────────
class _LinkChildInlineButton extends StatelessWidget {
  final VoidCallback onTap;
  const _LinkChildInlineButton({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(
              color: AppColors.parentPrimary.withValues(alpha: 0.3),
              width: 1.2,
            ),
            color: AppColors.parentPrimary.withValues(alpha: 0.05),
          ),
          child: Row(
            children: [
              Container(
                width: 26, height: 26,
                decoration: BoxDecoration(
                  gradient: AppGradients.parentHero,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(Icons.add_rounded,
                    color: Colors.white, size: 15),
              ),
              const SizedBox(width: 10),
              const Expanded(
                child: Text(
                  'Lier un enfant à cet établissement',
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.parentPrimary,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
              const Icon(Icons.chevron_right_rounded,
                  color: AppColors.parentPrimary, size: 20),
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
//  ÉTAT VIDE
// ─────────────────────────────────────────────────────────────
class _EmptyEtabChildren extends StatelessWidget {
  final VoidCallback onLinkChild;
  const _EmptyEtabChildren({required this.onLinkChild});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 16),
          child: Column(
            children: [
              Container(
                width: 68, height: 68,
                decoration: BoxDecoration(
                  gradient: AppGradients.purpleSoft,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.child_care_rounded,
                  color: AppColors.parentPrimary,
                  size: 30,
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Aucun enfant lié dans cet établissement',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textPrimary,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Utilisez le code d\'accès remis par l\'école.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
        _LinkChildInlineButton(onTap: onLinkChild),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  WIDGETS — CAROUSEL DE LECTURE (statique)
// ═══════════════════════════════════════════════════════════════════

class _WidgetsCarousel extends StatelessWidget {
  final List<dynamic> widgets;
  const _WidgetsCarousel({required this.widgets});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 178,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 2),
        itemCount: widgets.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (_, i) {
          final w = widgets[i] as Map<String, dynamic>;
          final type = w['widget_type']?.toString() ?? '';
          final data = GomorWidgetData(
            id: type,
            title: w['titre']?.toString() ?? '',
            value: _formatValue(w),
            subtitle: w['subtitle']?.toString(),
            urgent: w['urgent'] == true,
            onTap: () {
              final route = w['action_route'] as String?;
              if (route != null && route.isNotEmpty) {
                context.push(route);
              }
            },
          );
          return _buildWidgetFromType(type, data);
        },
      ),
    );
  }

  static String _formatValue(Map<String, dynamic> w) {
    final v = w['value'];
    if (v == null) return '—';
    if (v is num) {
      final type = w['widget_type']?.toString() ?? '';
      if (type == 'finances') return Formatters.fcfaCourt(v);
      if (type == 'notes') return v.toStringAsFixed(1);
      return '$v';
    }
    return v.toString();
  }
}

// ═══════════════════════════════════════════════════════════════════
//  WIDGETS — LISTE D'ÉDITION (verticale, réordonnable, claire)
// ═══════════════════════════════════════════════════════════════════

class _WidgetsEditList extends StatelessWidget {
  final List<dynamic> widgets;
  final void Function(String id) onDelete;
  final void Function(int oldIndex, int newIndex) onReorder;
  final VoidCallback onAdd;

  const _WidgetsEditList({
    required this.widgets,
    required this.onDelete,
    required this.onReorder,
    required this.onAdd,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(color: AppColors.divider),
          ),
          child: widgets.isEmpty
              ? const Padding(
                  padding: EdgeInsets.all(24),
                  child: Text(
                    'Aucun widget. Ajoutez-en un ci-dessous.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                )
              : ReorderableListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  buildDefaultDragHandles: false,
                  itemCount: widgets.length,
                  onReorder: onReorder,
                  proxyDecorator: (child, index, anim) => Material(
                    color: Colors.transparent,
                    elevation: 6,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                    child: child,
                  ),
                  itemBuilder: (_, i) {
                    final w = widgets[i] as Map<String, dynamic>;
                    return _WidgetEditRow(
                      key: ValueKey(w['id']),
                      index: i,
                      widget: w,
                      isLast: i == widgets.length - 1,
                      onDelete: () => onDelete(w['id'] as String),
                    );
                  },
                ),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: onAdd,
          icon: const Icon(Icons.add_rounded, size: 18),
          label: const Text('Ajouter un widget'),
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 14),
            side: BorderSide(
              color: AppColors.parentPrimary.withValues(alpha: 0.35),
              width: 1.4,
            ),
          ),
        ),
      ],
    );
  }
}

class _WidgetEditRow extends StatelessWidget {
  final int index;
  final Map<String, dynamic> widget;
  final bool isLast;
  final VoidCallback onDelete;

  const _WidgetEditRow({
    super.key,
    required this.index,
    required this.widget,
    required this.isLast,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final type = widget['widget_type']?.toString() ?? '';
    final color = _colorForType(type);
    final icon = _iconForType(type);
    final title = widget['titre']?.toString() ?? type.capitalize();
    final subtitle = widget['subtitle']?.toString() ?? '';
    final eleveNom = widget['eleve_nom']?.toString();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              // Drag handle
              ReorderableDragStartListener(
                index: index,
                child: Container(
                  width: 34, height: 34,
                  decoration: BoxDecoration(
                    color: AppColors.surfaceAlt,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.drag_indicator_rounded,
                    size: 18,
                    color: AppColors.textMuted,
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Icône widget
              Container(
                width: 40, height: 40,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(icon, color: color, size: 20),
              ),
              const SizedBox(width: 12),

              // Titre + sous-titre
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: AppColors.textPrimary,
                        letterSpacing: -0.2,
                      ),
                    ),
                    if (subtitle.isNotEmpty || eleveNom != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        eleveNom != null
                            ? '$eleveNom · $subtitle'
                            : subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: AppColors.textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ],
                ),
              ),

              // Delete
              Material(
                color: AppColors.dangerSoft,
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: onDelete,
                  child: const Padding(
                    padding: EdgeInsets.all(8),
                    child: Icon(Icons.close_rounded,
                        size: 16, color: AppColors.danger),
                  ),
                ),
              ),
            ],
          ),
        ),
        if (!isLast)
          const Divider(
            height: 1,
            color: AppColors.divider,
            indent: 58,
            endIndent: 12,
          ),
      ],
    );
  }

  static Color _colorForType(String type) {
    switch (type) {
      case 'notes': return AppColors.parentPrimary;
      case 'devoirs': return AppColors.accentOrange;
      case 'finances': return AppColors.accentPink;
      case 'convocations': return AppColors.accentOrange;
      case 'evenements': return AppColors.accentPink;
      case 'absences': return AppColors.warning;
      case 'messages': return AppColors.parentPrimary;
      case 'signatures': return AppColors.accentPurple;
      case 'bulletins': return AppColors.accentTeal;
      case 'sante': return AppColors.danger;
      case 'photos': return AppColors.accentPurple;
      case 'documents': return AppColors.accentBlue;
      case 'transport': return AppColors.accentBlue;
      default: return AppColors.parentPrimary;
    }
  }

  static IconData _iconForType(String type) {
    switch (type) {
      case 'notes': return Icons.grade_rounded;
      case 'devoirs': return Icons.assignment_rounded;
      case 'finances': return Icons.payments_rounded;
      case 'convocations': return Icons.event_available_rounded;
      case 'evenements': return Icons.celebration_rounded;
      case 'absences': return Icons.event_busy_rounded;
      case 'messages': return Icons.chat_bubble_rounded;
      case 'signatures': return Icons.edit_document;
      case 'bulletins': return Icons.description_rounded;
      case 'sante': return Icons.favorite_rounded;
      case 'photos': return Icons.photo_library_rounded;
      case 'documents': return Icons.folder_rounded;
      case 'transport': return Icons.directions_bus_rounded;
      default: return Icons.widgets_rounded;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PICKER — page plein écran, catégories + grille
// ═══════════════════════════════════════════════════════════════════

class _WidgetsPickerPage extends ConsumerStatefulWidget {
  const _WidgetsPickerPage();

  @override
  ConsumerState<_WidgetsPickerPage> createState() =>
      _WidgetsPickerPageState();
}

class _WidgetsPickerPageState extends ConsumerState<_WidgetsPickerPage> {
  String _categorie = 'toutes';

  @override
  Widget build(BuildContext context) {
    final catalogueAsync = ref.watch(widgetsCatalogueProvider);
    final enfantsAsync = ref.watch(mesEnfantsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.close_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: const Text('Ajouter un widget'),
        centerTitle: false,
      ),
      body: catalogueAsync.when(
        loading: () => const Center(child: GomorLoading()),
        error: (e, _) => GomorErrorView(message: e.toString()),
        data: (data) {
          final allWidgets = (data['widgets'] as List?) ?? [];
          final categories = <String>{
            'toutes',
            ...allWidgets
                .map((w) => (w as Map)['categorie']?.toString() ?? 'autre'),
          }.toList();

          final filtered = _categorie == 'toutes'
              ? allWidgets
              : allWidgets
                  .where((w) => (w as Map)['categorie'] == _categorie)
                  .toList();

          final enfants = enfantsAsync.valueOrNull ?? const [];

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // ── Catégories ─────────────────────────────
              SizedBox(
                height: 54,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: categories.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (_, i) {
                    final cat = categories[i];
                    final isActive = cat == _categorie;
                    return Center(
                      child: Material(
                        color: isActive
                            ? AppColors.parentPrimary
                            : Colors.white,
                        borderRadius:
                            BorderRadius.circular(AppRadius.pill),
                        child: InkWell(
                          borderRadius:
                              BorderRadius.circular(AppRadius.pill),
                          onTap: () =>
                              setState(() => _categorie = cat),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 14, vertical: 9),
                            decoration: BoxDecoration(
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                              border: Border.all(
                                color: isActive
                                    ? AppColors.parentPrimary
                                    : AppColors.divider,
                              ),
                            ),
                            child: Text(
                              cat.capitalize(),
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w800,
                                color: isActive
                                    ? Colors.white
                                    : AppColors.textSecondary,
                              ),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),

              // ── Grille ─────────────────────────────────
              Expanded(
                child: GridView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
                  gridDelegate:
                      const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: 0.88,
                  ),
                  itemCount: filtered.length,
                  itemBuilder: (_, i) {
                    final w = filtered[i] as Map<String, dynamic>;
                    return _CatalogueCard(
                      widget: w,
                      onTap: () => _handleAdd(w, enfants),
                    );
                  },
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _handleAdd(
    Map<String, dynamic> widget,
    List<dynamic> enfants,
  ) async {
    // Si plusieurs enfants → demander pour qui
    if (enfants.length > 1) {
      final chosen = await showModalBottomSheet<String?>(
        context: context,
        backgroundColor: Colors.transparent,
        builder: (_) => _ChildSelectorSheet(enfants: enfants),
      );
      if (!mounted) return;
      // chosen == null → annulé (fermer le sheet sans choisir)
      // chosen == '' → "tous les enfants"
      if (chosen == null) return;
      Navigator.of(context).pop({
        'widget_type': widget['code'],
        'eleve_id': chosen.isEmpty ? null : chosen,
      });
    } else {
      Navigator.of(context).pop({
        'widget_type': widget['code'],
        'eleve_id': enfants.isNotEmpty
            ? enfants.first['eleve_id'] as String
            : null,
      });
    }
  }
}

class _CatalogueCard extends StatelessWidget {
  final Map<String, dynamic> widget;
  final VoidCallback onTap;

  const _CatalogueCard({required this.widget, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final code = widget['code'] as String;
    final label = widget['label']?.toString() ?? '';
    final description = widget['description']?.toString() ?? '';
    final couleurHex = widget['couleur']?.toString() ?? '#6B5DD3';
    final color = _hexToColor(couleurHex);

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(color: AppColors.divider),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Icône
              Container(
                width: 48, height: 48,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(14),
                ),
                alignment: Alignment.center,
                child: Icon(_iconForCode(code), color: color, size: 24),
              ),
              const Spacer(),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                description,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.w500,
                  height: 1.3,
                ),
              ),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 7),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.10),
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                ),
                alignment: Alignment.center,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.add_rounded, size: 14, color: color),
                    const SizedBox(width: 4),
                    Text(
                      'Ajouter',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w900,
                        color: color,
                        letterSpacing: 0.2,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static Color _hexToColor(String hex) {
    hex = hex.replaceFirst('#', '');
    if (hex.length == 6) hex = 'FF$hex';
    return Color(int.parse('0x$hex'));
  }

  static IconData _iconForCode(String code) {
    switch (code) {
      case 'notes': return Icons.grade_rounded;
      case 'devoirs': return Icons.assignment_rounded;
      case 'finances': return Icons.payments_rounded;
      case 'convocations': return Icons.event_available_rounded;
      case 'absences': return Icons.event_busy_rounded;
      case 'messages': return Icons.chat_bubble_rounded;
      case 'signatures': return Icons.edit_document;
      case 'bulletins': return Icons.description_rounded;
      case 'evenements': return Icons.celebration_rounded;
      case 'sante': return Icons.favorite_rounded;
      case 'photos': return Icons.photo_library_rounded;
      case 'documents': return Icons.folder_rounded;
      case 'transport': return Icons.directions_bus_rounded;
      default: return Icons.widgets_rounded;
    }
  }
}

// ─────────────────────────────────────────────────────────────
//  SÉLECTEUR D'ENFANT — bottom sheet simple
// ─────────────────────────────────────────────────────────────
class _ChildSelectorSheet extends StatelessWidget {
  final List<dynamic> enfants;
  const _ChildSelectorSheet({required this.enfants});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(
        20, 16, 20,
        20 + MediaQuery.of(context).padding.bottom,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40, height: 4,
            decoration: BoxDecoration(
              color: AppColors.divider,
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Pour quel enfant ?',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Ce widget affichera les infos de l\'enfant choisi.',
            style: TextStyle(
              fontSize: 12,
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 16),
          ...enfants.map((e) {
            final nom = '${e['prenom']} ${e['nom']}'.trim();
            final sexe = (e['sexe'] ?? 'M').toString();
            final photo = e['photo_url'] as String?;
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Material(
                color: AppColors.surfaceAlt,
                borderRadius: BorderRadius.circular(AppRadius.lg),
                child: InkWell(
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                  onTap: () => Navigator.pop(context, e['eleve_id']),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        GomorChildAvatar(
                          photoUrl: photo,
                          sexe: sexe,
                          accent: AppColors.parentPrimary,
                          size: 36,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            nom,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.arrow_forward_rounded,
                          color: AppColors.parentPrimary,
                          size: 18,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),
          const SizedBox(height: 4),
          TextButton.icon(
            onPressed: () => Navigator.pop(context, ''),
            icon: const Icon(Icons.groups_rounded, size: 18),
            label: const Text('Pour tous les enfants'),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HELPERS GLOBAUX
// ═══════════════════════════════════════════════════════════════════

Widget _buildWidgetFromType(String type, GomorWidgetData data) {
  switch (type) {
    case 'notes': return GomorNotesWidget(data: data);
    case 'devoirs': return GomorDevoirsWidget(data: data);
    case 'finances': return GomorFinancesWidget(data: data);
    case 'convocations': return GomorConvocationsWidget(data: data);
    case 'absences': return GomorAbsencesWidget(data: data);
    case 'messages': return GomorMessagesWidget(data: data);
    case 'signatures': return GomorSignaturesWidget(data: data);
    case 'bulletins': return GomorBulletinsWidget(data: data);
    case 'sante': return GomorSanteWidget(data: data);
    case 'photos': return GomorPhotosWidget(data: data);
    case 'documents': return GomorDocumentsWidget(data: data);
    case 'transport': return GomorTransportWidget(data: data);
    case 'evenements': return GomorEvenementsWidget(data: data);
    default: return GomorNotesWidget(data: data);
  }
}

extension _StringCap on String {
  String capitalize() =>
      isEmpty ? this : '${this[0].toUpperCase()}${substring(1)}';
}




class _NoEstablishmentCard extends StatelessWidget {
  final VoidCallback onActivate;
  const _NoEstablishmentCard({required this.onActivate});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Column(
        children: [
          const GomorFloat(
            amplitude: 6,
            child: TinyPeopleKeyIllustration(size: 130),
          ),
          const SizedBox(height: 16),
          const Text(
            'Aucun établissement activé',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Entrez le code fourni par l\'administration pour activer '
            'votre premier établissement. Vous pourrez ensuite lier vos '
            'enfants depuis chaque établissement.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12.5,
              color: AppColors.textSecondary,
              height: 1.45,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: onActivate,
              icon: const Icon(Icons.vpn_key_rounded, size: 18),
              label: const Text('Activer un établissement'),
            ),
          ),
        ],
      ),
    );
  }
}













