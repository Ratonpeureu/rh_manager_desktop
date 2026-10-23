import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../data/parent_repository.dart';

final parentRepositoryProvider = Provider<ParentRepository>((ref) {
  return ParentRepository(ref.watch(parentDioProvider));
});

final mesEnfantsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getMesEnfants();
});

final selectedChildProvider = StateProvider<Map<String, dynamic>?>((ref) => null);

final notesProvider = FutureProvider.autoDispose.family<List<dynamic>, ({String eleveId, String periodeId})>((ref, params) {
  return ref.watch(parentRepositoryProvider).getNotes(params.eleveId, params.periodeId);
});

final devoirsProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getDevoirs(eleveId);
});

final bulletinsPubliesProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getBulletinsPublies(eleveId);
});

final convocationsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getConvocations();
});

final evenementsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getEvenements();
});

final signaturesEnAttenteProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getSignaturesEnAttente();
});
final toutesSignaturesProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getToutesSignatures();
});

final situationFinanciereProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getSituationFinanciere(eleveId);
});

final messagesProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getMessages();
});

final notificationsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getNotifications();
});

final servicesSouscritsProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getServicesSouscrits(eleveId);
});

final sanctionsProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getSanctions(eleveId);
});

final empruntsProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getEmprunts(eleveId);
});

final annoncesEnfantProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getAnnonces(eleveId);
});

final visitesInfirmerieProvider = FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getVisitesInfirmerie(eleveId);
});

final edtEnfantProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getEmploiDuTemps(eleveId);
});




// ══════════════════════════════════════════════════════════════════
//  BOOTSTRAP — un seul appel qui charge tout le contexte parent
// ══════════════════════════════════════════════════════════════════

class BootstrapData {
  final Map<String, dynamic> parent;
  final Map<String, dynamic>? etablissement;
  final Map<String, dynamic>? anneeScolaire;
  final String? periodeCouranteId;
  final List<dynamic> periodes;
  final List<dynamic> enfants;

  BootstrapData({
    required this.parent,
    required this.etablissement,
    required this.anneeScolaire,
    required this.periodeCouranteId,
    required this.periodes,
    required this.enfants,
  });

  factory BootstrapData.fromJson(Map<String, dynamic> json) {
    return BootstrapData(
      parent: (json['parent'] as Map<String, dynamic>?) ?? {},
      etablissement: json['etablissement'] as Map<String, dynamic>?,
      anneeScolaire: json['annee_scolaire'] as Map<String, dynamic>?,
      periodeCouranteId: json['periode_courante_id'] as String?,
      periodes: (json['periodes'] as List?) ?? [],
      enfants: (json['enfants'] as List?) ?? [],
    );
  }
}

final bootstrapProvider =
    FutureProvider.autoDispose<BootstrapData>((ref) async {
  final raw = await ref.watch(parentRepositoryProvider).bootstrap();
  return BootstrapData.fromJson(raw);
});

// ── Documents de l'enfant ──────────────────────────────────────
final documentsEnfantProvider =
    FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getDocumentsEnfant(eleveId);
});

// ── Photos de classe ───────────────────────────────────────────
final photosClasseProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getPhotosClasse(eleveId);
});

final photosClasseParPeriodeProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getPhotosClasseParPeriode(eleveId);
});

// ── Enseignants de l'enfant ────────────────────────────────────
final enseignantsEnfantProvider =
    FutureProvider.autoDispose.family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getEnseignants(eleveId);
});

// ── Classe courante ────────────────────────────────────────────
final classeCouranteProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getClasseCourante(eleveId);
});



final grilleFraisEnfantProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>?, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getGrilleFrais(eleveId);
});

final financesParPeriodeProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getFinancesParPeriode(eleveId);
});

final absencesRetardsProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getAbsencesRetards(eleveId);
});


// ══════════════════════════════════════════════════════════════════
//  BULLETINS — navigation multi-dimensionnelle
// ══════════════════════════════════════════════════════════════════

/// Filtre immutable utilisé comme clé de provider family.
class BulletinFilter {
  final String? anneeScolaireId;
  final String? periodeId;
  final String? classeId;

