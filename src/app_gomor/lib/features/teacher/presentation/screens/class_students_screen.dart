// lib/features/teacher/presentation/screens/class_students_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/sheet_helpers.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';
// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN PRINCIPAL — Mes élèves pour cette matière-classe
//  ▸ Barre de recherche (nom, prénom, matricule)
//  ▸ Liste scannable (45+ élèves OK)
//  ▸ Tap sur élève → sheet moderne avec actions scopées à MA matière
// ═══════════════════════════════════════════════════════════════════

class ClassStudentsScreen extends ConsumerStatefulWidget {
  final String matiereClasseId;
  final String libelle;
  final String classeId;

  const ClassStudentsScreen({
    super.key,
    required this.matiereClasseId,
    required this.libelle,
    this.classeId = '',
  });

  @override
  ConsumerState<ClassStudentsScreen> createState() =>
      _ClassStudentsScreenState();
}

class _ClassStudentsScreenState
    extends ConsumerState<ClassStudentsScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _filter(List<dynamic> eleves) {
    final list = eleves.cast<Map<String, dynamic>>();
    if (_query.trim().isEmpty) return list;
    final q = _query.trim().toLowerCase();
    return list.where((e) {
      final nom = '${e['prenom']} ${e['nom']}'.toLowerCase();
      final mat = (e['matricule'] ?? '').toString().toLowerCase();
      return nom.contains(q) || mat.contains(q);
    }).toList();
  }

  void _openStudentSheet(Map<String, dynamic> eleve) {
    HapticFeedback.selectionClick();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      useSafeArea: true,
      useRootNavigator: true,     // ⬅️ si manquant, ajoute
      isDismissible: true,        // ⬅️ clic ailleurs ferme
      enableDrag: true,       
      builder: (_) => _StudentDetailSheet(
        eleve: eleve,
        matiereClasseId: widget.matiereClasseId,
        matiereLabel: widget.libelle,
        classeId: widget.classeId,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final elevesAsync =
        ref.watch(elevesClasseProvider(widget.matiereClasseId));
    final statsAsync = ref.watch(statsClasseProvider(
      (matiereClasseId: widget.matiereClasseId, periodeId: null),
    ));

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async {
          ref.invalidate(elevesClasseProvider(widget.matiereClasseId));
          ref.invalidate(statsClasseProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ─── HEADER ─────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 90,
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
                titlePadding:
                    const EdgeInsets.fromLTRB(56, 0, 16, 14),
                title: Text(
                  widget.libelle.isEmpty ? 'Mes élèves' : widget.libelle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: AppColors.teacherInk,
                  ),
                ),
              ),
            ),

            SliverPadding(
              padding: EdgeInsets.fromLTRB(16, 8, 16, kNavBottomInset(context) + 24),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // ─── HERO STATS ─────────────────────
                  statsAsync.when(
                    loading: () =>
                        const GomorSkeletonCard(height: 160),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (s) => _StatsHero(
                      stats: s,
                      classeLabel: widget.libelle,
                    ),
                  ),

                  // ─── ACTIONS MATIÈRE ────────────────
                  const TeacherSectionLabel(
                    title: 'Actions',
                    subtitle: 'Ce que vous pouvez faire',
                  ),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1.45,
                    children: [
                      TeacherFadeSlide(
                        delay: 60,
                        child: TeacherActionTile(
                          label: 'Évaluations',
                          subtitle: 'Créer / noter',
                          icon: Icons.grade_rounded,
                          color: AppColors.teacherPrimary,
                          onTap: () => context.push(
                            '/teacher/class/${widget.matiereClasseId}/evaluations',
                            extra: {'matiereLabel': widget.libelle},
                          ),
                        ),
                      ),
                      TeacherFadeSlide(
                        delay: 120,
                        child: TeacherActionTile(
                          label: 'EAFAM',
                          subtitle: 'Exercices maison',
                          icon: Icons.menu_book_rounded,
                          color: AppColors.accentOrange,
                          onTap: () => context.push(
                            '/teacher/class/${widget.matiereClasseId}/evaluations',
                            extra: {'matiereLabel': widget.libelle},
                          ),
                        ),
                      ),
                      TeacherFadeSlide(
                        delay: 180,
                        child: TeacherActionTile(
                          label: 'Faire l\'appel',
                          subtitle: 'Présences',
                          icon: Icons.checklist_rtl_rounded,
                          color: AppColors.accentTeal,
                          onTap: () => context.push(
                            '/teacher/class/${widget.matiereClasseId}/appel',
                          ),
                        ),
                      ),
                      TeacherFadeSlide(
                        delay: 240,
                        child: TeacherActionTile(
                          label: 'Annonces',
                          subtitle: 'À la classe',
                          icon: Icons.campaign_rounded,
                          color: AppColors.accentPurple,
                          onTap: () {
                            if (widget.classeId.isEmpty) {
                              showGomorSnack(
                                context,
                                'Classe introuvable',
                                error: true,
                              );
                              return;
                            }
                            context.push(
                              '/teacher/class/${widget.classeId}/annonces',
                            );
                          },
                        ),
                      ),
                    ],
                  ),

                  // ─── RECHERCHE ──────────────────────
                  const TeacherSectionLabel(
                    title: 'Élèves',
                    subtitle: 'Cherchez et touchez pour agir',
                  ),
                  elevesAsync.maybeWhen(
                    data: (list) => _SearchBar(
                      controller: _searchCtrl,
                      onChanged: (v) => setState(() => _query = v),
                      resultCount: _filter(list).length,
                      totalCount: list.length,
                    ),
                    orElse: () => const SizedBox.shrink(),
                  ),

                  const SizedBox(height: 12),

                  // ─── LISTE ÉLÈVES ───────────────────
                  elevesAsync.when(
                    loading: () => const GomorSkeletonList(
                      itemHeight: 72,
                      count: 6,
                    ),
                    error: (e, _) => GomorErrorView(
                      message: e.toString(),
                      onRetry: () => ref.invalidate(
                        elevesClasseProvider(widget.matiereClasseId),
                      ),
                    ),
                    data: (list) {
                      if (list.isEmpty) {
                        return const Padding(
                          padding: EdgeInsets.only(top: 20),
                          child: TeacherEmpty(
                            icon: Icons.group_off_rounded,
                            message: 'Aucun élève inscrit',
                            subtitle:
                                'Les élèves inscrits dans cette classe apparaîtront ici.',
                          ),
                        );
                      }
                      final filtered = _filter(list);
                      if (filtered.isEmpty) {
                        return const Padding(
                          padding: EdgeInsets.only(top: 40),
                          child: TeacherEmpty(
                            icon: Icons.search_off_rounded,
                            message: 'Aucun résultat',
                            subtitle:
                                'Essayez un autre nom ou matricule.',
                          ),
                        );
                      }
                      return Column(
                        children: [
                          for (int i = 0; i < filtered.length; i++)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: TeacherFadeSlide(
                                delay: 20 * (i < 12 ? i : 12),
                                child: _EleveTile(
                                  data: filtered[i],
                                  onTap: () =>
                                      _openStudentSheet(filtered[i]),
                                ),
                              ),
                            ),
                        ],
                      );
                    },
                  ),
                ]),
              ),
            ),
          ],
        ),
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
  final int resultCount;
  final int totalCount;

  const _SearchBar({
    required this.controller,
    required this.onChanged,
    required this.resultCount,
    required this.totalCount,
  });

  @override
  Widget build(BuildContext context) {
    final hasQuery = controller.text.isNotEmpty;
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
        style: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: AppColors.teacherInk,
        ),
        decoration: InputDecoration(
          hintText: 'Rechercher un élève…',
          hintStyle: const TextStyle(
            color: AppColors.textMuted,
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
          ),
          prefixIcon: const Icon(
            Icons.search_rounded,
            color: AppColors.textMuted,
            size: 20,
          ),
          suffixIcon: hasQuery
              ? Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.teacherSoft,
                        borderRadius:
                            BorderRadius.circular(AppRadius.pill),
                      ),
                      child: Text(
                        '$resultCount/$totalCount',
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.teacherPrimary,
                        ),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded, size: 18),
                      onPressed: () {
                        controller.clear();
                        onChanged('');
                      },
                    ),
                  ],
                )
              : null,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 14,
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO STATS
// ═══════════════════════════════════════════════════════════════════

