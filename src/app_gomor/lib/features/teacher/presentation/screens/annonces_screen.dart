import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/teacher_providers.dart';

class AnnoncesScreen extends ConsumerWidget {
  final String classeId;
  const AnnoncesScreen({super.key, required this.classeId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final annoncesAsync = ref.watch(annoncesClasseProvider(classeId));

    return Scaffold(
      appBar: AppBar(title: const Text('Annonces de classe')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.teacherPrimary,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Publier'),
        onPressed: () => _publier(context, ref),
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(annoncesClasseProvider(classeId)),
        child: annoncesAsync.when(
          loading: () => const GomorSkeletonList(),
          error: (e, _) => GomorErrorView(message: e.toString()),
          data: (list) {
            if (list.isEmpty) return const GomorEmptyView(icon: Icons.campaign_rounded, message: 'Aucune annonce publiée.');
            return ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
              itemCount: list.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, i) {
                final a = list[i];
                return Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(a['titre'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 6),
                        Text(a['contenu'] ?? '', style: const TextStyle(color: AppColors.textSecondary)),
                        const SizedBox(height: 8),
                        Text(Formatters.dateTime(a['created_at']), style: const TextStyle(fontSize: 11, color: AppColors.textSecondary)),
                      ],
                    ),
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }

  void _publier(BuildContext context, WidgetRef ref) {
    final titreCtrl = TextEditingController();
    final contenuCtrl = TextEditingController();
    showModalBottomSheet(
      context: context, isScrollControlled: true, backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom, left: 20, right: 20, top: 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Publier une annonce', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
            const SizedBox(height: 16),
            TextField(controller: titreCtrl, decoration: const InputDecoration(labelText: 'Titre')),
            const SizedBox(height: 12),
            TextField(controller: contenuCtrl, maxLines: 4, decoration: const InputDecoration(labelText: 'Contenu')),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.teacherPrimary),
                onPressed: () async {
                  try {
                    await ref.read(teacherRepositoryProvider).creerAnnonce({
                      'classe_id': classeId, 'titre': titreCtrl.text.trim(), 'contenu': contenuCtrl.text.trim(),
                    });
                    ref.invalidate(annoncesClasseProvider(classeId));
                    if (ctx.mounted) { Navigator.of(ctx).pop(); showGomorSnack(context, 'Annonce publiée'); }
                  } catch (e) {
                    if (ctx.mounted) showGomorSnack(ctx, e.toString(), error: true);
                  }
                },
                child: const Text('Publier'),
              ),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}