  const BulletinFilter({
    this.anneeScolaireId,
    this.periodeId,
    this.classeId,
  });

  bool get isEmpty =>
      anneeScolaireId == null && periodeId == null && classeId == null;

  BulletinFilter copyWith({
    String? anneeScolaireId,
    String? periodeId,
    String? classeId,
    bool clearAnnee = false,
    bool clearPeriode = false,
    bool clearClasse = false,
  }) {
    return BulletinFilter(
      anneeScolaireId:
          clearAnnee ? null : (anneeScolaireId ?? this.anneeScolaireId),
      periodeId: clearPeriode ? null : (periodeId ?? this.periodeId),
      classeId: clearClasse ? null : (classeId ?? this.classeId),
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BulletinFilter &&
          other.anneeScolaireId == anneeScolaireId &&
          other.periodeId == periodeId &&
          other.classeId == classeId;

  @override
  int get hashCode => Object.hash(anneeScolaireId, periodeId, classeId);
}

/// Options de navigation (années, périodes, classes) pour un élève.
final bulletinsFiltresProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getBulletinsFiltres(eleveId);
});

/// Liste archivée filtrée des bulletins publiés.
final bulletinsArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ({String eleveId, BulletinFilter filter})>(
        (ref, params) {
  return ref.watch(parentRepositoryProvider).getBulletinsArchives(
        params.eleveId,
        anneeScolaireId: params.filter.anneeScolaireId,
        periodeId: params.filter.periodeId,
        classeId: params.filter.classeId,
      );
});

// ══════════════════════════════════════════════════════════════════
//  CONVOCATIONS — historique multi-dimensionnel
// ══════════════════════════════════════════════════════════════════

class ConvocationFilter {
  final String? anneeScolaireId;
  final String? periodeId;
  final String? eleveId;
  final String? statut;

  const ConvocationFilter({
    this.anneeScolaireId,
    this.periodeId,
    this.eleveId,
    this.statut,
  });

  bool get isEmpty =>
      anneeScolaireId == null &&
      periodeId == null &&
      eleveId == null &&
      statut == null;

  ConvocationFilter copyWith({
    String? anneeScolaireId,
    String? periodeId,
    String? eleveId,
    String? statut,
    bool clearAnnee = false,
    bool clearPeriode = false,
    bool clearEleve = false,
    bool clearStatut = false,
  }) =>
      ConvocationFilter(
        anneeScolaireId:
            clearAnnee ? null : (anneeScolaireId ?? this.anneeScolaireId),
        periodeId: clearPeriode ? null : (periodeId ?? this.periodeId),
        eleveId: clearEleve ? null : (eleveId ?? this.eleveId),
        statut: clearStatut ? null : (statut ?? this.statut),
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ConvocationFilter &&
          other.anneeScolaireId == anneeScolaireId &&
          other.periodeId == periodeId &&
          other.eleveId == eleveId &&
          other.statut == statut;

  @override
  int get hashCode =>
      Object.hash(anneeScolaireId, periodeId, eleveId, statut);
}

final convocationsFiltresProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getConvocationsFiltres();
});

final convocationsArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ConvocationFilter>((ref, filter) {
  return ref.watch(parentRepositoryProvider).getConvocationsArchives(
        anneeScolaireId: filter.anneeScolaireId,
        periodeId: filter.periodeId,
        eleveId: filter.eleveId,
        statut: filter.statut,
      );
});




// ══════════════════════════════════════════════════════════════════
//  DEVOIRS — historique multi-dimensionnel
// ══════════════════════════════════════════════════════════════════

class DevoirFilter {
  final String? anneeScolaireId;
  final String? periodeId;
  final String? matiereId;
  final String? statut;

  const DevoirFilter({
    this.anneeScolaireId,
    this.periodeId,
    this.matiereId,
    this.statut,
  });

  bool get isEmpty =>
      anneeScolaireId == null &&
      periodeId == null &&
      matiereId == null &&
      statut == null;