class _StatsHero extends StatelessWidget {
  final Map<String, dynamic> stats;
  final String classeLabel;

  const _StatsHero({required this.stats, required this.classeLabel});

  @override
  Widget build(BuildContext context) {
    final moyenne = (stats['moyenne'] as num?)?.toDouble();
    final taux = (stats['taux_reussite_pct'] as num?)?.toDouble();
    final nbNotes = (stats['nb_notes'] as int?) ?? 0;
    final nbEleves = (stats['nb_eleves'] as int?) ?? 0;
    final progress =
        moyenne != null ? (moyenne / 20).clamp(0.0, 1.0) : 0.0;

    return TeacherHero(
      kicker: 'MA CLASSE',
      title: classeLabel,
      subtitle: nbEleves > 0
          ? '$nbEleves élèves · $nbNotes notes saisies'
          : 'Aucune donnée pour le moment',
      icon: Icons.insights_rounded,
      footer: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'MOYENNE DE LA CLASSE',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.1,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              moyenne != null
                                  ? moyenne.toStringAsFixed(2)
                                  : '—',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 26,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.8,
                                height: 1.1,
                              ),
                            ),
                            if (moyenne != null)
                              Padding(
                                padding: const EdgeInsets.only(
                                    bottom: 3, left: 4),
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
                      ],
                    ),
                  ),
                  if (taux != null)
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.2),
                        borderRadius:
                            BorderRadius.circular(AppRadius.pill),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.trending_up_rounded,
                            size: 12,
                            color: Colors.white,
                          ),
                          const SizedBox(width: 5),
                          Text(
                            '${taux.toStringAsFixed(0)}% réussite',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
              if (moyenne != null) ...[
                const SizedBox(height: 10),
                Container(
                  height: 6,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                  ),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: progress == 0 ? 0.02 : progress,
                      child: Container(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius:
                              BorderRadius.circular(AppRadius.pill),
                        ),
                      ),
                    ),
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

