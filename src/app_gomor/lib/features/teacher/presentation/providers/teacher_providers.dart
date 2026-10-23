import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../data/teacher_repository.dart';

// ── Repository ──────────────────────────────────────────────────────
final teacherRepositoryProvider = Provider<TeacherRepository>((ref) {
  return TeacherRepository(ref.watch(teacherDioProvider));
});

// ══════════════════════════════════════════════════════════════════
//  CONTEXTE
// ══════════════════════════════════════════════════════════════════

class TeacherBootstrap {
  final Map<String, dynamic> enseignant;
  final Map<String, dynamic>? etablissement;
  final Map<String, dynamic>? anneeScolaire;
  final String? periodeCouranteId;
  final List<dynamic> periodes;
  final List<dynamic> classes;

  TeacherBootstrap({
    required this.enseignant,
    this.etablissement,
    this.anneeScolaire,
    this.periodeCouranteId,
    required this.periodes,
    required this.classes,
  });

  factory TeacherBootstrap.fromJson(Map<String, dynamic> j) => TeacherBootstrap(
        enseignant: (j['enseignant'] as Map?)?.cast<String, dynamic>() ?? {},
        etablissement: (j['etablissement'] as Map?)?.cast<String, dynamic>(),
        anneeScolaire: (j['annee_scolaire'] as Map?)?.cast<String, dynamic>(),
        periodeCouranteId: j['periode_courante_id'] as String?,
        periodes: (j['periodes'] as List?) ?? [],
        classes: (j['classes'] as List?) ?? [],
      );
}

final teacherBootstrapProvider =
    FutureProvider.autoDispose<TeacherBootstrap>((ref) async {
  final raw = await ref.watch(teacherRepositoryProvider).bootstrap();
  return TeacherBootstrap.fromJson(raw);
});

// ── Sélection courante (matière-classe active + période active) ────
final selectedMatiereClasseIdProvider = StateProvider<String?>((ref) => null);
final selectedPeriodeIdProvider = StateProvider<String?>((ref) => null);

// ══════════════════════════════════════════════════════════════════
//  MES CLASSES & ÉLÈVES
// ══════════════════════════════════════════════════════════════════

final mesClassesProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).mesClasses();
});

final elevesClasseProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, matiereClasseId) {
  return ref.watch(teacherRepositoryProvider).elevesClasse(matiereClasseId);
});

final dossierEleveProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(teacherRepositoryProvider).dossierEleve(eleveId);
});

final notesEleveProvider = FutureProvider.autoDispose.family<List<dynamic>,
    ({String eleveId, String? periodeId, String? matiereClasseId})>((ref, p) {
  return ref.watch(teacherRepositoryProvider).notesEleve(
        p.eleveId,
        periodeId: p.periodeId,
        matiereClasseId: p.matiereClasseId,
      );
});

// ══════════════════════════════════════════════════════════════════
//  ÉVALUATIONS
// ══════════════════════════════════════════════════════════════════

final evaluationsProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, matiereClasseId) {
  return ref.watch(teacherRepositoryProvider).listerEvaluations(matiereClasseId);
});

final evaluationDetailProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, evaluationId) {
  return ref.watch(teacherRepositoryProvider).getEvaluation(evaluationId);
});

final notesEvaluationProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, evaluationId) {
  return ref.watch(teacherRepositoryProvider).notesEvaluation(evaluationId);
});

// ══════════════════════════════════════════════════════════════════
//  DEVOIRS
// ══════════════════════════════════════════════════════════════════

final devoirsClasseProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, matiereClasseId) {
  return ref.watch(teacherRepositoryProvider).listerDevoirs(matiereClasseId);
});

final devoirDetailProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, devoirId) {
  return ref.watch(teacherRepositoryProvider).getDevoir(devoirId);
});

final rendusDevoirProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, devoirId) {
  return ref.watch(teacherRepositoryProvider).rendusDevoir(devoirId);
});

// ══════════════════════════════════════════════════════════════════
//  APPELS
// ══════════════════════════════════════════════════════════════════

final appelsProvider = FutureProvider.autoDispose.family<List<dynamic>,
    ({String matiereClasseId, String? dateDebut, String? dateFin})>((ref, p) {
  return ref.watch(teacherRepositoryProvider).listerAppels(
        p.matiereClasseId,
        dateDebut: p.dateDebut,
        dateFin: p.dateFin,
      );
});

final appelDetailProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, appelId) {
  return ref.watch(teacherRepositoryProvider).detailAppel(appelId);
});

// ══════════════════════════════════════════════════════════════════
//  ANNONCES
// ══════════════════════════════════════════════════════════════════

final annoncesClasseProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, classeId) {
  return ref.watch(teacherRepositoryProvider).listerAnnonces(classeId);
});

// ══════════════════════════════════════════════════════════════════
//  CONVOCATIONS, RÉUNIONS
// ══════════════════════════════════════════════════════════════════

final convocationsEnseignantProvider =
    FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).listerConvocations();
});

final reunionsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).listerReunions();
});

// ══════════════════════════════════════════════════════════════════
//  MESSAGERIE
// ══════════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════════════
//  STATS, EDT, PROFIL
// ══════════════════════════════════════════════════════════════════

final monEdtProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).monEmploiDuTemps();
});

final statsClasseProvider = FutureProvider.autoDispose.family<
    Map<String, dynamic>, ({String matiereClasseId, String? periodeId})>((ref, p) {
  return ref.watch(teacherRepositoryProvider).statsClasse(
        p.matiereClasseId,
        periodeId: p.periodeId,
      );
});

final identiteEnseignantProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).identite();
});

final chargeHoraireProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).chargeHoraire();
});

final parcoursEnseignantProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).parcours();
});






final mesReunionsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).listerReunions();
});

final emploiDuTempsClasseProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, classeId) {
  return ref.watch(teacherRepositoryProvider).emploiDuTempsClasse(classeId);
});

// ══════════════════════════════════════════════════════════════════
//  MESSAGERIE — l'agrégation est faite côté backend, on forward direct
// ══════════════════════════════════════════════════════════════════

final conversationsEnseignantProvider =
    FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(teacherRepositoryProvider).listerConversations();
});

final conversationMessagesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ({String parentId, String eleveId})>((ref, p) {
  return ref.watch(teacherRepositoryProvider).conversationMessages(
        parentId: p.parentId,
        eleveId: p.eleveId,
      );
});


final unreadConversationsProvider = Provider.autoDispose<int>((ref) {
  return ref.watch(conversationsEnseignantProvider).maybeWhen(
        data: (list) => list.fold<int>(
          0,
          (s, c) => s + (((c as Map)['nb_non_lus'] as int?) ?? 0),
        ),
        orElse: () => 0,
      );
});