  DevoirFilter copyWith({
    String? anneeScolaireId,
    String? periodeId,
    String? matiereId,
    String? statut,
    bool clearAnnee = false,
    bool clearPeriode = false,
    bool clearMatiere = false,
    bool clearStatut = false,
  }) =>
      DevoirFilter(
        anneeScolaireId:
            clearAnnee ? null : (anneeScolaireId ?? this.anneeScolaireId),
        periodeId: clearPeriode ? null : (periodeId ?? this.periodeId),
        matiereId: clearMatiere ? null : (matiereId ?? this.matiereId),
        statut: clearStatut ? null : (statut ?? this.statut),
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DevoirFilter &&
          other.anneeScolaireId == anneeScolaireId &&
          other.periodeId == periodeId &&
          other.matiereId == matiereId &&
          other.statut == statut;

  @override
  int get hashCode =>
      Object.hash(anneeScolaireId, periodeId, matiereId, statut);
}

final devoirsFiltresProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getDevoirsFiltres(eleveId);
});

final devoirsArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ({String eleveId, DevoirFilter filter})>(
        (ref, params) {
  return ref.watch(parentRepositoryProvider).getDevoirsArchives(
        params.eleveId,
        anneeScolaireId: params.filter.anneeScolaireId,
        periodeId: params.filter.periodeId,
        matiereId: params.filter.matiereId,
        statut: params.filter.statut,
      );
});



// ══════════════════════════════════════════════════════════════════
//  ÉVÉNEMENTS — historique multi-dimensionnel
// ══════════════════════════════════════════════════════════════════

class EvenementFilter {
  final String? anneeScolaireId;
  final String? periodeId;
  final String? classeId;
  final String? scope;

  const EvenementFilter({
    this.anneeScolaireId,
    this.periodeId,
    this.classeId,
    this.scope,
  });

  bool get isEmpty =>
      anneeScolaireId == null &&
      periodeId == null &&
      classeId == null &&
      scope == null;

  EvenementFilter copyWith({
    String? anneeScolaireId,
    String? periodeId,
    String? classeId,
    String? scope,
    bool clearAnnee = false,
    bool clearPeriode = false,
    bool clearClasse = false,
    bool clearScope = false,
  }) =>
      EvenementFilter(
        anneeScolaireId:
            clearAnnee ? null : (anneeScolaireId ?? this.anneeScolaireId),
        periodeId: clearPeriode ? null : (periodeId ?? this.periodeId),
        classeId: clearClasse ? null : (classeId ?? this.classeId),
        scope: clearScope ? null : (scope ?? this.scope),
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is EvenementFilter &&
          other.anneeScolaireId == anneeScolaireId &&
          other.periodeId == periodeId &&
          other.classeId == classeId &&
          other.scope == scope;

  @override
  int get hashCode =>
      Object.hash(anneeScolaireId, periodeId, classeId, scope);
}

final evenementsFiltresProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getEvenementsFiltres();
});

final evenementsArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, EvenementFilter>((ref, filter) {
  return ref.watch(parentRepositoryProvider).getEvenementsArchives(
        anneeScolaireId: filter.anneeScolaireId,
        periodeId: filter.periodeId,
        classeId: filter.classeId,
        scope: filter.scope,
      );
});

// ══════════════════════════════════════════════════════════════════
//  NOTES — historique multi-dimensionnel + réactions
// ══════════════════════════════════════════════════════════════════

class NoteFilter {
  final String? anneeScolaireId;
  final String? periodeId;
  final String? matiereId;
  final String? enseignantId;
  final String? statutReaction; // vue | acceptee | contestee | ignoree | sans_reaction

  const NoteFilter({
    this.anneeScolaireId,
    this.periodeId,
    this.matiereId,
    this.enseignantId,
    this.statutReaction,
  });

  bool get isEmpty =>
      anneeScolaireId == null &&
      periodeId == null &&
      matiereId == null &&
      enseignantId == null &&
      statutReaction == null;

