import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

class DisciplineScreen extends ConsumerStatefulWidget {
  const DisciplineScreen({super.key});
  @override
  ConsumerState<DisciplineScreen> createState() => _DisciplineScreenState();
}

class _DisciplineScreenState extends ConsumerState<DisciplineScreen> {
  final _eleveCtrl = TextEditingController();
  final _motifCtrl = TextEditingController();
  String _type = 'avertissement';
  bool _saving = false;

  final _types = const [
    ('avertissement', 'Avertissement'),
    ('blame', 'Blâme'),
    ('retenue', 'Retenue'),
  ];

  Future<void> _proposer() async {
    setState(() => _saving = true);
    try {
      await ref.read(teacherRepositoryProvider).proposerSanction({
        'eleve_id': _eleveCtrl.text.trim(), 'type_sanction': _type, 'motif': _motifCtrl.text.trim(),
        'date_sanction': DateTime.now().toIso8601String().split('T').first,
      });
      if (mounted) { showGomorSnack(context, 'Sanction proposée à la direction'); _eleveCtrl.clear(); _motifCtrl.clear(); }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Proposer une sanction')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(controller: _eleveCtrl, decoration: const InputDecoration(labelText: 'ID de l\'élève')),
            const SizedBox(height: 16),
            const Text('Type de sanction', style: TextStyle(fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            Wrap(spacing: 8, runSpacing: 8, children: _types.map((t) => ChoiceChip(
              label: Text(t.$2), selected: _type == t.$1,
              selectedColor: AppColors.teacherPrimary.withValues(alpha: 0.15),
              onSelected: (_) => setState(() => _type = t.$1),
            )).toList()),
            const SizedBox(height: 16),
            TextField(controller: _motifCtrl, maxLines: 4, decoration: const InputDecoration(labelText: 'Motif détaillé')),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.teacherPrimary),
                onPressed: _saving ? null : _proposer,
                child: _saving
                    ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.4))
                    : const Text('Envoyer à la direction'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}