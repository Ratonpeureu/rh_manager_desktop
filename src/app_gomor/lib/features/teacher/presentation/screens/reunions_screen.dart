import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

class ReunionsScreen extends ConsumerWidget {
  const ReunionsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reunionsAsync = ref.watch(mesReunionsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Réunions')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.teacherPrimary,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Organiser'),
        onPressed: () => _organiser(context, ref),
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(mesReunionsProvider),
        child: reunionsAsync.when(
          loading: () => const GomorSkeletonList(),
          error: (e, _) => GomorErrorView(message: e.toString()),
          data: (list) {
            if (list.isEmpty) return const GomorEmptyView(icon: Icons.event_note_rounded, message: 'Aucune réunion organisée.');
            return ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
              itemCount: list.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, i) {
                final r = list[i];
                return Card(
                  child: ListTile(
                    title: Text(r['titre'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text('${Formatters.date(r['date_reunion'])} à ${r['heure_debut'] ?? ''}${r['lieu'] != null ? ' • ${r['lieu']}' : ''}'),
                    trailing: GomorBadge(label: r['statut'] ?? '', color: AppColors.teacherPrimary),
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }

  void _organiser(BuildContext context, WidgetRef ref) {
    final titreCtrl = TextEditingController();
    final classeCtrl = TextEditingController();
    final lieuCtrl = TextEditingController();
    DateTime dateReunion = DateTime.now().add(const Duration(days: 3));
    TimeOfDay heure = const TimeOfDay(hour: 17, minute: 0);

    showModalBottomSheet(
      context: context, isScrollControlled: true, backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom, left: 20, right: 20, top: 20),
        child: StatefulBuilder(builder: (ctx, setSheetState) => SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Organiser une réunion', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 16),
              TextField(controller: titreCtrl, decoration: const InputDecoration(labelText: 'Titre')),
              const SizedBox(height: 12),
              TextField(controller: classeCtrl, decoration: const InputDecoration(labelText: 'ID de la classe (optionnel)')),
              const SizedBox(height: 12),
              TextField(controller: lieuCtrl, decoration: const InputDecoration(labelText: 'Lieu')),
              const SizedBox(height: 12),
              ListTile(contentPadding: EdgeInsets.zero, title: Text('Date : ${Formatters.date(dateReunion.toIso8601String())}'),
                trailing: const Icon(Icons.calendar_today_rounded),
                onTap: () async {
                  final picked = await showDatePicker(context: ctx, initialDate: dateReunion, firstDate: DateTime.now(), lastDate: DateTime(2035));
                  if (picked != null) setSheetState(() => dateReunion = picked);
                }),
              ListTile(contentPadding: EdgeInsets.zero, title: Text('Heure : ${heure.format(ctx)}'),
                trailing: const Icon(Icons.access_time_rounded),
                onTap: () async {
                  final picked = await showTimePicker(context: ctx, initialTime: heure);
                  if (picked != null) setSheetState(() => heure = picked);
                }),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.teacherPrimary),
                  onPressed: () async {
                    try {
                      await ref.read(teacherRepositoryProvider).creerReunion({
                        'titre': titreCtrl.text.trim(),
                        'classe_id': classeCtrl.text.trim().isEmpty ? null : classeCtrl.text.trim(),
                        'date_reunion': dateReunion.toIso8601String().split('T').first,
                        'heure_debut': heure.format(ctx),
                        'lieu': lieuCtrl.text.trim().isEmpty ? null : lieuCtrl.text.trim(),
                      });
                      ref.invalidate(mesReunionsProvider);
                      if (ctx.mounted) { Navigator.of(ctx).pop(); showGomorSnack(context, 'Réunion créée'); }
                    } catch (e) {
                      if (ctx.mounted) showGomorSnack(ctx, e.toString(), error: true);
                    }
                  },
                  child: const Text('Créer'),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        )),
      ),
    );
  }
}