  NoteFilter copyWith({
    String? anneeScolaireId,
    String? periodeId,
    String? matiereId,
    String? enseignantId,
    String? statutReaction,
    bool clearAnnee = false,
    bool clearPeriode = false,
    bool clearMatiere = false,
    bool clearEnseignant = false,
    bool clearStatut = false,
  }) =>
      NoteFilter(
        anneeScolaireId:
            clearAnnee ? null : (anneeScolaireId ?? this.anneeScolaireId),
        periodeId: clearPeriode ? null : (periodeId ?? this.periodeId),
        matiereId: clearMatiere ? null : (matiereId ?? this.matiereId),
        enseignantId:
            clearEnseignant ? null : (enseignantId ?? this.enseignantId),
        statutReaction:
            clearStatut ? null : (statutReaction ?? this.statutReaction),
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NoteFilter &&
          other.anneeScolaireId == anneeScolaireId &&
          other.periodeId == periodeId &&
          other.matiereId == matiereId &&
          other.enseignantId == enseignantId &&
          other.statutReaction == statutReaction;

  @override
  int get hashCode => Object.hash(
        anneeScolaireId, periodeId, matiereId, enseignantId, statutReaction,
      );
}

final notesFiltresProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getNotesFiltres(eleveId);
});

final notesArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ({String eleveId, NoteFilter filter})>(
        (ref, params) {
  return ref.watch(parentRepositoryProvider).getNotesArchives(
        params.eleveId,
        anneeScolaireId: params.filter.anneeScolaireId,
        periodeId: params.filter.periodeId,
        matiereId: params.filter.matiereId,
        enseignantId: params.filter.enseignantId,
        statutReaction: params.filter.statutReaction,
      );
});

// ══════════════════════════════════════════════════════════════════
//  NOTIFICATIONS — archivage, lecture, historique
// ══════════════════════════════════════════════════════════════════

class NotifFilter {
  final String? typeNotification;
  final String? statut; // non_lues | lues | archivees | toutes
  final String? eleveId;

  const NotifFilter({
    this.typeNotification,
    this.statut,
    this.eleveId,
  });

  bool get isEmpty =>
      typeNotification == null && statut == null && eleveId == null;

  NotifFilter copyWith({
    String? typeNotification,
    String? statut,
    String? eleveId,
    bool clearType = false,
    bool clearStatut = false,
    bool clearEleve = false,
  }) =>
      NotifFilter(
        typeNotification:
            clearType ? null : (typeNotification ?? this.typeNotification),
        statut: clearStatut ? null : (statut ?? this.statut),
        eleveId: clearEleve ? null : (eleveId ?? this.eleveId),
      );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NotifFilter &&
          other.typeNotification == typeNotification &&
          other.statut == statut &&
          other.eleveId == eleveId;

  @override
  int get hashCode => Object.hash(typeNotification, statut, eleveId);
}

final notifsFiltresProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getNotifsFiltres();
});

final notifsArchivesProvider = FutureProvider.autoDispose
    .family<List<dynamic>, NotifFilter>((ref, filter) {
  return ref.watch(parentRepositoryProvider).getNotifsArchives(
        typeNotification: filter.typeNotification,
        statut: filter.statut,
        eleveId: filter.eleveId,
      );
});


// ══════════════════════════════════════════════════════════════════
//  RÉGLAGES PARENT — préférences, enfants liés
// ══════════════════════════════════════════════════════════════════

final preferencesParentProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getPreferences();
});

final enfantsLiesProvider =
    FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getEnfantsLies();
});



// ══════════════════════════════════════════════════════════════════
//  MESSAGERIE PAR ENSEIGNANT — un canal par prof, par année
// ══════════════════════════════════════════════════════════════════

final enseignantsContactablesProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getEnseignantsContactables(eleveId);
});

final messagesEnseignantProvider = FutureProvider.autoDispose
    .family<List<dynamic>, ({String eleveId, String employeId})>(
        (ref, params) {
  return ref.watch(parentRepositoryProvider).getMessagesEnseignant(
        params.eleveId,
        params.employeId,
      );
});

final motifsMessageEnseignantProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getMotifsMessageEnseignant();
});

final feedUnifieAllProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getFeedUnifieAll();
});

final feedUnifieEnfantProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getFeedUnifie(eleveId);
});

final widgetsHomeProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getWidgetsHome(eleveId);
});

final widgetsCatalogueProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getWidgetsCatalogue();
});

final widgetsConfigProvider =
    FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getWidgetsConfig();
});

final widgetsDataProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  return ref.watch(parentRepositoryProvider).getWidgetsData();
});

final parentEtablissementsProvider =
    FutureProvider.autoDispose<List<dynamic>>((ref) {
  return ref.watch(authRepositoryProvider).listerEtablissements();
});


final paiementsHistoriqueProvider = FutureProvider.autoDispose
    .family<List<dynamic>, String>((ref, eleveId) {
  return ref.watch(parentRepositoryProvider).getHistoriquePaiements(eleveId);
});


final autorisationEvenementProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, ({String evenementId, String eleveId})>(
  (ref, params) {
    return ref.watch(parentRepositoryProvider).getAutorisation(
          params.evenementId,
          params.eleveId,
        );
  },
);

// ══════════════════════════════════════════════════════════════════
//  PROGRAMME D'ÉTUDES
// ══════════════════════════════════════════════════════════════════

class ProgrammeLecon {
  final String id;
  final String titre;
  final int ordre;
  final Map<String, dynamic> detail;

  ProgrammeLecon({
    required this.id, required this.titre,
    required this.ordre, required this.detail,
  });

  factory ProgrammeLecon.fromJson(Map<String, dynamic> j) => ProgrammeLecon(
        id: j['id'] as String? ?? '',
        titre: j['titre'] as String? ?? '',
        ordre: (j['ordre'] as num?)?.toInt() ?? 0,
        detail: (j['detail'] as Map?)?.cast<String, dynamic>() ?? const {},
      );
}

class ProgrammeMatiere {
  final String id, code, libelle;
  final int ordre, nbLecons;
  final double? coefficient;
  final double? volumeHoraireHebdo;
  final Map<String, dynamic>? meta;
  final List<ProgrammeLecon> lecons;

  ProgrammeMatiere({
    required this.id, required this.code, required this.libelle,
    required this.ordre, required this.nbLecons, required this.lecons,
    this.coefficient, this.volumeHoraireHebdo, this.meta,
  });

  factory ProgrammeMatiere.fromJson(Map<String, dynamic> j) => ProgrammeMatiere(
        id: j['id'] as String? ?? '',
        code: j['code'] as String? ?? '',
        libelle: j['libelle'] as String? ?? '',
        ordre: (j['ordre'] as num?)?.toInt() ?? 0,
        nbLecons: (j['nb_lecons'] as num?)?.toInt() ?? 0,
        coefficient: (j['coefficient'] as num?)?.toDouble(),
        volumeHoraireHebdo: (j['volume_horaire_hebdo'] as num?)?.toDouble(),
        meta: (j['meta'] as Map?)?.cast<String, dynamic>(),
        lecons: ((j['lecons'] as List?) ?? [])
            .map((e) => ProgrammeLecon.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class ProgrammeData {
  final Map<String, dynamic> classe, niveau, cycle;
  final String sourceFile;
  final List<ProgrammeMatiere> matieres;

  ProgrammeData({
    required this.classe, required this.niveau, required this.cycle,
    required this.sourceFile, required this.matieres,
  });

  factory ProgrammeData.fromJson(Map<String, dynamic> j) => ProgrammeData(
        classe: (j['classe'] as Map?)?.cast<String, dynamic>() ?? const {},
        niveau: (j['niveau'] as Map?)?.cast<String, dynamic>() ?? const {},
        cycle:  (j['cycle']  as Map?)?.cast<String, dynamic>() ?? const {},
        sourceFile: j['source_file'] as String? ?? '',
        matieres: ((j['matieres'] as List?) ?? [])
            .map((e) => ProgrammeMatiere.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

final programmeEnfantProvider = FutureProvider.autoDispose
    .family<ProgrammeData, String>((ref, eleveId) async {
  final raw = await ref.watch(parentRepositoryProvider).getProgrammeParEnfant(eleveId);
  return ProgrammeData.fromJson(raw);
});






