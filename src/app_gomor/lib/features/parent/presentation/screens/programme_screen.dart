// lib/features/parent/presentation/screens/programme_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/sheet_helpers.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Programme d'études officiel du niveau de l'enfant
// ═══════════════════════════════════════════════════════════════════

class ProgrammeScreen extends ConsumerStatefulWidget {
  final String eleveId;
  final String eleveNom;
  const ProgrammeScreen({
    super.key,
    required this.eleveId,
    required this.eleveNom,
  });

  @override
  ConsumerState<ProgrammeScreen> createState() => _ProgrammeScreenState();
}

class _ProgrammeScreenState extends ConsumerState<ProgrammeScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  final Set<String> _expanded = {};
  final ScrollController _scroll = ScrollController();
  final Map<String, GlobalKey> _matiereKeys = {};

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(programmeEnfantProvider(widget.eleveId));

    return Scaffold(
      backgroundColor: AppColors.background,
      body: async.when(
        loading: () => const GomorSkeletonList(itemHeight: 120),
        error: (e, _) => GomorErrorView(
          message: e.toString(),
          onRetry: () =>
              ref.invalidate(programmeEnfantProvider(widget.eleveId)),
        ),
        data: (prog) => _buildBody(prog),
      ),
    );
  }

  Widget _buildBody(ProgrammeData prog) {
    final matieresFiltrees = _filterMatieres(prog.matieres);
    final totalLecons = prog.matieres.fold<int>(0, (s, m) => s + m.nbLecons);
    final gradient = _gradientForCycle(prog.cycle['code']?.toString() ?? '');

    return RefreshIndicator(
      color: AppColors.parentPrimary,
      onRefresh: () async =>
          ref.invalidate(programmeEnfantProvider(widget.eleveId)),
      child: CustomScrollView(
        controller: _scroll,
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
                    'Programme',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),
                  Text(
                    '${prog.niveau['libelle'] ?? ''} · ${prog.cycle['libelle'] ?? ''}',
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
                // ── HERO ──────────────────────────────────
                _ProgrammeHero(
                  eleveNom: widget.eleveNom,
                  classe: prog.classe['libelle']?.toString() ?? '',
                  niveau: prog.niveau['libelle']?.toString() ?? '',
                  cycle: prog.cycle['libelle']?.toString() ?? '',
                  nbMatieres: prog.matieres.length,
                  nbLecons: totalLecons,
                  gradient: gradient,
                ),
                const SizedBox(height: 16),

                // ── SEARCH ────────────────────────────────
                _SearchBar(
                  controller: _searchCtrl,
                  onChanged: (v) => setState(() => _query = v),
                ),

                // ── CHIPS navigation matières ─────────────
                if (_query.isEmpty && prog.matieres.length > 1) ...[
                  const SizedBox(height: 14),
                  _MatieresChips(
                    matieres: prog.matieres,
                    onTap: (code) => _scrollToMatiere(code),
                  ),
                ],

                const SizedBox(height: 16),

                // ── RÉSULTATS / MATIÈRES ──────────────────
                if (_query.isNotEmpty)
                  _SearchHint(
                    nbResultats: matieresFiltrees
                        .fold<int>(0, (s, m) => s + m.lecons.length),
                    query: _query,
                  ),

                for (int i = 0; i < matieresFiltrees.length; i++)
                  Padding(
                    padding: EdgeInsets.only(
                      bottom: i < matieresFiltrees.length - 1 ? 12 : 0,
                    ),
                    child: _MatiereCard(
                      key: _keyFor(matieresFiltrees[i].code),
                      matiere: matieresFiltrees[i],
                      isExpanded: _expanded.contains(matieresFiltrees[i].id),
                      query: _query,
                      isElementaire:
                          prog.cycle['code']?.toString() == 'elementaire',
                      onToggle: () => setState(() {
                        if (_expanded.contains(matieresFiltrees[i].id)) {
                          _expanded.remove(matieresFiltrees[i].id);
                        } else {
                          _expanded.add(matieresFiltrees[i].id);
                        }
                      }),
                    ),
                  ),

                if (matieresFiltrees.isEmpty && _query.isNotEmpty)
                  const Padding(
                    padding: EdgeInsets.only(top: 60),
                    child: GomorEmptyView(
                      message: 'Aucun résultat',
                      subtitle: 'Essayez un autre mot-clé.',
                      icon: Icons.search_off_rounded,
                    ),
                  ),

                const SizedBox(height: 24),
                const _Footer(),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  GlobalKey _keyFor(String code) =>
      _matiereKeys.putIfAbsent(code, () => GlobalKey());

  void _scrollToMatiere(String code) {
    final key = _matiereKeys[code];
    if (key?.currentContext != null) {
      Scrollable.ensureVisible(
        key!.currentContext!,
        duration: const Duration(milliseconds: 420),
        curve: Curves.easeOutCubic,
        alignment: 0.05,
      );
    }
  }

  List<ProgrammeMatiere> _filterMatieres(List<ProgrammeMatiere> src) {
    if (_query.isEmpty) return src;
    final q = _query.toLowerCase();
    final out = <ProgrammeMatiere>[];
    for (final m in src) {
      final matcheMatiere = m.libelle.toLowerCase().contains(q);
      final leconsMatchees = m.lecons
          .where((l) => l.titre.toLowerCase().contains(q))
          .toList();
      if (matcheMatiere || leconsMatchees.isNotEmpty) {
        out.add(ProgrammeMatiere(
          id: m.id, code: m.code, libelle: m.libelle, ordre: m.ordre,
          nbLecons: m.nbLecons, coefficient: m.coefficient,
          volumeHoraireHebdo: m.volumeHoraireHebdo, meta: m.meta,
          lecons: matcheMatiere ? m.lecons : leconsMatchees,
        ));
      }
    }
    return out;
  }

  Gradient _gradientForCycle(String cycleCode) {
    switch (cycleCode) {
      case 'prescolaire':
        return const LinearGradient(
          begin: Alignment.topLeft, end: Alignment.bottomRight,
          colors: [Color(0xFFFF9A9E), Color(0xFFFECFEF)],
        );
      case 'elementaire':
        return AppGradients.orange;
      case 'moyen':
        return AppGradients.parentHero;
      case 'secondaire':
        return AppGradients.navy;
      default:
        return AppGradients.parentHero;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO
// ═══════════════════════════════════════════════════════════════════

class _ProgrammeHero extends StatelessWidget {
  final String eleveNom, classe, niveau, cycle;
  final int nbMatieres, nbLecons;
  final Gradient gradient;

  const _ProgrammeHero({
    required this.eleveNom, required this.classe, required this.niveau,
    required this.cycle, required this.nbMatieres, required this.nbLecons,
    required this.gradient,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 12, bottom: 4),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: gradient.colors.first.withValues(alpha: 0.35),
            blurRadius: 24, offset: const Offset(0, 12),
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
              right: 20, bottom: -40,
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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 56, height: 56,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.2),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.4),
                            width: 2,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: const Icon(
                          Icons.menu_book_rounded,
                          color: Colors.white, size: 26,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'PROGRAMME OFFICIEL',
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.85),
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.2,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              eleveNom.isEmpty ? 'Élève' : eleveNom,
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
                            Text(
                              [classe, niveau, cycle]
                                  .where((s) => s.isNotEmpty)
                                  .join(' · '),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.85),
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      const SizedBox(
                        width: 70, height: 70,
                        child: FittedBox(
                          child: BookStackLargeurIllustration(
                            size: 70, animated: true,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: _HeroStat(
                          icon: Icons.auto_stories_rounded,
                          label: 'Matières',
                          value: '$nbMatieres',
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _HeroStat(
                          icon: Icons.list_alt_rounded,
                          label: 'Leçons',
                          value: '$nbLecons',
                        ),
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

class _HeroStat extends StatelessWidget {
  final IconData icon;
  final String label, value;
  const _HeroStat({
    required this.icon, required this.label, required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
      ),
      child: Row(
        children: [
          Icon(icon, color: Colors.white, size: 16),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label.toUpperCase(),
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.8,
                    color: Colors.white.withValues(alpha: 0.75),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                    letterSpacing: -0.3,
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
//  SEARCH BAR
// ═══════════════════════════════════════════════════════════════════

class _SearchBar extends StatelessWidget {
  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  const _SearchBar({required this.controller, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: TextField(
        controller: controller,
        onChanged: onChanged,
        textInputAction: TextInputAction.search,
        decoration: InputDecoration(
          hintText: 'Rechercher une leçon…',
          hintStyle: const TextStyle(
            color: AppColors.textMuted,
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
          ),
          prefixIcon: const Icon(
            Icons.search_rounded, color: AppColors.textMuted, size: 20,
          ),
          suffixIcon: controller.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.close_rounded, size: 18),
                  onPressed: () {
                    controller.clear();
                    onChanged('');
                  },
                )
              : null,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16, vertical: 14,
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CHIPS MATIÈRES — navigation rapide
// ═══════════════════════════════════════════════════════════════════

class _MatieresChips extends StatelessWidget {
  final List<ProgrammeMatiere> matieres;
  final void Function(String code) onTap;
  const _MatieresChips({required this.matieres, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: matieres.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final m = matieres[i];
          final color = _colorForMatiere(m.code);
          final icon = _iconForMatiere(m.code);
          return Material(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.pill),
            child: InkWell(
              borderRadius: BorderRadius.circular(AppRadius.pill),
              onTap: () => onTap(m.code),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12, vertical: 8,
                ),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                  border: Border.all(color: color.withValues(alpha: 0.3)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(icon, size: 13, color: color),
                    const SizedBox(width: 6),
                    Text(
                      m.libelle,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: color,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6, vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                      ),
                      child: Text(
                        '${m.nbLecons}',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: color,
                        ),
                      ),
                    ),
                  ],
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
//  HINT DE RECHERCHE
// ═══════════════════════════════════════════════════════════════════

class _SearchHint extends StatelessWidget {
  final int nbResultats;
  final String query;
  const _SearchHint({required this.nbResultats, required this.query});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          gradient: AppGradients.purpleSoft,
          borderRadius: BorderRadius.circular(AppRadius.lg),
        ),
        child: Row(
          children: [
            const Icon(
              Icons.search_rounded, size: 14,
              color: AppColors.parentPrimary,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                '$nbResultats résultat${nbResultats > 1 ? 's' : ''} pour « $query »',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: AppColors.parentPrimary,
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
//  CARTE MATIÈRE — expandable
// ═══════════════════════════════════════════════════════════════════

class _MatiereCard extends StatelessWidget {
  final ProgrammeMatiere matiere;
  final bool isExpanded;
  final bool isElementaire;
  final String query;
  final VoidCallback onToggle;

  const _MatiereCard({
    super.key,
    required this.matiere, required this.isExpanded,
    required this.isElementaire, required this.query,
    required this.onToggle,
  });

  @override
  Widget build(BuildContext context) {
    final color = _colorForMatiere(matiere.code);
    final icon = _iconForMatiere(matiere.code);

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onToggle,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(
              color: isExpanded
                  ? color.withValues(alpha: 0.45)
                  : AppColors.divider,
              width: isExpanded ? 1.6 : 1,
            ),
            boxShadow: isExpanded
                ? AppShadows.colored(color, alpha: 0.15)
                : AppShadows.soft,
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // ── Header ─────────────────────────────
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      Container(
                        width: 46, height: 46,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              color.withValues(alpha: 0.18),
                              color.withValues(alpha: 0.08),
                            ],
                          ),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        alignment: Alignment.center,
                        child: Icon(icon, color: color, size: 22),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              matiere.libelle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.3,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Row(
                              children: [
                                if (matiere.coefficient != null) ...[
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 7, vertical: 2,
                                    ),
                                    decoration: BoxDecoration(
                                      color: color.withValues(alpha: 0.12),
                                      borderRadius: BorderRadius.circular(
                                        AppRadius.pill,
                                      ),
                                    ),
                                    child: Text(
                                      'Coef. ${matiere.coefficient}',
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w800,
                                        color: color,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                ],
                                Text(
                                  '${matiere.nbLecons} leçon${matiere.nbLecons > 1 ? 's' : ''}',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      AnimatedRotation(
                        turns: isExpanded ? 0.5 : 0,
                        duration: const Duration(milliseconds: 220),
                        curve: Curves.easeOutCubic,
                        child: Container(
                          width: 32, height: 32,
                          decoration: BoxDecoration(
                            color: color.withValues(alpha: 0.12),
                            shape: BoxShape.circle,
                          ),
                          alignment: Alignment.center,
                          child: Icon(
                            Icons.keyboard_arrow_down_rounded,
                            size: 20, color: color,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // ── Body : leçons ─────────────────────
                AnimatedSize(
                  duration: const Duration(milliseconds: 260),
                  curve: Curves.easeOutCubic,
                  child: isExpanded
                      ? Container(
                          decoration: const BoxDecoration(
                            border: Border(
                              top: BorderSide(color: AppColors.divider),
                            ),
                          ),
                          padding: const EdgeInsets.fromLTRB(
                            14, 12, 14, 16,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              for (int i = 0; i < matiere.lecons.length; i++)
                                Padding(
                                  padding: EdgeInsets.only(
                                    bottom: i < matiere.lecons.length - 1
                                        ? 8
                                        : 0,
                                  ),
                                  child: _LeconTile(
                                    index: i + 1,
                                    lecon: matiere.lecons[i],
                                    color: color,
                                    query: query,
                                    onTap: () => _openLeconDetail(
                                      context,
                                      matiere.libelle,
                                      matiere.lecons[i],
                                      color,
                                    ),
                                  ),
                                ),
                              if (matiere.lecons.isEmpty)
                                Container(
                                  padding: const EdgeInsets.all(16),
                                  decoration: BoxDecoration(
                                    color: AppColors.surfaceAlt,
                                    borderRadius: BorderRadius.circular(
                                      AppRadius.lg,
                                    ),
                                  ),
                                  child: const Text(
                                    'Détail non fourni pour cette matière.',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: AppColors.textSecondary,
                                      fontStyle: FontStyle.italic,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        )
                      : const SizedBox.shrink(),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static void _openLeconDetail(
    BuildContext context, String matiereLibelle,
    ProgrammeLecon lecon, Color color,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.95,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => _LeconDetailSheet(
          matiereLibelle: matiereLibelle,
          lecon: lecon,
          color: color,
          controller: scrollCtrl,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TUILE LEÇON
// ═══════════════════════════════════════════════════════════════════

class _LeconTile extends StatelessWidget {
  final int index;
  final ProgrammeLecon lecon;
  final Color color;
  final String query;
  final VoidCallback onTap;

  const _LeconTile({
    required this.index, required this.lecon, required this.color,
    required this.query, required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final hasDetail = lecon.detail.isNotEmpty &&
        (lecon.detail['contenu'] != null || lecon.detail['contenu'] == '');

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: hasDetail ? onTap : null,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: AppColors.surfaceAlt,
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(
              color: color.withValues(alpha: 0.12),
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 26, height: 26,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(8),
                ),
                alignment: Alignment.center,
                child: Text(
                  '$index',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: color,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _HighlightText(
                  text: lecon.titre,
                  query: query,
                  baseStyle: const TextStyle(
                    fontSize: 13,
                    height: 1.4,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                  highlightColor: color,
                ),
              ),
              if (hasDetail) ...[
                const SizedBox(width: 6),
                Icon(
                  Icons.chevron_right_rounded,
                  size: 18,
                  color: color.withValues(alpha: 0.6),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TEXTE AVEC HIGHLIGHT
// ═══════════════════════════════════════════════════════════════════

class _HighlightText extends StatelessWidget {
  final String text, query;
  final TextStyle baseStyle;
  final Color highlightColor;
  const _HighlightText({
    required this.text, required this.query,
    required this.baseStyle, required this.highlightColor,
  });

  @override
  Widget build(BuildContext context) {
    if (query.isEmpty) return Text(text, style: baseStyle);
    final lower = text.toLowerCase();
    final q = query.toLowerCase();
    final spans = <TextSpan>[];
    int start = 0;
    while (true) {
      final idx = lower.indexOf(q, start);
      if (idx < 0) {
        spans.add(TextSpan(text: text.substring(start), style: baseStyle));
        break;
      }
      if (idx > start) {
        spans.add(TextSpan(text: text.substring(start, idx), style: baseStyle));
      }
      spans.add(TextSpan(
        text: text.substring(idx, idx + q.length),
        style: baseStyle.copyWith(
          color: highlightColor,
          backgroundColor: highlightColor.withValues(alpha: 0.15),
          fontWeight: FontWeight.w800,
        ),
      ));
      start = idx + q.length;
    }
    return RichText(text: TextSpan(children: spans));
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL LEÇON — rendu récursif (élémentaire & autres)
// ═══════════════════════════════════════════════════════════════════

class _LeconDetailSheet extends StatelessWidget {
  final String matiereLibelle;
  final ProgrammeLecon lecon;
  final Color color;
  final ScrollController controller;

  const _LeconDetailSheet({
    required this.matiereLibelle, required this.lecon,
    required this.color, required this.controller,
  });

  @override
  Widget build(BuildContext context) {
    final type = lecon.detail['type']?.toString() ?? 'texte';
    final contenu = lecon.detail['contenu'];

    return Column(
      children: [
        const _SheetHandle(),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
          child: Row(
            children: [
              Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      color.withValues(alpha: 0.18),
                      color.withValues(alpha: 0.06),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.description_rounded, color: Colors.white, size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      matiereLibelle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                        color: color,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      lecon.titre,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                        color: AppColors.textPrimary,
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
            padding: EdgeInsets.fromLTRB(
              20, 20, 20, sheetBottomInset(context, extra: 12),
            ),
            children: [
              _RenderedContent(
                type: type,
                contenu: contenu,
                color: color,
                depth: 0,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  RENDU RÉCURSIF DU CONTENU (str / list / dict)
// ═══════════════════════════════════════════════════════════════════

class _RenderedContent extends StatelessWidget {
  final String type;
  final dynamic contenu;
  final Color color;
  final int depth;

  const _RenderedContent({
    required this.type, required this.contenu,
    required this.color, this.depth = 0,
  });

  @override
  Widget build(BuildContext context) {
    // String
    if (contenu is String) {
      return _buildParagraph(contenu as String);
    }
    // List
    if (contenu is List) {
      return _buildList(context, contenu as List);
    }
    // Map (dict)
    if (contenu is Map) {
      return _buildMap(context, contenu as Map);
    }
    // Fallback
    return _buildParagraph(contenu?.toString() ?? '');
  }

  Widget _buildParagraph(String s) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Text(
        s,
        style: const TextStyle(
          fontSize: 13,
          height: 1.5,
          color: AppColors.textPrimary,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }

  Widget _buildList(BuildContext context, List list) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (int i = 0; i < list.length; i++)
          Padding(
            padding: EdgeInsets.only(bottom: i < list.length - 1 ? 8 : 0),
            child: _ListItem(item: list[i], index: i, color: color),
          ),
      ],
    );
  }

  Widget _buildMap(BuildContext context, Map map) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final entry in map.entries)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _MapEntry(
              cle: entry.key.toString(),
              valeur: entry.value,
              color: color,
            ),
          ),
      ],
    );
  }
}

class _ListItem extends StatelessWidget {
  final dynamic item;
  final int index;
  final Color color;

  const _ListItem({
    required this.item, required this.index, required this.color,
  });

  @override
  Widget build(BuildContext context) {
    if (item is String) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.divider),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 22, height: 22,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(6),
              ),
              alignment: Alignment.center,
              child: Text(
                '•',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: color,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                item as String,
                style: const TextStyle(
                  fontSize: 12.5,
                  height: 1.45,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textPrimary,
                ),
              ),
            ),
          ],
        ),
      );
    }
    if (item is Map) {
      return _RenderedContent(
        type: 'objet',
        contenu: item,
        color: color,
        depth: 1,
      );
    }
    return _ListItem(
      item: item.toString(), index: index, color: color,
    );
  }
}

class _MapEntry extends StatelessWidget {
  final String cle;
  final dynamic valeur;
  final Color color;

  const _MapEntry({
    required this.cle, required this.valeur, required this.color,
  });

  @override
  Widget build(BuildContext context) {
    // Cas trivial : clé = string, valeur = string
    if (valeur is String) {
      return Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.surfaceAlt,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.divider),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _prettyKey(cle),
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
                color: color,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              valeur as String,
              style: const TextStyle(
                fontSize: 13,
                height: 1.5,
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
              ),
            ),
          ],
        ),
      );
    }
    // Sinon : accordéon récursif
    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.surfaceAlt,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(color: AppColors.divider),
        ),
        child: ExpansionTile(
          tilePadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
          title: Text(
            _prettyKey(cle),
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.1,
              color: color,
            ),
          ),
          iconColor: color,
          collapsedIconColor: color,
          children: [
            _RenderedContent(
              type: 'recursif', contenu: valeur, color: color, depth: 1,
            ),
          ],
        ),
      ),
    );
  }

  static String _prettyKey(String k) {
    return k
        .replaceAll('_', ' ')
        .split(' ')
        .map((w) => w.isEmpty ? '' : '${w[0].toUpperCase()}${w.substring(1)}')
        .join(' ');
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FOOTER + HANDLE
// ═══════════════════════════════════════════════════════════════════

class _Footer extends StatelessWidget {
  const _Footer();
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        children: [
          Opacity(
            opacity: 0.5,
            child: Image.asset(
              'assets/images/books_stack_longeur/books_stack_longeur.png',
              width: 48, height: 48,
              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Programme officiel',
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

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(top: 10, bottom: 14),
        width: 40, height: 4,
        decoration: BoxDecoration(
          color: AppColors.divider,
          borderRadius: BorderRadius.circular(99),
        ),
      );
}

// ═══════════════════════════════════════════════════════════════════
//  MAPPING COULEURS + ICÔNES PAR MATIÈRE
// ═══════════════════════════════════════════════════════════════════

Color _colorForMatiere(String code) {
  final c = code.toUpperCase();
  if (c.contains('FRAN'))     return AppColors.accentBlue;
  if (c.contains('MATH'))     return AppColors.parentPrimary;
  if (c.contains('ANGLAIS'))  return AppColors.accentTeal;
  if (c.contains('HIST'))     return AppColors.accentOrange;
  if (c.contains('GEO'))      return AppColors.success;
  if (c.contains('SVT'))      return AppColors.teacherPrimary;
  if (c.contains('PHYS'))     return AppColors.accentPink;
  if (c.contains('PHILO'))    return AppColors.accentPurple;
  if (c.contains('EPS'))      return AppColors.danger;
  if (c.contains('ART'))      return AppColors.accentCoral;
  if (c.contains('MUSIQ'))    return AppColors.accentYellow;
  if (c.contains('MORALE'))   return AppColors.accentNavy;
  if (c.contains('LECT'))     return AppColors.accentBlue;
  if (c.contains('ECRIT'))    return AppColors.accentOrange;
  if (c.contains('CALCUL'))   return AppColors.parentPrimary;
  return AppColors.parentPrimary;
}

IconData _iconForMatiere(String code) {
  final c = code.toUpperCase();
  if (c.contains('FRAN'))     return Icons.menu_book_rounded;
  if (c.contains('MATH'))     return Icons.calculate_rounded;
  if (c.contains('ANGLAIS'))  return Icons.translate_rounded;
  if (c.contains('HIST'))     return Icons.history_edu_rounded;
  if (c.contains('GEO'))      return Icons.public_rounded;
  if (c.contains('SVT'))      return Icons.biotech_rounded;
  if (c.contains('PHYS'))     return Icons.science_rounded;
  if (c.contains('PHILO'))    return Icons.psychology_rounded;
  if (c.contains('EPS'))      return Icons.sports_soccer_rounded;
  if (c.contains('ART') || c.contains('DESSIN')) return Icons.palette_rounded;
  if (c.contains('MUSIQ') || c.contains('CHANT')) return Icons.music_note_rounded;
  if (c.contains('MORALE'))   return Icons.volunteer_activism_rounded;
  if (c.contains('LECT'))     return Icons.auto_stories_rounded;
  if (c.contains('ECRIT'))    return Icons.edit_note_rounded;
  if (c.contains('CALCUL'))   return Icons.calculate_rounded;
  if (c.contains('CIVIQ'))    return Icons.gavel_rounded;
  if (c.contains('SANIT'))    return Icons.medical_services_rounded;
  return Icons.menu_book_rounded;
}