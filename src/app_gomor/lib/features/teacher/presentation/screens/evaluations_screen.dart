// lib/features/teacher/presentation/screens/evaluations_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';
// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Devoirs · Compositions · EAFAM
//  ▸ Hero illustré + KPI stats
//  ▸ Tabs segmentées propres (pas de bord qui clignote)
//  ▸ FAB au-dessus du shell nav
//  ▸ Illustrations partout
//  ▸ Animations rapides avec contenu
// ═══════════════════════════════════════════════════════════════════

const double _kShellBottomReserved = 100.0;

class EvaluationsScreen extends ConsumerStatefulWidget {
  final String matiereClasseId;
  final String matiereLabel;
  const EvaluationsScreen({
    super.key,
    required this.matiereClasseId,
    this.matiereLabel = '',
  });

  @override
  ConsumerState<EvaluationsScreen> createState() =>
      _EvaluationsScreenState();
}

class _EvaluationsScreenState extends ConsumerState<EvaluationsScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tab;

  String? _periodeId;
  String? _devoirTypeId;
  String? _compoTypeId;
  bool _loadingTypes = true;

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 3, vsync: this);
    _loadTypes();
  }

  Future<void> _loadTypes() async {
    try {
      final types =
          await ref.read(teacherRepositoryProvider).typesEvaluation();
      final list = types.cast<Map<String, dynamic>>();
      Map<String, dynamic>? find(String kw) {
        for (final t in list) {
          final lib = (t['libelle'] ?? '').toString().toLowerCase();
          if (lib.contains(kw)) return t;
        }
        return null;
      }
      _devoirTypeId = find('devoir')?['id']?.toString();
      _compoTypeId = find('composition')?['id']?.toString();
    } catch (_) {}
    if (mounted) setState(() => _loadingTypes = false);
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bootAsync = ref.watch(teacherBootstrapProvider);

    bootAsync.whenData((b) {
      if (_periodeId == null && b.periodeCouranteId != null) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) setState(() => _periodeId = b.periodeCouranteId);
        });
      }
    });

    final periodes = bootAsync.maybeWhen(
      data: (b) => b.periodes.cast<Map<String, dynamic>>(),
      orElse: () => const <Map<String, dynamic>>[],
    );

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: NestedScrollView(
        headerSliverBuilder: (_, __) => [
          SliverAppBar(
            pinned: true,
            expandedHeight: 280,
            backgroundColor: AppColors.teacherBg,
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
              background: Padding(
                padding: EdgeInsets.only(
                  top: MediaQuery.of(context).padding.top + 56,
                  left: 16,
                  right: 16,
                  bottom: 8,
                ),
                child: _HeroHeader(
                  matiereLabel: widget.matiereLabel,
                  matiereClasseId: widget.matiereClasseId,
                  periodeId: _periodeId,
                ),
              ),
            ),
          ),
        ],
        body: Column(
          children: [
            // ── Chips période ───────────────────────────
            if (periodes.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 6, bottom: 10),
                child: _PeriodChips(
                  periodes: periodes,
                  selectedId: _periodeId,
                  onSelect: (id) => setState(() => _periodeId = id),
                ),
              ),

            // ── Tabs segmentées ─────────────────────────
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
              child: _SegmentedTabs(controller: _tab),
            ),

            // ── Contenu ─────────────────────────────────
            Expanded(
              child: TabBarView(
                controller: _tab,
                physics: const BouncingScrollPhysics(),
                children: [
                  _EvaluationsTab(
                    matiereClasseId: widget.matiereClasseId,
                    periodeId: _periodeId,
                    typeEvaluationId: _devoirTypeId,
                    typeKey: 'devoir',
                    typeLabel: 'Devoir',
                    typesLoading: _loadingTypes,
                  ),
                  _EvaluationsTab(
                    matiereClasseId: widget.matiereClasseId,
                    periodeId: _periodeId,
                    typeEvaluationId: _compoTypeId,
                    typeKey: 'composition',
                    typeLabel: 'Composition',
                    typesLoading: _loadingTypes,
                  ),
                  _EafamTab(matiereClasseId: widget.matiereClasseId),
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
//  HERO HEADER — gradient + illustration + KPI
// ═══════════════════════════════════════════════════════════════════

class _HeroHeader extends ConsumerWidget {
  final String matiereLabel;
  final String matiereClasseId;
  final String? periodeId;

  const _HeroHeader({
    required this.matiereLabel,
    required this.matiereClasseId,
    required this.periodeId,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final evalsAsync = ref.watch(evaluationsProvider(matiereClasseId));
    final eafamAsync = ref.watch(devoirsClasseProvider(matiereClasseId));

    final all = evalsAsync.valueOrNull?.cast<Map<String, dynamic>>() ??
        const <Map<String, dynamic>>[];

    // Compte devoirs / compositions / eafam
    int nbDevoirs = 0;
    int nbCompos = 0;
    int nbValidees = 0;
    for (final e in all) {
      final statut = (e['statut'] ?? '').toString();
      if (statut == 'validee') nbValidees++;
      final lib = (e['libelle'] ?? '').toString().toLowerCase();
      if (lib.contains('composition')) {
        nbCompos++;
      } else if (lib.contains('devoir')) {
        nbDevoirs++;
      }
    }
    final nbEafam = eafamAsync.valueOrNull?.length ?? 0;

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.teacherPrimary, alpha: 0.3),
      ),
      padding: const EdgeInsets.all(18),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            // Décor
            Positioned(
              right: -40,
              top: -30,
              child: Container(
                width: 130,
                height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.09),
                ),
              ),
            ),
            Positioned(
              right: 20,
              bottom: -40,
              child: Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),

            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.22),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.workspace_premium_rounded,
                                  color: Colors.white,
                                  size: 11,
                                ),
                                SizedBox(width: 5),
                                Text(
                                  'ÉVALUATIONS',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 0.9,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            matiereLabel.isEmpty
                                ? 'Ma matière'
                                : matiereLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                              height: 1.15,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Devoirs, compositions et EAFAM',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.82),
                              fontSize: 11.5,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    const SizedBox(
                      width: 84,
                      height: 84,
                      child: FittedBox(
                        child: BulletinNotesIllustration(
                          size: 84,
                          animated: true,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // KPI row
                Row(
                  children: [
                    Expanded(
                      child: _HeroKpi(
                        icon: Icons.assignment_rounded,
                        label: 'Devoirs',
                        value: '$nbDevoirs',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _HeroKpi(
                        icon: Icons.workspace_premium_rounded,
                        label: 'Compos',
                        value: '$nbCompos',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _HeroKpi(
                        icon: Icons.verified_rounded,
                        label: 'Validées',
                        value: '$nbValidees',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _HeroKpi(
                        icon: Icons.menu_book_rounded,
                        label: 'EAFAM',
                        value: '$nbEafam',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _HeroKpi extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _HeroKpi({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                icon,
                size: 10,
                color: Colors.white.withValues(alpha: 0.85),
              ),
              const SizedBox(width: 3),
              Expanded(
                child: Text(
                  label.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.85),
                    fontSize: 8.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 17,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.4,
                height: 1.05,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PERIOD CHIPS
// ═══════════════════════════════════════════════════════════════════

class _PeriodChips extends StatelessWidget {
  final List<Map<String, dynamic>> periodes;
  final String? selectedId;
  final ValueChanged<String> onSelect;

  const _PeriodChips({
    required this.periodes,
    required this.selectedId,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: periodes.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final p = periodes[i];
          final id = p['id'] as String;
          final active = id == selectedId;
          return GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              onSelect(id);
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              curve: Curves.easeOutCubic,
              padding: const EdgeInsets.symmetric(
                  horizontal: 14, vertical: 9),
              decoration: BoxDecoration(
                color: active ? AppColors.teacherPrimary : Colors.white,
                borderRadius: BorderRadius.circular(AppRadius.pill),
                border: Border.all(
                  color: active
                      ? AppColors.teacherPrimary
                      : AppColors.divider,
                  width: 1.2,
                ),
                boxShadow: active
                    ? AppShadows.colored(AppColors.teacherPrimary,
                        alpha: 0.22)
                    : null,
              ),
              child: Text(
                (p['libelle'] ?? '').toString(),
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: active
                      ? Colors.white
                      : AppColors.textSecondary,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SEGMENTED TABS — propres, sans bord clignotant
// ═══════════════════════════════════════════════════════════════════

class _SegmentedTabs extends StatefulWidget {
  final TabController controller;
  const _SegmentedTabs({required this.controller});

  @override
  State<_SegmentedTabs> createState() => _SegmentedTabsState();
}

class _SegmentedTabsState extends State<_SegmentedTabs> {
  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_onChange);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_onChange);
    super.dispose();
  }

  void _onChange() {
    if (widget.controller.indexIsChanging) {
      setState(() {});
    } else {
      setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    final i = widget.controller.index;
    final tabs = const [
      (label: 'Devoirs', icon: Icons.assignment_rounded),
      (label: 'Compositions', icon: Icons.workspace_premium_rounded),
      (label: 'EAFAM', icon: Icons.menu_book_rounded),
    ];

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Row(
        children: [
          for (int idx = 0; idx < tabs.length; idx++)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  HapticFeedback.selectionClick();
                  widget.controller.animateTo(idx);
                },
                behavior: HitTestBehavior.opaque,
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  curve: Curves.easeOutCubic,
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  decoration: BoxDecoration(
                    gradient: i == idx
                        ? AppGradients.teacherAccent
                        : null,
                    borderRadius:
                        BorderRadius.circular(AppRadius.pill),
                    boxShadow: i == idx
                        ? AppShadows.colored(AppColors.teacherPrimary,
                            alpha: 0.25)
                        : null,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        tabs[idx].icon,
                        size: 14,
                        color: i == idx
                            ? Colors.white
                            : AppColors.textSecondary,
                      ),
                      const SizedBox(width: 5),
                      Flexible(
                        child: Text(
                          tabs[idx].label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.1,
                            color: i == idx
                                ? Colors.white
                                : AppColors.textSecondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TAB DEVOIRS / COMPOSITIONS
// ═══════════════════════════════════════════════════════════════════

class _EvaluationsTab extends ConsumerWidget {
  final String matiereClasseId;
  final String? periodeId;
  final String? typeEvaluationId;
  final String typeKey;
  final String typeLabel;
  final bool typesLoading;

  const _EvaluationsTab({
    required this.matiereClasseId,
    required this.periodeId,
    required this.typeEvaluationId,
    required this.typeKey,
    required this.typeLabel,
    required this.typesLoading,
  });

  Future<void> _create(BuildContext context, WidgetRef ref) async {
    if (typesLoading) {
      showGomorSnack(context, 'Chargement…', error: false);
      return;
    }
    if (typeEvaluationId == null) {
      showGomorSnack(
        context,
        'Type "$typeLabel" non configuré par l\'établissement.',
        error: true,
      );
      return;
    }
    if (periodeId == null) {
      showGomorSnack(
        context,
        'Sélectionnez d\'abord une période',
        error: true,
      );
      return;
    }

    final all = await ref
        .read(teacherRepositoryProvider)
        .listerEvaluations(matiereClasseId, periodeId: periodeId);

    final sameType = all.cast<Map<String, dynamic>>().where((e) {
      return e['type_evaluation_id'] == typeEvaluationId;
    }).toList();

    final nextNum = sameType.length + 1;
    final autoLibelle = '$typeLabel N°$nextNum';

    if (!context.mounted) return;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      isDismissible: true,
      enableDrag: true,
      useSafeArea: true,
      useRootNavigator: true,
      builder: (_) => _CreateEvalSheet(
        matiereClasseId: matiereClasseId,
        periodeId: periodeId!,
        typeEvaluationId: typeEvaluationId!,
        autoLibelle: autoLibelle,
        typeKey: typeKey,
        typeLabel: typeLabel,
        defaultCoef: typeKey == 'composition' ? 2.0 : 1.0,
      ),
    );
  }

  Future<void> _confirmDelete(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> ev,
  ) async {
    final libelle = (ev['libelle'] ?? '$typeLabel').toString();
    final statut = (ev['statut'] ?? '').toString();
    final notValidee = statut != 'validee';

    final ok = await showDialog<bool>(
      context: context,
      useRootNavigator: true,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Annuler cette évaluation ?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              libelle,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: AppColors.teacherInk,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              notValidee
                  ? 'Les notes saisies seront supprimées. Action définitive.'
                  : 'Évaluation validée : les notes du bulletin seront '
                      'retirées. Action définitive.',
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
                height: 1.4,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Conserver'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.danger,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Annuler'),
          ),
        ],
      ),
    );

    if (ok != true) return;

    try {
      await ref
          .read(teacherRepositoryProvider)
          .supprimerEvaluation(ev['id'] as String);
      ref.invalidate(evaluationsProvider(matiereClasseId));
      if (context.mounted) {
        showGomorSnack(
          context,
          'Évaluation annulée',
          icon: Icons.check_circle_rounded,
        );
      }
    } catch (e) {
      if (context.mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }
  Future<void> _validerEval(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> ev,
  ) async {
    final libelle = (ev['libelle'] ?? 'Évaluation').toString();

    final ok = await showDialog<bool>(
      context: context,
      useRootNavigator: true,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Valider cette évaluation ?'),
        content: Text(
          '$libelle\n\nLes notes seront verrouillées et intégrées au bulletin. '
          'Pour les modifier ensuite, il faudra explicitement dévalider.',
          style: const TextStyle(fontSize: 13.5, height: 1.4),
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
            child: const Text('Valider'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    try {
      await ref
          .read(teacherRepositoryProvider)
          .validerEvaluation(ev['id'] as String);
      ref.invalidate(evaluationsProvider(matiereClasseId));
      if (context.mounted) {
        showGomorSnack(
          context,
          'Évaluation validée',
          icon: Icons.verified_rounded,
        );
      }
    } catch (e) {
      if (context.mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final evalsAsync = ref.watch(evaluationsProvider(matiereClasseId));

    return Stack(
      children: [
        RefreshIndicator(
          color: AppColors.teacherPrimary,
          onRefresh: () async =>
              ref.invalidate(evaluationsProvider(matiereClasseId)),
          child: evalsAsync.when(
            loading: () => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
              children: const [
                GomorSkeletonList(itemHeight: 84, count: 4),
              ],
            ),
            error: (e, _) => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: [
                SizedBox(
                  height: MediaQuery.of(context).size.height * 0.5,
                  child: GomorErrorView(
                    message: e.toString(),
                    onRetry: () => ref.invalidate(
                      evaluationsProvider(matiereClasseId),
                    ),
                  ),
                ),
              ],
            ),
            data: (all) {
              final list = all.cast<Map<String, dynamic>>().where((e) {
                if (typeEvaluationId != null &&
                    e['type_evaluation_id'] != typeEvaluationId) {
                  return false;
                }
                if (periodeId != null && e['periode_id'] != periodeId) {
                  return false;
                }
                return true;
              }).toList();

              list.sort((a, b) {
                final da = (a['date_evaluation'] ?? '').toString();
                final db = (b['date_evaluation'] ?? '').toString();
                return db.compareTo(da);
              });

              if (list.isEmpty) {
                return ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(16, 24, 16, 120),
                  children: [
                    _EmptyState(
                      typeKey: typeKey,
                      typeLabel: typeLabel,
                    ),
                  ],
                );
              }

              return ListView.builder(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(
                  16,
                  4,
                  16,
                  kNavBottomInset(context) + 40,   // +40 pour le FAB
                ),
                itemCount: list.length,
                itemBuilder: (_, i) => Padding(
                  padding: EdgeInsets.only(
                    bottom: i < list.length - 1 ? 10 : 0,
                  ),
                  child: _FastFadeSlide(
                    delay: 30 * (i < 10 ? i : 10),
                    child: _EvalCard(
                      data: list[i],
                      onOpenGrades: () => context.push(
                        '/teacher/evaluation/${list[i]['id']}/notes',
                        extra: {'matiereClasseId': matiereClasseId},
                      ),
                      onValidate: () => _validerEval(context, ref, list[i]),
                      onCancel: () => _confirmDelete(context, ref, list[i]),
                    ),
                  ),
                ),
              );
            },
          ),
        ),

        // ── FAB visible au-dessus du shell nav ─────────
        Positioned(
          right: 16,
          bottom: _kShellBottomReserved,
          child: _ModernFab(
            icon: typeKey == 'composition'
                ? Icons.workspace_premium_rounded
                : Icons.add_rounded,
            label: 'Nouveau $typeLabel',
            onTap: () {
              HapticFeedback.lightImpact();
              _create(context, ref);
            },
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  EMPTY STATE — illustré
// ═══════════════════════════════════════════════════════════════════

class _EmptyState extends StatelessWidget {
  final String typeKey;
  final String typeLabel;

  const _EmptyState({required this.typeKey, required this.typeLabel});

  @override
  Widget build(BuildContext context) {
    final isCompo = typeKey == 'composition';
    return Container(
      padding: const EdgeInsets.all(24),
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
            child: SizedBox(
              width: 140,
              height: 140,
              child: FittedBox(
                child: TrophyIllustration(size: 140),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Text(
            isCompo ? 'Aucune composition' : 'Aucun devoir',
            style: const TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.teacherInk,
            ),
          ),
          const SizedBox(height: 6),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Text(
              isCompo
                  ? 'Créez votre première composition pour la période choisie. '
                      'Le numéro sera automatique.'
                  : 'Créez votre premier devoir pour la période choisie. '
                      'Le numéro sera automatique.',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 12.5,
                color: AppColors.textSecondary,
                height: 1.45,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FAB moderne
// ═══════════════════════════════════════════════════════════════════

class _ModernFab extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _ModernFab({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      elevation: 0,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(
              horizontal: 16, vertical: 13),
          decoration: BoxDecoration(
            gradient: AppGradients.teacherAccent,
            borderRadius: BorderRadius.circular(AppRadius.pill),
            boxShadow: AppShadows.colored(AppColors.teacherPrimary,
                alpha: 0.4),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: Colors.white, size: 18),
              const SizedBox(width: 8),
              Text(
                label,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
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
//  CARTE ÉVALUATION
// ═══════════════════════════════════════════════════════════════════

class _EvalCard extends StatelessWidget {
  final Map<String, dynamic> data;
  final VoidCallback onOpenGrades;
  final VoidCallback onValidate;
  final VoidCallback onCancel;

  const _EvalCard({
    required this.data,
    required this.onOpenGrades,
    required this.onValidate,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final libelle = (data['libelle'] ?? 'Évaluation').toString();
    final dateEval = data['date_evaluation']?.toString();
    final coef = data['coefficient_evaluation'] ?? 1;
    final noteMax = data['note_max'] ?? 20;
    final statut = (data['statut'] ?? 'planifiee').toString();

    final Color accent;
    final IconData icon;
    final String statutLabel;
    switch (statut) {
      case 'validee':
        accent = AppColors.success;
        icon = Icons.verified_rounded;
        statutLabel = 'VALIDÉE';
        break;
      case 'saisie_en_cours':
        accent = AppColors.accentOrange;
        icon = Icons.edit_note_rounded;
        statutLabel = 'EN COURS';
        break;
      default:
        accent = AppColors.teacherPrimary;
        icon = Icons.schedule_rounded;
        statutLabel = 'À NOTER';
    }

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: () {
          HapticFeedback.selectionClick();
          onOpenGrades();
        },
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
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      accent.withValues(alpha: 0.20),
                      accent.withValues(alpha: 0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(icon, color: accent, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      libelle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Wrap(
                      spacing: 10,
                      runSpacing: 4,
                      children: [
                        _MiniMeta(
                          icon: Icons.event_rounded,
                          label: Formatters.date(dateEval),
                        ),
                        _MiniMeta(
                          icon: Icons.balance_rounded,
                          label: 'Coef. $coef',
                        ),
                        _MiniMeta(
                          icon: Icons.scale_rounded,
                          label: '/$noteMax',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.12),
                      borderRadius:
                          BorderRadius.circular(AppRadius.pill),
                    ),
                    child: Text(
                      statutLabel,
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                        color: accent,
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  PopupMenuButton<String>(
                    padding: EdgeInsets.zero,
                    iconSize: 18,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                    ),
                    icon: const Icon(
                      Icons.more_vert_rounded,
                      size: 18,
                      color: AppColors.textMuted,
                    ),
                    onSelected: (v) {
                      HapticFeedback.selectionClick();
                      switch (v) {
                        case 'open':
                          onOpenGrades();
                          break;
                        case 'validate':
                          onValidate();
                          break;
                        case 'cancel':
                          onCancel();
                          break;
                      }
                    },
                    itemBuilder: (_) => [
                      const PopupMenuItem<String>(
                        value: 'open',
                        child: Row(
                          children: [
                            Icon(Icons.edit_note_rounded,
                                size: 18, color: AppColors.teacherPrimary),
                            SizedBox(width: 10),
                            Text('Ouvrir la saisie',
                                style: TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      if (statut != 'validee')
                        const PopupMenuItem<String>(
                          value: 'validate',
                          child: Row(
                            children: [
                              Icon(Icons.verified_rounded,
                                  size: 18, color: AppColors.success),
                              SizedBox(width: 10),
                              Text('Valider',
                                  style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w600)),
                            ],
                          ),
                        ),
                      const PopupMenuItem<String>(
                        value: 'cancel',
                        child: Row(
                          children: [
                            Icon(Icons.delete_outline_rounded,
                                size: 18, color: AppColors.danger),
                            SizedBox(width: 10),
                            Text(
                              'Annuler l\'évaluation',
                              style: TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.danger,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MiniMeta extends StatelessWidget {
  final IconData icon;
  final String label;
  const _MiniMeta({required this.icon, required this.label});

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
//  ANIMATION RAPIDE — 220ms, contenu déjà là
// ═══════════════════════════════════════════════════════════════════

class _FastFadeSlide extends StatefulWidget {
  final Widget child;
  final int delay;
  const _FastFadeSlide({required this.child, this.delay = 0});

  @override
  State<_FastFadeSlide> createState() => _FastFadeSlideState();
}

class _FastFadeSlideState extends State<_FastFadeSlide>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.04),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _c, curve: Curves.easeOutCubic));
    Future.delayed(Duration(milliseconds: widget.delay), () {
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
    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(position: _slide, child: widget.child),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SHEET CRÉATION
// ═══════════════════════════════════════════════════════════════════

class _CreateEvalSheet extends ConsumerStatefulWidget {
  final String matiereClasseId;
  final String periodeId;
  final String typeEvaluationId;
  final String autoLibelle;
  final String typeKey;
  final String typeLabel;
  final double defaultCoef;

  const _CreateEvalSheet({
    required this.matiereClasseId,
    required this.periodeId,
    required this.typeEvaluationId,
    required this.autoLibelle,
    required this.typeKey,
    required this.typeLabel,
    required this.defaultCoef,
  });

  @override
  ConsumerState<_CreateEvalSheet> createState() =>
      _CreateEvalSheetState();
}

class _CreateEvalSheetState extends ConsumerState<_CreateEvalSheet> {
  final _noteMaxCtrl = TextEditingController(text: '20');
  late final TextEditingController _coefCtrl;
  DateTime _dateEval = DateTime.now();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _coefCtrl = TextEditingController(
      text: widget.defaultCoef.toStringAsFixed(0),
    );
  }

  @override
  void dispose() {
    _noteMaxCtrl.dispose();
    _coefCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final noteMax = double.tryParse(_noteMaxCtrl.text);
    final coef = double.tryParse(_coefCtrl.text);
    if (noteMax == null || noteMax <= 0) {
      showGomorSnack(context, 'Note max invalide', error: true);
      return;
    }
    if (coef == null || coef <= 0) {
      showGomorSnack(context, 'Coefficient invalide', error: true);
      return;
    }

    setState(() => _saving = true);
    try {
      final resp = await ref.read(teacherRepositoryProvider).creerEvaluation({
        'matiere_classe_id': widget.matiereClasseId,
        'periode_id': widget.periodeId,
        'type_evaluation_id': widget.typeEvaluationId,
        'libelle': widget.autoLibelle,
        'date_evaluation': _dateEval.toIso8601String().split('T').first,
        'note_max': noteMax,
        'coefficient_evaluation': coef,
      });

      final evalId = (resp['id'] ?? '').toString();
      ref.invalidate(evaluationsProvider(widget.matiereClasseId));

      if (!mounted) return;
      Navigator.of(context).pop();

      if (evalId.isNotEmpty) {
        context.push(
          '/teacher/evaluation/$evalId/notes',
          extra: {'matiereClasseId': widget.matiereClasseId},
        );
      } else {
        showGomorSnack(context, '${widget.autoLibelle} créé');
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isCompo = widget.typeKey == 'composition';
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(
          20,
          12,
          20,
          24 + MediaQuery.of(context).viewInsets.bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
            ),
            const SizedBox(height: 22),

            // Header avec illustration
            Row(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    gradient: AppGradients.teacherSoftGradient,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  alignment: Alignment.center,
                  child: FittedBox(
                    child: isCompo
                        ? const TrophyIllustration(size: 44)
                        : const YoungGirlWBookIllustration(size: 44),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Nouveau ${widget.typeLabel}',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                          color: AppColors.teacherInk,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        widget.autoLibelle,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: AppColors.teacherPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // Info
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.teacherSoft,
                borderRadius: BorderRadius.circular(AppRadius.lg),
                border: Border.all(
                  color:
                      AppColors.teacherPrimary.withValues(alpha: 0.15),
                ),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.info_outline_rounded,
                    size: 16,
                    color: AppColors.teacherPrimary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Le numéro est automatique. Les notes alimenteront '
                      'directement le bulletin.',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color:
                            AppColors.teacherInk.withValues(alpha: 0.85),
                        height: 1.35,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            const _FieldLabel('Date de l\'évaluation'),
            _DateField(
              date: _dateEval,
              onChanged: (d) => setState(() => _dateEval = d),
            ),
            const SizedBox(height: 14),

            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const _FieldLabel('Note max'),
                      TextField(
                        controller: _noteMaxCtrl,
                        keyboardType: TextInputType.number,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: AppColors.teacherInk,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const _FieldLabel('Coefficient'),
                      TextField(
                        controller: _coefCtrl,
                        keyboardType: TextInputType.number,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: AppColors.teacherInk,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed:
                        _saving ? null : () => Navigator.pop(context),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      side: const BorderSide(color: AppColors.divider),
                      foregroundColor: AppColors.textSecondary,
                    ),
                    child: const Text('Annuler'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 2,
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.teacherPrimary,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                    ),
                    onPressed: _saving ? null : _submit,
                    icon: _saving
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                              color: Colors.white,
                              strokeWidth: 2,
                            ),
                          )
                        : const Icon(Icons.check_rounded, size: 18),
                    label: Text(_saving ? 'Création…' : 'Créer et noter'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TAB EAFAM
// ═══════════════════════════════════════════════════════════════════

class _EafamTab extends ConsumerWidget {
  final String matiereClasseId;
  const _EafamTab({required this.matiereClasseId});

  Future<void> _create(BuildContext context, WidgetRef ref) async {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      useSafeArea: true,
      useRootNavigator: true,
      isDismissible: true,
      enableDrag: true,
      builder: (_) => _CreateEafamSheet(matiereClasseId: matiereClasseId),
    );
  }
  Future<void> _confirmDelete(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> d,
  ) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Supprimer cet EAFAM ?'),
        content: Text(
          (d['titre'] ?? 'EAFAM').toString(),
          style: const TextStyle(fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Conserver'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.danger,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ref
          .read(teacherRepositoryProvider)
          .supprimerDevoir(d['id'] as String);
      ref.invalidate(devoirsClasseProvider(matiereClasseId));
      if (context.mounted) {
        showGomorSnack(context, 'EAFAM supprimé');
      }
    } catch (e) {
      if (context.mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final eafamAsync = ref.watch(devoirsClasseProvider(matiereClasseId));

    return Stack(
      children: [
        RefreshIndicator(
          color: AppColors.teacherPrimary,
          onRefresh: () async =>
              ref.invalidate(devoirsClasseProvider(matiereClasseId)),
          child: eafamAsync.when(
            loading: () => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.fromLTRB(
                16,
                4,
                16,
                kNavBottomInset(context) + 40,
              ),
              children: const [
                GomorSkeletonList(itemHeight: 84, count: 3),
              ],
            ),
            error: (e, _) => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: [
                SizedBox(
                  height: MediaQuery.of(context).size.height * 0.5,
                  child: GomorErrorView(
                    message: e.toString(),
                    onRetry: () => ref.invalidate(
                        devoirsClasseProvider(matiereClasseId)),
                  ),
                ),
              ],
            ),
            data: (list) {
              if (list.isEmpty) {
                return ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding:
                      const EdgeInsets.fromLTRB(16, 24, 16, 120),
                  children: [
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius:
                            BorderRadius.circular(AppRadius.xxl),
                        border: Border.all(color: AppColors.divider),
                        boxShadow: AppShadows.soft,
                      ),
                      child: Column(
                        children: [
                          const GomorFloat(
                            amplitude: 6,
                            child: SizedBox(
                              width: 140,
                              height: 140,
                              child: FittedBox(
                                child: BookStackLargeurIllustration(
                                  size: 140,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 18),
                          const Text(
                            'Aucun EAFAM',
                            style: TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: AppColors.teacherInk,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Padding(
                            padding: EdgeInsets.symmetric(horizontal: 12),
                            child: Text(
                              'Annoncez un Exercice À Faire À la Maison. '
                              'Les parents sont informés, sans note.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 12.5,
                                color: AppColors.textSecondary,
                                height: 1.45,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                );
              }

              return ListView.builder(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 140),
                itemCount: list.length,
                itemBuilder: (_, i) {
                  final d = list[i] as Map<String, dynamic>;
                  return Padding(
                    padding: EdgeInsets.only(
                      bottom: i < list.length - 1 ? 10 : 0,
                    ),
                    child: _FastFadeSlide(
                      delay: 30 * (i < 10 ? i : 10),
                      child: _EafamCard(
                        data: d,
                        onOpen: () => _showRendus(context, ref, d),
                        onDelete: () => _confirmDelete(context, ref, d),
                      ),
                    ),
                  );
                },
              );
            },
          ),
        ),
        Positioned(
          right: 16,
          bottom: kNavBottomInset(context) - 30,
          child: _ModernFab(
            icon: Icons.add_rounded,
            label: 'Nouvel EAFAM',
            onTap: () {
              HapticFeedback.lightImpact();
              _create(context, ref);
            },
          ),
        ),
      ],
    );
  }

  void _showRendus(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> d,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      useSafeArea: true,
      useRootNavigator: true,
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, ctrl) => Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius:
                BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: FutureBuilder<List<dynamic>>(
            future: ref
                .read(teacherRepositoryProvider)
                .getRendusDevoir(d['id'] as String),
            builder: (ctx, snap) {
              return Column(
                children: [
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
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            gradient: AppGradients.teacherSoftGradient,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          alignment: Alignment.center,
                          child: const FittedBox(
                            child: YoungWBigBookIllustration(size: 32),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            (d['titre'] ?? 'EAFAM').toString(),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: AppColors.teacherInk,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Divider(height: 1, color: AppColors.divider),
                  Expanded(
                    child: !snap.hasData
                        ? const Center(
                            child: GomorLoading(
                                color: AppColors.teacherPrimary),
                          )
                        : ListView.separated(
                            controller: ctrl,
                            padding: const EdgeInsets.all(16),
                            itemCount: snap.data!.length,
                            separatorBuilder: (_, __) =>
                                const SizedBox(height: 6),
                            itemBuilder: (_, i) {
                              final r = snap.data![i]
                                  as Map<String, dynamic>;
                              final prenom =
                                  (r['prenom'] ?? '').toString();
                              final nom = (r['nom'] ?? '').toString();
                              final statut =
                                  (r['statut'] ?? 'a_faire').toString();
                              final color = statut == 'rendu'
                                  ? AppColors.success
                                  : statut == 'en_retard'
                                      ? AppColors.danger
                                      : AppColors.warning;
                              final label = statut == 'rendu'
                                  ? 'FAIT'
                                  : statut == 'en_retard'
                                      ? 'EN RETARD'
                                      : 'À FAIRE';
                              return Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 14, vertical: 10),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(
                                      AppRadius.lg),
                                  border: Border.all(
                                      color: AppColors.divider),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '$prenom $nom'.trim(),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.teacherInk,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding:
                                          const EdgeInsets.symmetric(
                                              horizontal: 8, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: color
                                            .withValues(alpha: 0.12),
                                        borderRadius:
                                            BorderRadius.circular(
                                                AppRadius.pill),
                                      ),
                                      child: Text(
                                        label,
                                        style: TextStyle(
                                          fontSize: 9.5,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 0.4,
                                          color: color,
                                        ),
                                      ),
                                    ),
                                  ],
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
      ),
    );
  }
}

class _EafamCard extends StatelessWidget {
  final Map<String, dynamic> data;
  final VoidCallback onOpen;
  final VoidCallback onDelete;

  const _EafamCard({
    required this.data,
    required this.onOpen,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final titre = (data['titre'] ?? 'EAFAM').toString();
    final consignes = (data['consignes'] ?? '').toString();
    final dateLimite = data['date_limite']?.toString();

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: () {
          HapticFeedback.selectionClick();
          onOpen();
        },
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
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: AppColors.teacherPrimary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.menu_book_rounded,
                  color: AppColors.teacherPrimary,
                  size: 22,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      titre,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    if (consignes.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        consignes,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                          height: 1.35,
                        ),
                      ),
                    ],
                    const SizedBox(height: 5),
                    Row(
                      children: [
                        const Icon(
                          Icons.event_rounded,
                          size: 11,
                          color: AppColors.textMuted,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'À faire pour le ${Formatters.date(dateLimite)}',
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
              ),
              const SizedBox(width: 6),
              Material(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(8),
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: onDelete,
                  child: const Padding(
                    padding: EdgeInsets.all(6),
                    child: Icon(
                      Icons.delete_outline_rounded,
                      size: 18,
                      color: AppColors.textMuted,
                    ),
                  ),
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
//  SHEET CRÉATION EAFAM
// ═══════════════════════════════════════════════════════════════════

class _CreateEafamSheet extends ConsumerStatefulWidget {
  final String matiereClasseId;
  const _CreateEafamSheet({required this.matiereClasseId});

  @override
  ConsumerState<_CreateEafamSheet> createState() =>
      _CreateEafamSheetState();
}

class _CreateEafamSheetState extends ConsumerState<_CreateEafamSheet> {
  final _titreCtrl = TextEditingController();
  final _consignesCtrl = TextEditingController();
  DateTime _dateLimite = DateTime.now().add(const Duration(days: 3));
  bool _saving = false;

  @override
  void dispose() {
    _titreCtrl.dispose();
    _consignesCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_titreCtrl.text.trim().isEmpty) {
      showGomorSnack(context, 'Le titre est requis', error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final resp = await ref.read(teacherRepositoryProvider).creerDevoir({
        'matiere_classe_id': widget.matiereClasseId,
        'titre': _titreCtrl.text.trim(),
        'consignes': _consignesCtrl.text.trim(),
        'date_donnee': DateTime.now().toIso8601String().split('T').first,
        'date_limite': _dateLimite.toIso8601String().split('T').first,
      });
      ref.invalidate(devoirsClasseProvider(widget.matiereClasseId));
      if (!mounted) return;
      Navigator.of(context).pop();
      final nb = resp['nb_eleves_concernes'] ?? 0;
      showGomorSnack(
        context,
        'EAFAM annoncé à $nb élève${nb > 1 ? 's' : ''}',
        icon: Icons.check_circle_rounded,
      );
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(
          20,
          12,
          20,
          24 + MediaQuery.of(context).viewInsets.bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
            ),
            const SizedBox(height: 22),
            Row(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    gradient: AppGradients.teacherSoftGradient,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  alignment: Alignment.center,
                  child: const FittedBox(
                    child: BookStackLargeurIllustration(size: 44),
                  ),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Nouvel EAFAM',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                          color: AppColors.teacherInk,
                        ),
                      ),
                      SizedBox(height: 3),
                      Text(
                        'Exercice À Faire À la Maison — non noté',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 22),

            const _FieldLabel('Titre'),
            TextField(
              controller: _titreCtrl,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                hintText: 'Ex : Exercice 5 page 42',
              ),
            ),
            const SizedBox(height: 14),

            const _FieldLabel('Consignes (optionnel)'),
            TextField(
              controller: _consignesCtrl,
              maxLines: 3,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                hintText: 'Détails, page, chapitre…',
              ),
            ),
            const SizedBox(height: 14),

            const _FieldLabel('À rendre pour le'),
            _DateField(
              date: _dateLimite,
              onChanged: (d) => setState(() => _dateLimite = d),
              minDate: DateTime.now(),
            ),
            const SizedBox(height: 24),

            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.teacherPrimary,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                ),
                onPressed: _saving ? null : _submit,
                icon: _saving
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2,
                        ),
                      )
                    : const Icon(Icons.send_rounded, size: 18),
                label: Text(
                  _saving ? 'Envoi…' : 'Annoncer aux élèves',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════════

class _DateField extends StatelessWidget {
  final DateTime date;
  final ValueChanged<DateTime> onChanged;
  final DateTime? minDate;

  const _DateField({
    required this.date,
    required this.onChanged,
    this.minDate,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.teacherSoft,
      borderRadius: BorderRadius.circular(AppRadius.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.md),
        onTap: () async {
          final picked = await showDatePicker(
            context: context,
            initialDate: date,
            firstDate: minDate ?? DateTime(2020),
            lastDate: DateTime(2035),
          );
          if (picked != null) onChanged(picked);
        },
        child: Padding(
          padding:
              const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(
            children: [
              const Icon(
                Icons.calendar_today_rounded,
                size: 18,
                color: AppColors.teacherPrimary,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  Formatters.date(date.toIso8601String()),
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: AppColors.teacherInk,
                  ),
                ),
              ),
              const Icon(
                Icons.chevron_right_rounded,
                size: 20,
                color: AppColors.textMuted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  final String label;
  const _FieldLabel(this.label);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6, left: 4),
      child: Text(
        label.toUpperCase(),
        style: const TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.0,
          color: AppColors.textSecondary,
        ),
      ),
    );
  }
}