// ═══════════════════════════════════════════════════════════════════
//  TUILE ÉLÈVE — compacte, scannable
// ═══════════════════════════════════════════════════════════════════

class _EleveTile extends StatelessWidget {
  final Map<String, dynamic> data;
  final VoidCallback onTap;

  const _EleveTile({required this.data, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final sexe = (data['sexe'] ?? 'M').toString();
    final photo = data['photo_url'] as String?;
    final prenom = (data['prenom'] ?? '').toString();
    final nom = (data['nom'] ?? '').toString();
    final initials = '${prenom.isNotEmpty ? prenom[0] : ''}'
            '${nom.isNotEmpty ? nom[0] : ''}'
        .toUpperCase();
    final hasAllergies =
        data['allergies'] != null && data['allergies'].toString().isNotEmpty;
    final estRedoublant = data['est_redoublant'] == true;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: onTap,
        child: Container(
          padding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: AppColors.divider),
            boxShadow: AppShadows.soft,
          ),
          child: Row(
            children: [
              _Avatar(
                photo: photo,
                sexe: sexe,
                initials: initials,
                hasAllergies: hasAllergies,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$prenom $nom',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        if (data['matricule'] != null)
                          Text(
                            data['matricule'].toString(),
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.textMuted,
                            ),
                          ),
                        if (estRedoublant) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: AppColors.warningSoft,
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: const Text(
                              'REDOUBLANT',
                              style: TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w800,
                                color: AppColors.warning,
                                letterSpacing: 0.4,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color:
                      AppColors.teacherPrimary.withValues(alpha: 0.10),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.arrow_forward_rounded,
                  size: 15,
                  color: AppColors.teacherPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Avatar extends StatelessWidget {
  final String? photo;
  final String sexe;
  final String initials;
  final bool hasAllergies;

  const _Avatar({
    this.photo,
    required this.sexe,
    required this.initials,
    this.hasAllergies = false,
  });

  @override
  Widget build(BuildContext context) {
    final img = (photo != null && photo!.isNotEmpty)
        ? ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Image.network(
              photo!,
              width: 48,
              height: 48,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _fallback(),
            ),
          )
        : _fallback();

    return Stack(
      clipBehavior: Clip.none,
      children: [
        img,
        if (hasAllergies)
          Positioned(
            right: -2,
            top: -2,
            child: Container(
              width: 18,
              height: 18,
              decoration: BoxDecoration(
                color: AppColors.danger,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 1.6),
              ),
              alignment: Alignment.center,
              child: const Icon(
                Icons.priority_high_rounded,
                size: 10,
                color: Colors.white,
              ),
            ),
          ),
      ],
    );
  }

  Widget _fallback() {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        gradient: AppGradients.teacherSoftGradient,
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        initials.isEmpty ? '?' : initials,
        style: const TextStyle(
          color: AppColors.teacherPrimary,
          fontWeight: FontWeight.w800,
          fontSize: 15,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SHEET DÉTAIL ÉLÈVE — moderne, scopé à MA matière
//  ▸ Header avatar + nom + matricule
//  ▸ 3 actions principales (Absence / Noter / Convoquer)
//  ▸ Dernières notes (cette matière uniquement)
//  ▸ Coordonnées parents
//  ▸ Infos médicales
// ═══════════════════════════════════════════════════════════════════

class _StudentDetailSheet extends ConsumerWidget {
  final Map<String, dynamic> eleve;
  final String matiereClasseId;
  final String matiereLabel;
  final String classeId;

  const _StudentDetailSheet({
    required this.eleve,
    required this.matiereClasseId,
    required this.matiereLabel,
    required this.classeId,
  });

  String get _eleveId => eleve['id'] as String;
  
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dossierAsync = ref.watch(dossierEleveProvider(_eleveId));
    final notesAsync = ref.watch(notesEleveProvider((
      eleveId: _eleveId,
      periodeId: null,
      matiereClasseId: matiereClasseId,
    )));

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius:
            BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.88,
        maxChildSize: 0.96,
        minChildSize: 0.5,
        expand: false,
        builder: (_, scrollCtrl) => Column(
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
            _SheetHeader(
              eleve: eleve,
              matiereLabel: matiereLabel,
            ),
            const SizedBox(height: 14),
            const Divider(height: 1, color: AppColors.divider),
            Expanded(
              child: ListView(
                controller: scrollCtrl,
                padding: EdgeInsets.fromLTRB(
                  20,
                  20,
                  20,
                  // Seulement la safe area (encoche/gesture bar)
                  24 + MediaQuery.of(context).padding.bottom,
                ),
                children: [
                  // ─── ACTIONS ────────────────────────
                  _QuickActions(
                    eleve: eleve,
                    matiereClasseId: matiereClasseId,
                    matiereLabel: matiereLabel,
                    dossier: dossierAsync.valueOrNull,
                  ),
                  const SizedBox(height: 24),

                  // ─── NOTES (cette matière) ──────────
                  _SectionTitle(
                    icon: Icons.grade_rounded,
                    color: AppColors.teacherPrimary,
                    title: 'Notes en $matiereLabel',
                    subtitle: 'Scopées à votre matière',
                  ),
                  const SizedBox(height: 10),
                  notesAsync.when(
                    loading: () => const Padding(
                      padding: EdgeInsets.symmetric(vertical: 20),
                      child: GomorLoading(
                          color: AppColors.teacherPrimary),
                    ),
                    error: (e, __) => Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppColors.dangerSoft,
                        borderRadius:
                            BorderRadius.circular(AppRadius.lg),
                      ),
                      child: Text(
                        'Erreur : $e',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.danger,
                        ),
                      ),
                    ),
                    data: (notes) {
                      if (notes.isEmpty) {
                        return Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceAlt,
                            borderRadius:
                                BorderRadius.circular(AppRadius.lg),
                            border: Border.all(
                                color: AppColors.divider),
                          ),
                          child: const Row(
                            children: [
                              Icon(
                                Icons.inbox_rounded,
                                color: AppColors.textMuted,
                                size: 20,
                              ),
                              SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'Aucune note saisie pour cet élève dans votre matière.',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    color: AppColors.textSecondary,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      }
                      return Column(
                        children: [
                          for (int i = 0; i < notes.length; i++)
                            Padding(
                              padding: EdgeInsets.only(
                                  bottom:
                                      i < notes.length - 1 ? 8 : 0),
                              child: _NoteRow(
                                note: notes[i] as Map<String, dynamic>,
                              ),
                            ),
                        ],
                      );
                    },
                  ),

                  const SizedBox(height: 26),

                  // ─── COORDONNÉES PARENTS ────────────
                  dossierAsync.when(
                    loading: () => const SizedBox.shrink(),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (d) {
                      final parents = (d['contacts_parents'] as List?) ??
                          const [];
                      if (parents.isEmpty) return const SizedBox.shrink();
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const _SectionTitle(
                            icon: Icons.family_restroom_rounded,
                            color: AppColors.accentPurple,
                            title: 'Parents / Tuteurs',
                            subtitle: 'Contacts déclarés',
                          ),
                          const SizedBox(height: 10),
                          for (int i = 0; i < parents.length; i++)
                            Padding(
                              padding: EdgeInsets.only(
                                  bottom:
                                      i < parents.length - 1 ? 8 : 0),
                              child: _ParentCard(
                                parent: parents[i]
                                    as Map<String, dynamic>,
                              ),
                            ),
                          const SizedBox(height: 26),
                        ],
                      );
                    },
                  ),

                  // ─── INFOS MÉDICALES ────────────────
                  dossierAsync.when(
                    loading: () => const SizedBox.shrink(),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (d) {
                      final hasMedical = (d['allergies'] != null &&
                              d['allergies'].toString().isNotEmpty) ||
                          (d['groupe_sanguin'] != null &&
                              d['groupe_sanguin'].toString().isNotEmpty) ||
                          (d['besoins_particuliers'] != null &&
                              d['besoins_particuliers']
                                  .toString()
                                  .isNotEmpty);
                      if (!hasMedical) return const SizedBox.shrink();
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const _SectionTitle(
                            icon: Icons.medical_services_rounded,
                            color: AppColors.danger,
                            title: 'Informations médicales',
                            subtitle: 'À connaître en classe',
                          ),
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: AppColors.dangerSoft,
                              borderRadius:
                                  BorderRadius.circular(AppRadius.lg),
                              border: Border.all(
                                color: AppColors.danger
                                    .withValues(alpha: 0.2),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment:
                                  CrossAxisAlignment.start,
                              children: [
                                if (d['allergies'] != null &&
                                    d['allergies']
                                        .toString()
                                        .isNotEmpty)
                                  _MedRow(
                                    icon: Icons.warning_amber_rounded,
                                    label: 'Allergies',
                                    value: d['allergies'].toString(),
                                  ),
                                if (d['groupe_sanguin'] != null &&
                                    d['groupe_sanguin']
                                        .toString()
                                        .isNotEmpty)
                                  _MedRow(
                                    icon: Icons.bloodtype_rounded,
                                    label: 'Groupe sanguin',
                                    value: d['groupe_sanguin'].toString(),
                                  ),
                                if (d['besoins_particuliers'] != null &&
                                    d['besoins_particuliers']
                                        .toString()
                                        .isNotEmpty)
                                  _MedRow(
                                    icon: Icons.accessibility_new_rounded,
                                    label: 'Besoins particuliers',
                                    value: d['besoins_particuliers']
                                        .toString(),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      );
                    },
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
//  HEADER DU SHEET
// ═══════════════════════════════════════════════════════════════════

class _SheetHeader extends StatelessWidget {
  final Map<String, dynamic> eleve;
  final String matiereLabel;

  const _SheetHeader({required this.eleve, required this.matiereLabel});

  @override
  Widget build(BuildContext context) {
    final prenom = (eleve['prenom'] ?? '').toString();
    final nom = (eleve['nom'] ?? '').toString();
    final photo = eleve['photo_url'] as String?;
    final initials = '${prenom.isNotEmpty ? prenom[0] : ''}'
            '${nom.isNotEmpty ? nom[0] : ''}'
        .toUpperCase();
    final sexe = (eleve['sexe'] ?? 'M').toString();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: [
          _Avatar(
            photo: photo,
            sexe: sexe,
            initials: initials,
            hasAllergies: eleve['allergies'] != null &&
                eleve['allergies'].toString().isNotEmpty,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$prenom $nom',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: AppColors.teacherInk,
                  ),
                ),
                const SizedBox(height: 3),
                Row(
                  children: [
                    if (eleve['matricule'] != null)
                      Text(
                        eleve['matricule'].toString(),
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textMuted,
                        ),
                      ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.teacherSoft,
                        borderRadius:
                            BorderRadius.circular(AppRadius.pill),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.menu_book_rounded,
                            size: 10,
                            color: AppColors.teacherPrimary,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            matiereLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: AppColors.teacherPrimary,
                            ),
                          ),
                        ],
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

// ═══════════════════════════════════════════════════════════════════
//  ACTIONS RAPIDES — Absence / Noter / Convoquer
// ═══════════════════════════════════════════════════════════════════

class _QuickActions extends ConsumerStatefulWidget {
  final Map<String, dynamic> eleve;
  final String matiereClasseId;
  final String matiereLabel;
  final Map<String, dynamic>? dossier;

  const _QuickActions({
    required this.eleve,
    required this.matiereClasseId,
    required this.matiereLabel,
    required this.dossier,
  });

  @override
  ConsumerState<_QuickActions> createState() => _QuickActionsState();
}

class _QuickActionsState extends ConsumerState<_QuickActions> {
  bool _busy = false;

  Future<void> _notifierAbsence() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Notifier une absence ?'),
        content: Text(
          'Une notification sera envoyée aux parents de '
          '${widget.eleve['prenom']} ${widget.eleve['nom']} pour aujourd\'hui.',
          style: const TextStyle(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
                backgroundColor: AppColors.danger),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Notifier'),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    setState(() => _busy = true);
    try {
      final today = DateTime.now().toIso8601String().split('T').first;
      await ref.read(teacherRepositoryProvider).signalerAbsenceParent(
            widget.eleve['id'] as String,
            '${widget.eleve['prenom']} ${widget.eleve['nom']}'.trim(),
            today,
          );
      if (mounted) {
        showGomorSnack(
          context,
          'Absence notifiée aux parents',
          icon: Icons.check_circle_rounded,
        );
      }
    } catch (e) {
      if (mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _noter() async {
    // Charge les évaluations de MA matière
    final evalsAsync = ref.read(evaluationsProvider(widget.matiereClasseId));
    final evals = evalsAsync.valueOrNull ?? const [];

    if (evals.isEmpty) {
      final go = await showDialog<bool>(
        context: context,
        
        builder: (ctx) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.xxl),
          ),
          title: const Text('Aucune évaluation'),
          content: Text(
            'Vous n\'avez pas encore créé d\'évaluation pour '
            '${widget.matiereLabel}. Créez-en une pour pouvoir saisir des notes.',
            style: const TextStyle(fontSize: 13),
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
              child: const Text('Créer'),
            ),
          ],
        ),
      );
      if (go == true && mounted) {
        Navigator.pop(context);
        context.push(
          '/teacher/class/${widget.matiereClasseId}/evaluations',
          extra: {'matiereLabel': widget.matiereLabel},
        );
      }
      return;
    }

    // Modal de sélection d'évaluation
    final picked = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      useRootNavigator: true,
      builder: (_) => _EvalPickerSheet(
        evaluations: evals.cast<Map<String, dynamic>>(),
        matiereLabel: widget.matiereLabel,
      ),
    );
    if (picked == null || !mounted) return;

    Navigator.pop(context); // ferme le sheet élève
    context.push(
      '/teacher/evaluation/${picked['id']}/notes',
      extra: {'matiereClasseId': widget.matiereClasseId},
    );
  }

  Future<void> _convoquer() async {
    final dossier = widget.dossier;
    final parents =
        (dossier?['contacts_parents'] as List?) ?? const [];
    if (parents.isEmpty) {
      showGomorSnack(
        context,
        'Aucun parent lié à cet élève',
        error: true,
      );
      return;
    }
    // Choisit le contact principal ou le premier
    final parent = parents.firstWhere(
      (p) => (p as Map)['est_contact_principal'] == true,
      orElse: () => parents.first,
    ) as Map;

    final motifCtrl = TextEditingController();
    DateTime date = DateTime.now().add(const Duration(days: 2));
    TimeOfDay heure = const TimeOfDay(hour: 15, minute: 0);

    final ok = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      useRootNavigator: true,
      shape: const RoundedRectangleBorder(
        borderRadius:
            BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => Padding(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx).viewInsets.bottom,
            left: 20,
            right: 20,
            top: 20,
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
              const SizedBox(height: 18),
              const Text(
                'Convoquer le parent',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.3,
                  color: AppColors.teacherInk,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '${parent['prenom']} ${parent['nom']} — concernant '
                '${widget.eleve['prenom']}',
                style: const TextStyle(
                  fontSize: 12.5,
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 18),
              TextField(
                controller: motifCtrl,
                maxLines: 3,
                decoration: InputDecoration(
                  labelText: 'Motif',
                  hintText: 'Ex : Baisse des résultats en ${widget.matiereLabel}',
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: InkWell(
                      borderRadius:
                          BorderRadius.circular(AppRadius.md),
                      onTap: () async {
                        final p = await showDatePicker(
                          context: ctx,
                          initialDate: date,
                          firstDate: DateTime.now(),
                          lastDate: DateTime(2035),
                        );
                        if (p != null) setSheet(() => date = p);
                      },
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.teacherSoft,
                          borderRadius:
                              BorderRadius.circular(AppRadius.md),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.calendar_today_rounded,
                              size: 16,
                              color: AppColors.teacherPrimary,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              Formatters.date(
                                  date.toIso8601String()),
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: AppColors.teacherInk,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: InkWell(
                      borderRadius:
                          BorderRadius.circular(AppRadius.md),
                      onTap: () async {
                        final p = await showTimePicker(
                          context: ctx,
                          initialTime: heure,
                        );
                        if (p != null) setSheet(() => heure = p);
                      },
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.teacherSoft,
                          borderRadius:
                              BorderRadius.circular(AppRadius.md),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.access_time_rounded,
                              size: 16,
                              color: AppColors.teacherPrimary,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              heure.format(ctx),
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: AppColors.teacherInk,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.teacherPrimary,
                    padding:
                        const EdgeInsets.symmetric(vertical: 16),
                  ),
                  onPressed: () {
                    if (motifCtrl.text.trim().isEmpty) return;
                    Navigator.pop(ctx, true);
                  },
                  icon: const Icon(Icons.send_rounded, size: 18),
                  label: const Text('Envoyer la convocation'),
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );

    if (ok != true || !mounted) return;

    setState(() => _busy = true);
    try {
      await ref.read(teacherRepositoryProvider).creerConvocation({
        'eleve_id': widget.eleve['id'],
        'parent_id': parent['parent_id'],
        'motif': motifCtrl.text.trim(),
        'date_convocation':
            date.toIso8601String().split('T').first,
        'heure': heure.format(context),
      });
      if (mounted) {
        showGomorSnack(
          context,
          'Convocation envoyée',
          icon: Icons.check_circle_rounded,
        );
      }
    } catch (e) {
      if (mounted) {
        showGomorSnack(context, e.toString(), error: true);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionTitle(
          icon: Icons.bolt_rounded,
          color: AppColors.teacherPrimary,
          title: 'Actions rapides',
          subtitle: 'Scopées à votre matière',
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: _ActionCard(
                icon: Icons.event_busy_rounded,
                label: 'Absence',
                color: AppColors.danger,
                onTap: _busy ? null : _notifierAbsence,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _ActionCard(
                icon: Icons.grade_rounded,
                label: 'Noter',
                color: AppColors.teacherPrimary,
                onTap: _busy ? null : _noter,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _ActionCard(
                icon: Icons.event_available_rounded,
                label: 'Convoquer',
                color: AppColors.accentPurple,
                onTap: _busy ? null : _convoquer,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _ActionCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback? onTap;

  const _ActionCard({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                color.withValues(alpha: 0.14),
                color.withValues(alpha: 0.05),
              ],
            ),
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: color.withValues(alpha: 0.22)),
          ),
          child: Column(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(11),
                  boxShadow: AppShadows.soft,
                ),
                alignment: Alignment.center,
                child: Icon(icon, color: color, size: 19),
              ),
              const SizedBox(height: 8),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: color,
                  letterSpacing: -0.1,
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
//  EVAL PICKER SHEET
// ═══════════════════════════════════════════════════════════════════

class _EvalPickerSheet extends StatelessWidget {
  final List<Map<String, dynamic>> evaluations;
  final String matiereLabel;

  const _EvalPickerSheet({
    required this.evaluations,
    required this.matiereLabel,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius:
            BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.6,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => Column(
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
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                children: [
                  const Icon(
                    Icons.grade_rounded,
                    color: AppColors.teacherPrimary,
                    size: 22,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Choisir une évaluation',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                            color: AppColors.teacherInk,
                          ),
                        ),
                        Text(
                          'Matière : $matiereLabel',
                          style: const TextStyle(
                            fontSize: 11.5,
                            color: AppColors.textMuted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            const Divider(height: 1, color: AppColors.divider),
            Expanded(
              child: ListView.separated(
                controller: scrollCtrl,
                padding: const EdgeInsets.all(16),
                itemCount: evaluations.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(height: 8),
                itemBuilder: (_, i) {
                  final ev = evaluations[i];
                  final validee = ev['statut'] == 'validee';
                  final accent = validee
                      ? AppColors.success
                      : AppColors.teacherPrimary;
                  return Material(
                    color: Colors.white,
                    borderRadius:
                        BorderRadius.circular(AppRadius.lg),
                    child: InkWell(
                      borderRadius:
                          BorderRadius.circular(AppRadius.lg),
                      onTap: () => Navigator.pop(context, ev),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          borderRadius:
                              BorderRadius.circular(AppRadius.lg),
                          border:
                              Border.all(color: AppColors.divider),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 42,
                              height: 42,
                              decoration: BoxDecoration(
                                color:
                                    accent.withValues(alpha: 0.12),
                                borderRadius:
                                    BorderRadius.circular(12),
                              ),
                              alignment: Alignment.center,
                              child: Icon(
                                validee
                                    ? Icons.verified_rounded
                                    : Icons.edit_note_rounded,
                                color: accent,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment:
                                    CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    (ev['libelle'] ?? 'Évaluation')
                                        .toString(),
                                    maxLines: 1,
                                    overflow:
                                        TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: -0.2,
                                      color: AppColors.teacherInk,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    '${Formatters.date(ev['date_evaluation']?.toString())} · /${ev['note_max'] ?? 20} · Coef. ${ev['coefficient_evaluation'] ?? 1}',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Icon(
                              Icons.arrow_forward_rounded,
                              size: 16,
                              color: accent,
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  WIDGETS DE SUPPORT
// ═══════════════════════════════════════════════════════════════════

class _SectionTitle extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;

  const _SectionTitle({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 26,
          height: 26,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(8),
          ),
          alignment: Alignment.center,
          child: Icon(icon, color: color, size: 14),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                  color: AppColors.teacherInk,
                ),
              ),
              if (subtitle.isNotEmpty)
                Text(
                  subtitle,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textMuted,
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _NoteRow extends StatelessWidget {
  final Map<String, dynamic> note;

  const _NoteRow({required this.note});

  @override
  Widget build(BuildContext context) {
    final value = note['valeur_numerique'];
    final max = note['evaluation_note_max'] ?? 20;
    final absent = note['absent'] == true;
    final nonNote = note['non_note'] == true;
    final evalLib =
        (note['evaluation'] as Map?)?['libelle']?.toString() ?? '';
    final date =
        (note['evaluation'] as Map?)?['date']?.toString() ?? '';

    Color accent = AppColors.textMuted;
    if (!absent && !nonNote && value != null) {
      final v20 = (value as num) / (max as num) * 20;
      accent = v20 >= 14
          ? AppColors.success
          : v20 >= 10
              ? AppColors.accentOrange
              : AppColors.danger;
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            alignment: Alignment.center,
            child: absent
                ? const Icon(Icons.block_rounded,
                    color: AppColors.textMuted, size: 20)
                : nonNote
                    ? const Icon(
                        Icons.remove_circle_outline_rounded,
                        color: AppColors.textMuted,
                        size: 20)
                    : Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            value != null
                                ? (value as num)
                                    .toStringAsFixed(
                                        (value as num) % 1 == 0
                                            ? 0
                                            : 1)
                                : '—',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: accent,
                              letterSpacing: -0.5,
                              height: 1,
                            ),
                          ),
                          Text(
                            '/$max',
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              color:
                                  accent.withValues(alpha: 0.75),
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
                Text(
                  evalLib.isEmpty ? 'Évaluation' : evalLib,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.1,
                    color: AppColors.teacherInk,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  date.isEmpty ? '—' : Formatters.date(date),
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textMuted,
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

class _ParentCard extends StatelessWidget {
  final Map<String, dynamic> parent;

  const _ParentCard({required this.parent});

  @override
  Widget build(BuildContext context) {
    final prenom = (parent['prenom'] ?? '').toString();
    final nom = (parent['nom'] ?? '').toString();
    final tel = (parent['telephone'] ?? '').toString();
    final lien = (parent['lien'] ?? 'tuteur').toString();
    final principal = parent['est_contact_principal'] == true;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              gradient: AppGradients.purpleSoft,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: Text(
              '$prenom $nom'.trim().isEmpty
                  ? '?'
                  : '${prenom.isNotEmpty ? prenom[0] : ''}${nom.isNotEmpty ? nom[0] : ''}'
                      .toUpperCase(),
              style: const TextStyle(
                color: AppColors.accentPurple,
                fontWeight: FontWeight.w800,
                fontSize: 14,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        '$prenom $nom',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.teacherInk,
                        ),
                      ),
                    ),
                    if (principal) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.teacherPrimary
                              .withValues(alpha: 0.12),
                          borderRadius:
                              BorderRadius.circular(AppRadius.pill),
                        ),
                        child: const Text(
                          'PRINCIPAL',
                          style: TextStyle(
                            fontSize: 8,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.4,
                            color: AppColors.teacherPrimary,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  '${lien[0].toUpperCase()}${lien.substring(1)}'
                  '${tel.isNotEmpty ? ' · $tel' : ''}',
                  style: const TextStyle(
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
    );
  }
}

class _MedRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _MedRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 15, color: AppColors.danger),
          const SizedBox(width: 8),
          SizedBox(
            width: 130,
            child: Text(
              label.toUpperCase(),
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.6,
                color: AppColors.danger,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.teacherInk,
              ),
            ),
          ),
        ],
      ),
    );
  }
}