// lib/features/parent/presentation/screens/notes_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN — Notes historisées + réactions parentales
// ═══════════════════════════════════════════════════════════════════

class NotesScreen extends ConsumerStatefulWidget {
  final String eleveId;
  const NotesScreen({super.key, required this.eleveId});

  @override
  ConsumerState<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends ConsumerState<NotesScreen> {
  NoteFilter _filter = const NoteFilter();

  // ── Helpers statut ─────────────────────────────────────
  static Color reactionColor(String? s) {
    switch (s) {
      case 'acceptee':
        return AppColors.success;
      case 'contestee':
        return AppColors.danger;
      case 'vue':
        return AppColors.info;
      case 'ignoree':
        return AppColors.textMuted;
      default:
        return AppColors.warning;
    }
  }

  static IconData reactionIcon(String? s) {
    switch (s) {
      case 'acceptee':
        return Icons.check_circle_rounded;
      case 'contestee':
        return Icons.report_problem_rounded;
      case 'vue':
        return Icons.visibility_rounded;
      case 'ignoree':
        return Icons.do_not_disturb_on_outlined;
      default:
        return Icons.mark_email_unread_rounded;
    }
  }

  static String reactionLabel(String? s) {
    switch (s) {
      case 'acceptee':
        return 'Acceptée';
      case 'contestee':
        return 'Contestée';
      case 'vue':
        return 'Vue';
      case 'ignoree':
        return 'Ignorée';
      default:
        return 'À voir';
    }
  }

  // ── Setters filtres ────────────────────────────────────
  void _setAnnee(String? id) => setState(() {
        _filter = _filter.copyWith(
          anneeScolaireId: id,
          clearAnnee: id == null,
          clearPeriode: true,
        );
      });

  void _setPeriode(String? id) => setState(() =>
      _filter = _filter.copyWith(periodeId: id, clearPeriode: id == null));

  void _setMatiere(String? id) => setState(() =>
      _filter = _filter.copyWith(matiereId: id, clearMatiere: id == null));

  void _setEnseignant(String? id) => setState(() => _filter = _filter.copyWith(
      enseignantId: id, clearEnseignant: id == null));

  void _setStatut(String? s) => setState(() =>
      _filter = _filter.copyWith(statutReaction: s, clearStatut: s == null));

  void _reset() => setState(() => _filter = const NoteFilter());

  @override
  Widget build(BuildContext context) {
    final filtresAsync = ref.watch(notesFiltresProvider(widget.eleveId));
    final archivesAsync = ref.watch(
      notesArchivesProvider((
        eleveId: widget.eleveId,
        filter: _filter,
      )),
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(notesFiltresProvider(widget.eleveId));
          ref.invalidate(notesArchivesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── HEADER ────────────────────────────────────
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
                      'Notes',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    archivesAsync.maybeWhen(
                      data: (list) => Text(
                        '${list.length} note${list.length > 1 ? 's' : ''}'
                        '${_filter.isEmpty ? ' au total' : ''}',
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

            // ── FILTRES ───────────────────────────────────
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
                  onEnseignant: _setEnseignant,
                  onStatut: _setStatut,
                  onReset: _reset,
                  reactionColor: reactionColor,
                  reactionLabel: reactionLabel,
                ),
              ),
            ),

            // ── CONTENU ───────────────────────────────────
            archivesAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 100),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(notesArchivesProvider),
                ),
              ),
              data: (notes) {
                if (notes.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyNotesState(
                      hasFilters: !_filter.isEmpty,
                      onReset: _reset,
                    ),
                  );
                }

