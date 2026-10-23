import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

enum PresenceStatut { present, absent, retard, absentJustifie }

class AttendanceScreen extends ConsumerStatefulWidget {
  final String matiereClasseId;
  const AttendanceScreen({super.key, required this.matiereClasseId});
  @override
  ConsumerState<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends ConsumerState<AttendanceScreen> {
  final Map<String, String> _statuts = {};
  bool _saving = false;

  String _labelFor(String s) {
    switch (s) {
      case 'absent': return 'Absent';
      case 'retard': return 'Retard';
      case 'absent_justifie': return 'Excusé';
      default: return 'Présent';
    }
  }

  Color _colorFor(String s) {
    switch (s) {
      case 'absent': return AppColors.danger;
      case 'retard': return AppColors.warning;
      case 'absent_justifie': return AppColors.teacherSecondary;
      default: return AppColors.success;
    }
  }

  Future<void> _valider(List<dynamic> eleves) async {
    setState(() => _saving = true);
    final presences = eleves.map((e) => {
      'eleve_id': e['id'], 'statut': _statuts[e['id']] ?? 'present', 'minutes_retard': 0,
    }).toList();

    try {
      await ref.read(teacherRepositoryProvider).faireAppel({
        'matiere_classe_id': widget.matiereClasseId,
        'date_appel': DateTime.now().toIso8601String().split('T').first,
        'heure_debut': TimeOfDay.now().format(context),
        'presences': presences,
      });
      if (mounted) showGomorSnack(context, 'Appel enregistré');
      for (final e in eleves) {
        if (_statuts[e['id']] == 'absent') {
          ref.read(teacherRepositoryProvider).signalerAbsenceParent(
            e['id'], '${e['prenom']} ${e['nom']}', DateTime.now().toIso8601String().split('T').first,
          );
        }
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final elevesAsync = ref.watch(elevesClasseProvider(widget.matiereClasseId));

    return Scaffold(
      appBar: AppBar(title: const Text('Faire l\'appel')),
      body: elevesAsync.when(
        loading: () => const GomorSkeletonList(),
        error: (e, _) => GomorErrorView(message: e.toString()),
        data: (eleves) {
          for (final e in eleves) {
            _statuts.putIfAbsent(e['id'], () => 'present');
          }
          return Column(
            children: [
              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: eleves.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (context, i) {
                    final e = eleves[i];
                    final id = e['id'] as String;
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(children: [
                              GomorAvatar(url: e['photo_url'], color: AppColors.teacherPrimary,
                                  fallbackText: Formatters.initiales(e['prenom'] ?? '', e['nom'] ?? ''), size: 36),
                              const SizedBox(width: 12),
                              Expanded(child: Text('${e['prenom']} ${e['nom']}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5))),
                            ]),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 6,
                              children: ['present', 'absent', 'retard', 'absent_justifie'].map((s) => ChoiceChip(
                                label: Text(_labelFor(s), style: const TextStyle(fontSize: 11.5)),
                                selected: _statuts[id] == s,
                                selectedColor: _colorFor(s).withValues(alpha: 0.18),
                                labelStyle: TextStyle(color: _statuts[id] == s ? _colorFor(s) : AppColors.textSecondary),
                                onSelected: (_) => setState(() => _statuts[id] = s),
                              )).toList(),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.teacherPrimary),
                    onPressed: _saving ? null : () => _valider(eleves),
                    child: _saving
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.4))
                        : const Text('Valider l\'appel'),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}