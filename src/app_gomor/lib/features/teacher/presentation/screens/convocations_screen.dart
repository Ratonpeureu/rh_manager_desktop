import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

class ConvocationsScreen extends ConsumerStatefulWidget {
  const ConvocationsScreen({super.key});
  @override
  ConsumerState<ConvocationsScreen> createState() => _ConvocationsScreenState();
}

class _ConvocationsScreenState extends ConsumerState<ConvocationsScreen> {
  final _eleveCtrl = TextEditingController();
  final _parentCtrl = TextEditingController();
  final _motifCtrl = TextEditingController();
  DateTime _date = DateTime.now().add(const Duration(days: 2));
  TimeOfDay _heure = const TimeOfDay(hour: 15, minute: 0);
  bool _saving = false;

  Future<void> _envoyer() async {
    setState(() => _saving = true);
    try {
      await ref.read(teacherRepositoryProvider).creerConvocation({
        'eleve_id': _eleveCtrl.text.trim(), 'parent_id': _parentCtrl.text.trim(),
        'motif': _motifCtrl.text.trim(), 'date_convocation': _date.toIso8601String().split('T').first,
        'heure': _heure.format(context),
      });
      if (mounted) {
        showGomorSnack(context, 'Convocation envoyée');
        _eleveCtrl.clear(); _parentCtrl.clear(); _motifCtrl.clear();
      }
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Convoquer un parent')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(controller: _eleveCtrl, decoration: const InputDecoration(labelText: 'ID de l\'élève')),
            const SizedBox(height: 12),
            TextField(controller: _parentCtrl, decoration: const InputDecoration(labelText: 'ID du parent')),
            const SizedBox(height: 12),
            TextField(controller: _motifCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'Motif de la convocation')),
            const SizedBox(height: 12),
            ListTile(contentPadding: EdgeInsets.zero, title: Text('Date : ${_date.day}/${_date.month}/${_date.year}'),
              trailing: const Icon(Icons.calendar_today_rounded),
              onTap: () async {
                final picked = await showDatePicker(context: context, initialDate: _date, firstDate: DateTime.now(), lastDate: DateTime(2035));
                if (picked != null) setState(() => _date = picked);
              }),
            ListTile(contentPadding: EdgeInsets.zero, title: Text('Heure : ${_heure.format(context)}'),
              trailing: const Icon(Icons.access_time_rounded),
              onTap: () async {
                final picked = await showTimePicker(context: context, initialTime: _heure);
                if (picked != null) setState(() => _heure = picked);
              }),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.teacherPrimary),
                onPressed: _saving ? null : _envoyer,
                child: _saving
                    ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.4))
                    : const Text('Envoyer la convocation'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}