                final grouped = _groupByAnneeThenPeriode(notes);
                final filtres = filtresAsync.maybeWhen(
                  data: (f) => f,
                  orElse: () => <String, dynamic>{},
                );

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      _NotesHero(
                        notes: notes,
                        filter: _filter,
                        compteurs:
                            (filtres['compteurs'] as Map?)?.cast<String, dynamic>() ??
                                const {},
                        moyenne:
                            (filtres['moyenne_generale'] as num?)?.toDouble(),
                      ),
                      for (final anneeEntry in grouped.entries) ...[
                        _YearSeparator(
                          label: anneeEntry.key ?? 'Année inconnue',
                          count: anneeEntry.value.values.fold(0, (s, p) => s + p.length),
                        ),
                        for (final periodeEntry in anneeEntry.value.entries) ...[
                          _PeriodeSeparator(
                            label: periodeEntry.key,
                            count: periodeEntry.value.length,
                          ),
                          for (int i = 0;
                              i < periodeEntry.value.length;
                              i++)
                            Padding(
                              padding: EdgeInsets.only(
                                bottom:
                                    i < periodeEntry.value.length - 1 ? 10 : 4,
                              ),
                              child: _NoteCard(
                                note: periodeEntry.value[i],
                                index: i,
                                reactionColor: reactionColor,
                                reactionIcon: reactionIcon,
                                reactionLabel: reactionLabel,
                                onTap: () => _openNoteDetail(
                                    context, periodeEntry.value[i]),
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

  // ── Groupement : Année → Période ────────────────────────
  Map<String?, Map<String, List<dynamic>>> _groupByAnneeThenPeriode(
      List<dynamic> list) {
    final map = <String?, Map<String, List<dynamic>>>{};
    for (final n in list) {
      final annee = n['annee_scolaire_libelle'] as String?;
      final periode = (n['periode_libelle'] ?? 'Hors période').toString();
      map.putIfAbsent(annee, () => {});
      map[annee]!.putIfAbsent(periode, () => []);
      map[annee]![periode]!.add(n);
    }
    return map;
  }

  // ── Bottom sheet détail + actions ──────────────────────
  void _openNoteDetail(BuildContext context, Map<String, dynamic> n) {
    // Marque automatiquement comme "vue" à l'ouverture
    if (n['reaction_statut'] == null) {
      ref.read(parentRepositoryProvider).reagirNote(
            n['id'],
            statut: 'vue',
          ).then((_) {
        ref.invalidate(notesArchivesProvider);
        ref.invalidate(notesFiltresProvider(widget.eleveId));
      }).catchError((_) {});
    }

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
        builder: (_, scrollCtrl) => _NoteDetailSheet(
          note: n,
          controller: scrollCtrl,
          reactionColor: reactionColor,
          reactionIcon: reactionIcon,
          reactionLabel: reactionLabel,
          onReact: (statut, motif) =>
              _react(n['id'], statut, motif),
        ),
      ),
    );
  }

  Future<void> _react(String noteId, String statut, String? motif) async {
    try {
      await ref.read(parentRepositoryProvider).reagirNote(
            noteId,
            statut: statut,
            motifContestation: motif,
          );
      ref.invalidate(notesArchivesProvider);
      ref.invalidate(notesFiltresProvider(widget.eleveId));
      if (mounted) {
        showGomorSnack(
          context,
          statut == 'acceptee'
              ? 'Note acceptée'
              : statut == 'contestee'
                  ? 'Contestation envoyée'
                  : statut == 'ignoree'
                      ? 'Note classée sans suite'
                      : 'Note marquée vue',
        );
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FILTER BAR — chips horizontaux
// ═══════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final Map<String, dynamic> filtres;
  final NoteFilter filter;
  final ValueChanged<String?> onAnnee;
  final ValueChanged<String?> onPeriode;
  final ValueChanged<String?> onMatiere;
  final ValueChanged<String?> onEnseignant;
  final ValueChanged<String?> onStatut;
  final VoidCallback onReset;
  final Color Function(String?) reactionColor;
  final String Function(String?) reactionLabel;

  const _FilterBar({
    required this.filtres,
    required this.filter,
    required this.onAnnee,
    required this.onPeriode,
    required this.onMatiere,
    required this.onEnseignant,
    required this.onStatut,
    required this.onReset,
    required this.reactionColor,
    required this.reactionLabel,
  });

  @override
  Widget build(BuildContext context) {
    final annees = (filtres['annees'] as List?) ?? [];
    final periodes = (filtres['periodes'] as List?) ?? [];
    final matieres = (filtres['matieres'] as List?) ?? [];
    final enseignants = (filtres['enseignants'] as List?) ?? [];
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
          // ── Statut de réaction (le plus utile) ────────
          if (statuts.length > 1)
            _FilterRow(
              label: 'Ma réaction',
              icon: Icons.assignment_turned_in_rounded,
              chips: [
                _ChipData(
                  label: 'Toutes',
                  active: filter.statutReaction == null,
                  onTap: () => onStatut(null),
                ),
                for (final s in statuts)
                  _ChipData(
                    label: reactionLabel(s as String),
                    active: filter.statutReaction == s,
                    onTap: () => onStatut(s),
                    accent: reactionColor(s),
                  ),
              ],
            ),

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

          if (enseignants.length > 1)
            _FilterRow(
              label: 'Professeur',
              icon: Icons.person_rounded,
              chips: [
                _ChipData(
                  label: 'Tous',
                  active: filter.enseignantId == null,
                  onTap: () => onEnseignant(null),
                ),
                for (final e in enseignants)
                  _ChipData(
                    label: (e as Map)['nom']?.toString() ?? '—',
                    active: filter.enseignantId == e['id'],
                    onTap: () => onEnseignant(e['id']),
                    accent: AppColors.teacherPrimary,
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
//  HERO — Moyenne pondérée + compteurs réactions
// ═══════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
//  HERO NOTES — pattern adaptatif combinant moyenne + réactions
// ═══════════════════════════════════════════════════════════════════

class _NotesHero extends StatelessWidget {
  final List<dynamic> notes;
  final NoteFilter filter;
  final Map<String, dynamic> compteurs;
  final double? moyenne;

  const _NotesHero({
    required this.notes,
    required this.filter,
    required this.compteurs,
    required this.moyenne,
  });

  @override
  Widget build(BuildContext context) {
    // ── 1. Compteurs de réactions ─────────────────────────
    final aVoir = (compteurs['sans_reaction'] as int?) ?? 0;
    final acceptees = (compteurs['acceptees'] as int?) ?? 0;
    final contestees = (compteurs['contestees'] as int?) ?? 0;
    final vues = (compteurs['vues'] as int?) ?? 0;
    final ignorees = (compteurs['ignorees'] as int?) ?? 0;

    final total = notes.length;
    final m = moyenne;

    // ── 2. Compteurs notes valides vs absences ────────────
    int notesValides = 0;
    int absents = 0;
    int nonNotes = 0;
    for (final n in notes) {
      if (n['absent'] == true) {
        absents++;
      } else if (n['non_note'] == true) {
        nonNotes++;
      } else if (n['valeur_numerique'] != null) {
        notesValides++;
      }
    }

    // ── 3. Réactions traitées (acceptées + contestées + ignorées) ──
    final traitees = acceptees + contestees + ignorees;
    final progress = total == 0 ? 0.0 : traitees / total;

    // ── 4. Choix du gradient selon le PIRE cas ────────────
    // Priorité : contestation > note faible > à voir > tout OK
    //
    // Rose   : contestations en cours OU moyenne < 10
    // Orange : notes à voir OU moyenne 10-14
    // Vert   : tout réglé ET moyenne >= 14
    // Violet : aucune donnée
    final Gradient gradient;
    if (total == 0) {
      gradient = AppGradients.parentHero;
    } else if (contestees > 0 || (m != null && m < 10)) {
      gradient = AppGradients.pink;
    } else if (aVoir > 0 || (m != null && m < 14)) {
      gradient = AppGradients.orange;
    } else if (m != null && m >= 14) {
      gradient = AppGradients.green;
    } else {
      // Notes présentes mais aucune valeur numérique (que des absents)
      gradient = AppGradients.parentHero;
    }

    // ── 5. Label + icône selon le contexte ─────────────────
    final String statutLabel;
    final IconData statutIcon;

    if (total == 0) {
      statutLabel = 'AUCUNE NOTE';
      statutIcon = Icons.grade_outlined;
    } else if (contestees > 0) {
      statutLabel = 'CONTESTATION EN COURS';
      statutIcon = Icons.report_problem_rounded;
    } else if (aVoir > 0) {
      statutLabel = 'NOTES À CONSULTER';
      statutIcon = Icons.mark_email_unread_rounded;
    } else if (m != null && m >= 16) {
      statutLabel = 'EXCELLENT';
      statutIcon = Icons.workspace_premium_rounded;
    } else if (m != null && m >= 14) {
      statutLabel = 'TRÈS BIEN';
      statutIcon = Icons.emoji_events_rounded;
    } else if (m != null && m >= 12) {
      statutLabel = 'BIEN';
      statutIcon = Icons.trending_up_rounded;
    } else if (m != null && m >= 10) {
      statutLabel = 'PASSABLE';
      statutIcon = Icons.check_circle_rounded;
    } else {
      statutLabel = 'ATTENTION';
      statutIcon = Icons.warning_amber_rounded;
    }

    // ── 6. KPI central ─────────────────────────────────────
    // Si moyenne disponible → affiche la moyenne /20
    // Sinon → affiche nb notes valides
    final bool hasMoyenne = m != null;
    final String kpiLabel = hasMoyenne
        ? 'MOYENNE PONDÉRÉE'
        : 'NOTES ÉVALUÉES';
    final double kpiValue = hasMoyenne ? m : notesValides.toDouble();
    final String kpiSuffix = hasMoyenne
        ? '/20'
        : (notesValides > 1 ? ' notes' : ' note');

    // ── 7. Sous-titre contextuel ───────────────────────────
    final String subTitle;
    final IconData subIcon;
    if (contestees > 0) {
      subTitle =
          '$contestees note${contestees > 1 ? 's' : ''} en attente de réponse';
      subIcon = Icons.hourglass_top_rounded;
    } else if (aVoir > 0) {
      subTitle =
          '$aVoir note${aVoir > 1 ? 's' : ''} à consulter';
      subIcon = Icons.visibility_outlined;
    } else if (total > 0) {
      subTitle =
          '$acceptees acceptée${acceptees > 1 ? 's' : ''} · tout est à jour';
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
                                  ? 'Suivi des notes'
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
                            if (total > 0 && subTitle.isNotEmpty) ...[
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
                      const SizedBox(
                        width: 72,
                        height: 72,
                        child: FittedBox(
                          child: BulletinNotesIllustration(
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
                                          decimals: hasMoyenne ? 2 : 0,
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
                                  Icon(
                                    aVoir > 0
                                        ? Icons.pending_actions_rounded
                                        : Icons.check_circle_outline_rounded,
                                    size: 12,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    aVoir > 0
                                        ? '$aVoir à voir'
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
                        // Barre de progression (réactions traitées)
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
                      if (aVoir > 0)
                        _HeroPill(
                          icon: Icons.mark_email_unread_rounded,
                          label: 'À voir',
                          value: '$aVoir',
                        ),
                      if (acceptees > 0)
                        _HeroPill(
                          icon: Icons.check_circle_rounded,
                          label: 'Accept.',
                          value: '$acceptees',
                        ),
                      if (contestees > 0)
                        _HeroPill(
                          icon: Icons.report_problem_rounded,
                          label: 'Contest.',
                          value: '$contestees',
                        ),
                      if (vues > 0 && vues != acceptees)
                        _HeroPill(
                          icon: Icons.visibility_rounded,
                          label: 'Vues',
                          value: '$vues',
                        ),
                      if (absents > 0)
                        _HeroPill(
                          icon: Icons.block_rounded,
                          label: 'Absences',
                          value: '$absents',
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
//  SÉPARATEURS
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
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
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

class _PeriodeSeparator extends StatelessWidget {
  final String label;
  final int count;
  const _PeriodeSeparator({required this.label, required this.count});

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
              Icons.schedule_rounded,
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
            '$count note${count > 1 ? 's' : ''}',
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
//  CARTE NOTE
// ═══════════════════════════════════════════════════════════════════

class _NoteCard extends StatefulWidget {
  final Map<String, dynamic> note;
  final int index;
  final Color Function(String?) reactionColor;
  final IconData Function(String?) reactionIcon;
  final String Function(String?) reactionLabel;
  final VoidCallback onTap;

  const _NoteCard({
    required this.note,
    required this.index,
    required this.reactionColor,
    required this.reactionIcon,
    required this.reactionLabel,
    required this.onTap,
  });

  @override
  State<_NoteCard> createState() => _NoteCardState();
}

class _NoteCardState extends State<_NoteCard>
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
    final n = widget.note;
    final statut = n['reaction_statut'] as String?;
    final accent = widget.reactionColor(statut);
    final icon = widget.reactionIcon(statut);
    final valeur = n['valeur_numerique'];
    final noteMax = n['evaluation_note_max'] ?? 20;
    final absent = n['absent'] == true;
    final nonNote = n['non_note'] == true;
    final enseignant = n['enseignant_nom'] as String?;
    final matiere = n['matiere'] as String? ?? '—';
    final evalLibelle = n['evaluation_libelle'] as String? ?? '—';
    final date = n['evaluation_date'] as String?;

    // Couleur de la note (indépendante de la réaction)
    Color noteColor = AppColors.textMuted;
    if (!absent && !nonNote && valeur != null) {
      final v20 = valeur.toDouble() / noteMax.toDouble() * 20;
      noteColor = v20 >= 14
          ? AppColors.success
          : v20 >= 10
              ? AppColors.accentOrange
              : AppColors.danger;
    }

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
                  // Pastille de note (visuelle, colorée selon la note)
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: noteColor.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: noteColor.withValues(alpha: 0.25),
                      ),
                    ),
                    alignment: Alignment.center,
                    child: absent
                        ? const Icon(Icons.block_rounded,
                            size: 20, color: AppColors.textMuted)
                        : nonNote
                            ? const Icon(Icons.remove_circle_outline_rounded,
                                size: 20, color: AppColors.textMuted)
                            : Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    valeur != null
                                        ? (valeur as num)
                                            .toStringAsFixed(
                                                (valeur as num) % 1 == 0
                                                    ? 0
                                                    : 1)
                                        : '—',
                                    style: TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                      color: noteColor,
                                      letterSpacing: -0.5,
                                      height: 1,
                                    ),
                                  ),
                                  Text(
                                    '/$noteMax',
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                      color: noteColor
                                          .withValues(alpha: 0.75),
                                    ),
                                  ),
                                ],
                              ),
                  ),
                  const SizedBox(width: 12),

                  // Contenu
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                matiere,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: accent.withValues(alpha: 0.14),
                                borderRadius:
                                    BorderRadius.circular(AppRadius.pill),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(icon, size: 10, color: accent),
                                  const SizedBox(width: 4),
                                  Text(
                                    widget.reactionLabel(statut),
                                    style: TextStyle(
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.2,
                                      color: accent,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          evalLibelle,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textSecondary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 10,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            if (enseignant != null)
                              _MiniMeta(
                                icon: Icons.person_rounded,
                                label: enseignant,
                              ),
                            if (date != null)
                              _MiniMeta(
                                icon: Icons.event_rounded,
                                label: Formatters.date(date),
                              ),
                          ],
                        ),
                      ],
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
        Text(label, style: const TextStyle(
          fontSize: 11, fontWeight: FontWeight.w700,
          color: AppColors.textMuted,
        )),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  DÉTAIL BOTTOM SHEET + ACTIONS DE RÉACTION
// ═══════════════════════════════════════════════════════════════════

class _NoteDetailSheet extends StatefulWidget {
  final Map<String, dynamic> note;
  final ScrollController controller;
  final Color Function(String?) reactionColor;
  final IconData Function(String?) reactionIcon;
  final String Function(String?) reactionLabel;
  final Future<void> Function(String statut, String? motif) onReact;

  const _NoteDetailSheet({
    required this.note,
    required this.controller,
    required this.reactionColor,
    required this.reactionIcon,
    required this.reactionLabel,
    required this.onReact,
  });

  @override
  State<_NoteDetailSheet> createState() => _NoteDetailSheetState();
}

class _NoteDetailSheetState extends State<_NoteDetailSheet> {
  bool _loading = false;
  String? _statutLocal;

  @override
  void initState() {
    super.initState();
    _statutLocal = widget.note['reaction_statut'] as String?;
  }

  Future<void> _doReact(String statut, {String? motif}) async {
    setState(() => _loading = true);
    await widget.onReact(statut, motif);
    if (mounted) {
      setState(() {
        _statutLocal = statut;
        _loading = false;
      });
    }
  }

  Future<void> _openContestationDialog() async {
    final ctrl = TextEditingController();
    final motif = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Contester cette note'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Expliquez brièvement le motif de votre contestation. '
              'L\'enseignant recevra votre message.',
              style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              maxLines: 4,
              autofocus: true,
              decoration: const InputDecoration(
                hintText: 'Ex: La note ne correspond pas au barème annoncé…',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () {
              final t = ctrl.text.trim();
              if (t.isEmpty) return;
              Navigator.pop(ctx, t);
            },
            child: const Text('Envoyer'),
          ),
        ],
      ),
    );
    if (motif != null && motif.isNotEmpty) {
      await _doReact('contestee', motif: motif);
    }
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.note;
    final statut = _statutLocal;
    final accent = widget.reactionColor(statut);
    final icon = widget.reactionIcon(statut);
    final matiere = n['matiere'] as String? ?? '—';
    final evalLibelle = n['evaluation_libelle'] as String? ?? '—';
    final enseignant = n['enseignant_nom'] as String?;
    final periode = n['periode_libelle'] as String?;
    final annee = n['annee_scolaire_libelle'] as String?;
    final valeur = n['valeur_numerique'];
    final noteMax = n['evaluation_note_max'] ?? 20;
    final commentaire = n['commentaire'] as String?;
    final motifContest = n['reaction_motif'] as String?;
    final reponseEnseignant = n['reaction_reponse_enseignant'] as String?;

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
                      matiere,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    Text(
                      [
                        evalLibelle,
                        if (annee != null) annee,
                        if (periode != null) periode,
                      ].join(' · '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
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

        Expanded(
          child: ListView(
            controller: widget.controller,
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
            children: [
              // Bloc note principale
              Row(
                children: [
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.grade_rounded,
                      label: 'Note obtenue',
                      value: valeur != null
                          ? '${valeur.toStringAsFixed((valeur as num) % 1 == 0 ? 0 : 2)}/$noteMax'
                          : '—',
                      color: accent,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.balance_rounded,
                      label: 'Coefficient',
                      value: '${n['matiere_coefficient'] ?? 1}',
                      color: AppColors.parentPrimary,
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // Infos context
              Row(
                children: [
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.person_rounded,
                      label: 'Professeur',
                      value: enseignant ?? '—',
                      color: AppColors.teacherPrimary,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _InfoBlock(
                      icon: Icons.event_rounded,
                      label: 'Date',
                      value: Formatters.date(
                          n['evaluation_date'] as String? ?? ''),
                      color: AppColors.accentOrange,
                    ),
                  ),
                ],
              ),

              // Commentaire enseignant
              if (commentaire != null && commentaire.trim().isNotEmpty) ...[
                const SizedBox(height: 20),
                const _SectionLabel(label: 'Commentaire de l\'enseignant'),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.purpleSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.format_quote_rounded,
                          color: AppColors.parentPrimary, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          commentaire,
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

              // Motif de contestation (si contestée)
              if (statut == 'contestee' &&
                  motifContest != null &&
                  motifContest.isNotEmpty) ...[
                const SizedBox(height: 20),
                const _SectionLabel(label: 'Votre contestation'),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.dangerSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Text(
                    motifContest,
                    style: const TextStyle(
                      fontSize: 13,
                      height: 1.45,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
              ],

              // Réponse enseignant
              if (reponseEnseignant != null &&
                  reponseEnseignant.isNotEmpty) ...[
                const SizedBox(height: 20),
                const _SectionLabel(label: 'Réponse de l\'enseignant'),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: AppGradients.tealSoft,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                  ),
                  child: Text(
                    reponseEnseignant,
                    style: const TextStyle(
                      fontSize: 13,
                      height: 1.45,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
              ],

              // Actions de réaction
              const SizedBox(height: 24),
              const _SectionLabel(label: 'Ma réaction'),
              const SizedBox(height: 12),
              if (statut == 'acceptee')
                _ReactionBanner(
                  icon: Icons.check_circle_rounded,
                  color: AppColors.success,
                  message: 'Vous avez accepté cette note.',
                )
              else if (statut == 'contestee')
                _ReactionBanner(
                  icon: Icons.report_problem_rounded,
                  color: AppColors.danger,
                  message: 'Contestation envoyée — en attente de la réponse.',
                )
              else if (statut == 'ignoree')
                _ReactionBanner(
                  icon: Icons.do_not_disturb_on_outlined,
                  color: AppColors.textMuted,
                  message: 'Classée sans suite.',
                  action: TextButton(
                    onPressed: _loading
                        ? null
                        : () => _doReact('acceptee'),
                    child: const Text('Revenir dessus'),
                  ),
                )
              else
                Row(
                  children: [
                    Expanded(
                      child: _ReactionButton(
                        icon: Icons.check_rounded,
                        label: 'Accepter',
                        color: AppColors.success,
                        loading: _loading,
                        onTap: () => _doReact('acceptee'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _ReactionButton(
                        icon: Icons.report_problem_rounded,
                        label: 'Contester',
                        color: AppColors.danger,
                        loading: _loading,
                        onTap: _openContestationDialog,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _ReactionButton(
                        icon: Icons.do_not_disturb_on_outlined,
                        label: 'Passer',
                        color: AppColors.textMuted,
                        loading: _loading,
                        onTap: () => _doReact('ignoree'),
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

class _ReactionBanner extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String message;
  final Widget? action;
  const _ReactionBanner({
    required this.icon,
    required this.color,
    required this.message,
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: color.withValues(alpha: 0.2)),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: color,
              ),
            ),
          ),
          if (action != null) action!,
        ],
      ),
    );
  }
}

class _ReactionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final bool loading;
  final VoidCallback onTap;
  const _ReactionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.loading,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: loading ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 20, color: color),
              const SizedBox(height: 4),
              Text(
                label,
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
              fontSize: 13,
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

class _EmptyNotesState extends StatelessWidget {
  final bool hasFilters;
  final VoidCallback onReset;
  const _EmptyNotesState({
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
                ? 'Aucune note pour ces filtres'
                : 'Aucune note disponible',
            style: Theme.of(context).textTheme.headlineSmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              hasFilters
                  ? 'Essayez de modifier ou de réinitialiser les filtres.'
                  : 'Les notes apparaîtront dès que les enseignants les auront saisies.',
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