// lib/features/teacher/presentation/screens/grade_entry_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

class GradeEntryScreen extends ConsumerStatefulWidget {
  final String evaluationId;
  final String matiereClasseId;
  const GradeEntryScreen({
    super.key,
    required this.evaluationId,
    required this.matiereClasseId,
  });

  @override
  ConsumerState<GradeEntryScreen> createState() => _GradeEntryScreenState();
}

class _GradeEntryScreenState extends ConsumerState<GradeEntryScreen> {
  final Map<String, TextEditingController> _ctrl = {};
  final Map<String, bool> _absent = {};
  bool _saving = false;
  bool _validating = false;
  bool _hydrated = false;

  @override
  void dispose() {
    for (final c in _ctrl.values) {
      c.dispose();
    }
    super.dispose();
  }

  String _fmtNote(dynamic v) {
    if (v == null) return '';
    final d = (v as num).toDouble();
    return d % 1 == 0 ? d.toStringAsFixed(0) : d.toString();
  }

  void _hydrate(
    List<Map<String, dynamic>> eleves,
    List<Map<String, dynamic>> notes,
  ) {
    if (_hydrated) return;
    _hydrated = true;

    final byEleve = <String, Map<String, dynamic>>{};
    for (final n in notes) {
      final id = n['eleve_id'] as String?;
      if (id != null) byEleve[id] = n;
    }

    for (final e in eleves) {
      final id = e['id'] as String;
      final n = byEleve[id];
      _ctrl[id] = TextEditingController(text: _fmtNote(n?['valeur_numerique']));
      _absent[id] = n?['absent'] == true;
    }
  }

  // ─────────────────────────────────────────────────────────────
  //  ENREGISTRER — persiste les notes sans quitter l'écran.
  // ─────────────────────────────────────────────────────────────
  Future<bool> _save(
    List<Map<String, dynamic>> eleves,
    double noteMax, {
    bool silent = false,
    bool popAfter = false,
  }) async {
    setState(() => _saving = true);
    final notes = <Map<String, dynamic>>[];
    for (final e in eleves) {
      final id = e['id'] as String;
      final raw = _ctrl[id]?.text.trim() ?? '';
      final absent = _absent[id] ?? false;
      final v = double.tryParse(raw.replaceAll(',', '.'));
      if (v != null && v > noteMax) {
        if (mounted) {
          showGomorSnack(
            context,
            'Note > $noteMax pour ${e['prenom']}',
            error: true,
          );
        }
        setState(() => _saving = false);
        return false;
      }
      notes.add({
        'eleve_id': id,
        'valeur_numerique': absent ? null : v,
        'absent': absent,
        'non_note': false,
        'commentaire': null,
      });
    }
    try {
      final resp = await ref
          .read(teacherRepositoryProvider)
          .saisirNotesLot(widget.evaluationId, notes);
      ref.invalidate(notesEvaluationProvider(widget.evaluationId));
      ref.invalidate(evaluationDetailProvider(widget.evaluationId));
      ref.invalidate(evaluationsProvider(widget.matiereClasseId));
      if (!silent && mounted) {
        final nb = resp['notes_enregistrees'] ?? notes.length;
        showGomorSnack(
          context,
          '$nb note(s) enregistrée(s)',
          icon: Icons.save_rounded,
        );
      }
      if (popAfter && mounted) context.pop();
      return true;
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
      return false;
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  // ─────────────────────────────────────────────────────────────
  //  VALIDER — enregistre d'abord, puis valide, puis ferme.
  // ─────────────────────────────────────────────────────────────
  Future<void> _saveAndValidate(
    List<Map<String, dynamic>> eleves,
    double noteMax,
  ) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Valider cette évaluation ?'),
        content: const Text(
          'Les notes seront enregistrées, verrouillées et intégrées au bulletin. '
          'Pour les modifier ensuite, il faudra explicitement dévalider.',
          style: TextStyle(fontSize: 13.5, height: 1.4),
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
    if (confirm != true) return;

    setState(() => _validating = true);

    final ok = await _save(eleves, noteMax, silent: true, popAfter: false);
    if (!ok) {
      if (mounted) setState(() => _validating = false);
      return;
    }

    try {
      await ref
          .read(teacherRepositoryProvider)
          .validerEvaluation(widget.evaluationId);
      ref.invalidate(evaluationDetailProvider(widget.evaluationId));
      ref.invalidate(evaluationsProvider(widget.matiereClasseId));
      if (!mounted) return;
      showGomorSnack(
        context,
        'Évaluation validée',
        icon: Icons.verified_rounded,
      );
      context.pop();
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _validating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final evalAsync = ref.watch(evaluationDetailProvider(widget.evaluationId));
    final elevesAsync = ref.watch(elevesClasseProvider(widget.matiereClasseId));
    final notesAsync = ref.watch(notesEvaluationProvider(widget.evaluationId));

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      appBar: AppBar(
        backgroundColor: AppColors.teacherBg,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'Saisie des notes',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.3,
            color: AppColors.teacherInk,
          ),
        ),
        leading: IconButton(
          icon: const Icon(Icons.close_rounded),
          onPressed: () => context.pop(),
        ),
        actions: [
          evalAsync.maybeWhen(
            data: (ev) {
              final isValidee = (ev['statut'] as String?) == 'validee';
              if (isValidee) {
                return const Padding(
                  padding: EdgeInsets.only(right: 12),
                  child: Center(
                    child: Icon(Icons.verified_rounded,
                        color: AppColors.success, size: 22),
                  ),
                );
              }
              return PopupMenuButton<String>(
                icon: const Icon(Icons.more_vert_rounded,
                    color: AppColors.teacherInk),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                ),
                onSelected: (v) {
                  final data = elevesAsync.valueOrNull;
                  if (data == null) return;
                  final eleves = data.cast<Map<String, dynamic>>();
                  final noteMax =
                      (ev['note_max'] as num?)?.toDouble() ?? 20.0;
                  if (v == 'save') {
                    _save(eleves, noteMax);
                  } else if (v == 'validate') {
                    _saveAndValidate(eleves, noteMax);
                  }
                },
                itemBuilder: (_) => [
                  const PopupMenuItem<String>(
                    value: 'save',
                    child: Row(
                      children: [
                        Icon(Icons.save_rounded,
                            size: 18, color: AppColors.teacherPrimary),
                        SizedBox(width: 10),
                        Text(
                          'Enregistrer',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const PopupMenuItem<String>(
                    value: 'validate',
                    child: Row(
                      children: [
                        Icon(Icons.verified_rounded,
                            size: 18, color: AppColors.success),
                        SizedBox(width: 10),
                        Text(
                          'Valider',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            },
            orElse: () => const SizedBox.shrink(),
          ),
        ],
      ),
      body: evalAsync.when(
        loading: () => const GomorLoading(color: AppColors.teacherPrimary),
        error: (e, _) => GomorErrorView(message: e.toString()),
        data: (ev) {
          final noteMax = (ev['note_max'] as num?)?.toDouble() ?? 20.0;
          final isValidee = (ev['statut'] as String?) == 'validee';

          return elevesAsync.when(
            loading: () => const GomorLoading(color: AppColors.teacherPrimary),
            error: (e, _) => GomorErrorView(message: e.toString()),
            data: (elevesRaw) {
              final eleves = elevesRaw.cast<Map<String, dynamic>>();

              final notes = notesAsync.valueOrNull;
              if (notes == null) {
                return const GomorLoading(color: AppColors.teacherPrimary);
              }
              _hydrate(eleves, notes.cast<Map<String, dynamic>>());

              final busy = _saving || _validating;

              return Column(
                children: [
                  _EvalHeader(evaluation: ev),

                  if (isValidee)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.success.withValues(alpha: 0.10),
                          borderRadius: BorderRadius.circular(AppRadius.lg),
                          border: Border.all(
                            color: AppColors.success.withValues(alpha: 0.3),
                          ),
                        ),
                        child: const Row(
                          children: [
                            Icon(Icons.verified_rounded,
                                color: AppColors.success, size: 20),
                            SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Évaluation validée et verrouillée. '
                                'Dévalidez-la depuis la liste pour la modifier.',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.teacherInk,
                                  height: 1.4,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  Expanded(
                    child: ListView.separated(
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                      itemCount: eleves.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 8),
                      itemBuilder: (_, i) {
                        final e = eleves[i];
                        final id = e['id'] as String;
                        final absent = _absent[id] ?? false;
                        return _GradeRow(
                          eleve: e,
                          controller: _ctrl[id]!,
                          noteMax: noteMax,
                          absent: absent,
                          locked: isValidee,
                          onToggleAbsent: isValidee
                              ? null
                              : () => setState(() => _absent[id] = !absent),
                        );
                      },
                    ),
                  ),

                  // Gros bouton en bas = action primaire (Enregistrer)
                  if (!isValidee)
                    SafeArea(
                      top: false,
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.teacherPrimary,
                              padding:
                                  const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius:
                                    BorderRadius.circular(AppRadius.pill),
                              ),
                            ),
                            onPressed:
                                busy ? null : () => _save(eleves, noteMax),
                            icon: _saving
                                ? const SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 2,
                                    ),
                                  )
                                : const Icon(Icons.save_rounded, size: 18),
                            label: Text(
                              _saving ? 'Enregistrement…' : 'Enregistrer les not',
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              );
            },
          );
        },
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HEADER ÉVALUATION
// ═══════════════════════════════════════════════════════════════════
class _EvalHeader extends StatelessWidget {
  final Map<String, dynamic> evaluation;
  const _EvalHeader({required this.evaluation});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherSoftGradient,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: AppColors.teacherPrimary.withValues(alpha: 0.15),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              gradient: AppGradients.teacherAccent,
              borderRadius: BorderRadius.circular(12),
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.grade_rounded,
              color: Colors.white,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  evaluation['libelle'] ?? 'Évaluation',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: AppColors.teacherInk,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Barème /${evaluation['note_max']} · Coef. ${evaluation['coefficient_evaluation']}',
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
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
//  LIGNE ÉLÈVE
// ═══════════════════════════════════════════════════════════════════
class _GradeRow extends StatelessWidget {
  final Map<String, dynamic> eleve;
  final TextEditingController controller;
  final double noteMax;
  final bool absent;
  final bool locked;
  final VoidCallback? onToggleAbsent;

  const _GradeRow({
    required this.eleve,
    required this.controller,
    required this.noteMax,
    required this.absent,
    this.locked = false,
    required this.onToggleAbsent,
  });

  @override
  Widget build(BuildContext context) {
    final prenom = (eleve['prenom'] ?? '').toString();
    final nom = (eleve['nom'] ?? '').toString();
    final initials = '${prenom.isNotEmpty ? prenom[0] : ''}'
            '${nom.isNotEmpty ? nom[0] : ''}'
        .toUpperCase();

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(
          color: absent
              ? AppColors.danger.withValues(alpha: 0.4)
              : AppColors.divider,
          width: absent ? 1.4 : 1,
        ),
        boxShadow: AppShadows.soft,
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: const BoxDecoration(
              gradient: AppGradients.teacherSoftGradient,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: Text(
              initials.isEmpty ? '?' : initials,
              style: const TextStyle(
                color: AppColors.teacherPrimary,
                fontWeight: FontWeight.w800,
                fontSize: 13,
              ),
            ),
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
                    fontWeight: FontWeight.w700,
                    color: AppColors.teacherInk,
                  ),
                ),
                if (eleve['matricule'] != null)
                  Text(
                    eleve['matricule'].toString(),
                    style: const TextStyle(
                      fontSize: 10.5,
                      color: AppColors.textMuted,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          SizedBox(
            width: 78,
            child: TextField(
              controller: controller,
              enabled: !absent && !locked,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              textAlign: TextAlign.center,
              inputFormatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[0-9.,]')),
              ],
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: (absent || locked)
                    ? AppColors.textMuted
                    : AppColors.teacherInk,
              ),
              decoration: InputDecoration(
                hintText: '/${noteMax.toStringAsFixed(0)}',
                hintStyle: const TextStyle(
                  fontSize: 13,
                  color: AppColors.textMuted,
                ),
                contentPadding: const EdgeInsets.symmetric(
                    vertical: 10, horizontal: 8),
                isDense: true,
                filled: true,
                fillColor: (absent || locked)
                    ? AppColors.surfaceAlt
                    : AppColors.teacherSoft,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
          ),
          const SizedBox(width: 6),
          IconButton(
            tooltip: 'Absent',
            onPressed: locked ? null : onToggleAbsent,
            icon: Icon(
              Icons.event_busy_rounded,
              size: 20,
              color: absent
                  ? AppColors.danger
                  : AppColors.textMuted
                      .withValues(alpha: locked ? 0.25 : 0.5),
            ),
          ),
        ],
      ),
    );
  }
}