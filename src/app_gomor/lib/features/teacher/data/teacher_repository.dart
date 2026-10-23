import '../../../core/network/dio_client.dart';

class TeacherRepository {
  final DioClient client;
  TeacherRepository(this.client);

  // ══════════════════════════════════════════════════════════════
  //  A. AUTH & CONTEXTE
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> bootstrap() =>
      client.getJson('/api/maitre-portail/bootstrap');

  Future<Map<String, dynamic>> me() =>
      client.getJson('/api/maitre-portail/me');

  Future<List<dynamic>> annees() =>
      client.getList('/api/maitre-portail/referentiel/annees');

  Future<List<dynamic>> periodesDeAnnee(String anneeId) =>
      client.getList('/api/maitre-portail/referentiel/annees/$anneeId/periodes');

  Future<List<dynamic>> typesEvaluation() =>
      client.getList('/api/maitre-portail/referentiel/types-evaluation');

  // ══════════════════════════════════════════════════════════════
  //  B. CLASSES & ÉLÈVES
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> mesClasses() =>
      client.getList('/api/maitre-portail/mes-classes');

  Future<List<dynamic>> elevesClasse(String matiereClasseId) =>
      client.getList('/api/maitre-portail/classes/$matiereClasseId/eleves');

  Future<Map<String, dynamic>> dossierEleve(String eleveId) =>
      client.getJson('/api/maitre-portail/eleves/$eleveId/dossier');

  Future<List<dynamic>> notesEleve(
    String eleveId, {
    String? periodeId,
    String? matiereClasseId,
  }) =>
      client.getList(
        '/api/maitre-portail/eleves/$eleveId/notes',
        query: {
          if (periodeId != null) 'periode_id': periodeId,
          if (matiereClasseId != null) 'matiere_classe_id': matiereClasseId,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  C. ÉVALUATIONS & NOTES
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> creerEvaluation(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/evaluations', body: data);

  Future<List<dynamic>> listerEvaluations(
    String matiereClasseId, {
    String? periodeId,
  }) =>
      client.getList(
        '/api/maitre-portail/evaluations',
        query: {
          'matiere_classe_id': matiereClasseId,
          if (periodeId != null) 'periode_id': periodeId,
        },
      );

  Future<Map<String, dynamic>> getEvaluation(String evaluationId) =>
      client.getJson('/api/maitre-portail/evaluations/$evaluationId');

  
  Future<void> validerEvaluation(String evaluationId) =>
      client.postJson('/api/maitre-portail/evaluations/$evaluationId/valider');

  Future<void> supprimerEvaluation(String evaluationId) =>
      client.deleteReq('/api/maitre-portail/evaluations/$evaluationId');

  Future<Map<String, dynamic>> saisirNotesLot(
    String evaluationId,
    List<Map<String, dynamic>> notes,
  ) =>
      client.postJson(
        '/api/maitre-portail/evaluations/$evaluationId/notes/lot',
        body: {'notes': notes},
      );

  Future<List<dynamic>> notesEvaluation(String evaluationId) =>
      client.getList('/api/maitre-portail/evaluations/$evaluationId/notes');

  Future<Map<String, dynamic>> saisirAppreciation(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/appreciations', body: data);

  // ══════════════════════════════════════════════════════════════
  //  D. DEVOIRS
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> creerDevoir(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/devoirs', body: data);

  Future<List<dynamic>> listerDevoirs(String matiereClasseId) =>
      client.getList(
        '/api/maitre-portail/devoirs',
        query: {'matiere_classe_id': matiereClasseId},
      );

  Future<Map<String, dynamic>> getDevoir(String devoirId) =>
      client.getJson('/api/maitre-portail/devoirs/$devoirId');

  
  Future<void> supprimerDevoir(String devoirId) =>
      client.deleteReq('/api/maitre-portail/devoirs/$devoirId');

  Future<List<dynamic>> rendusDevoir(String devoirId) =>
      client.getList('/api/maitre-portail/devoirs/$devoirId/rendus');

  // ══════════════════════════════════════════════════════════════
  //  E. APPEL
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> faireAppel(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/appels', body: data);

  Future<List<dynamic>> listerAppels(
    String matiereClasseId, {
    String? dateDebut,
    String? dateFin,
  }) =>
      client.getList(
        '/api/maitre-portail/appels',
        query: {
          'matiere_classe_id': matiereClasseId,
          if (dateDebut != null) 'date_debut': dateDebut,
          if (dateFin != null) 'date_fin': dateFin,
        },
      );

  Future<Map<String, dynamic>> detailAppel(String appelId) =>
      client.getJson('/api/maitre-portail/appels/$appelId');

  // ══════════════════════════════════════════════════════════════
  //  F. ANNONCES
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> creerAnnonce(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/annonces', body: data);

  Future<List<dynamic>> listerAnnonces(String classeId) =>
      client.getList(
        '/api/maitre-portail/annonces',
        query: {'classe_id': classeId},
      );

  Future<void> supprimerAnnonce(String annonceId) =>
      client.deleteReq('/api/maitre-portail/annonces/$annonceId');

  // ══════════════════════════════════════════════════════════════
  //  G. CONVOCATIONS & RÉUNIONS
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> creerConvocation(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/convocations', body: data);

  Future<List<dynamic>> listerConvocations({String? statut}) =>
      client.getList(
        '/api/maitre-portail/convocations',
        query: {if (statut != null) 'statut': statut},
      );

  Future<Map<String, dynamic>> creerReunion(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/reunions', body: data);

  Future<List<dynamic>> listerReunions() =>
      client.getList('/api/maitre-portail/reunions');

  // ══════════════════════════════════════════════════════════════
  //  H. SANTÉ / DISCIPLINE
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> signalerIncidentSante(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/sante/signaler-incident', body: data);

  Future<Map<String, dynamic>> proposerSanction(Map<String, dynamic> data) =>
      client.postJson('/api/maitre-portail/discipline/proposer-sanction', body: data);

  // ══════════════════════════════════════════════════════════════
  //  I. MESSAGERIE
  // ══════════════════════════════════════════════════════════════


  // ══════════════════════════════════════════════════════════════
  //  J. EDT, STATS, PROFIL
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> monEmploiDuTemps() =>
      client.getJson('/api/maitre-portail/emploi-du-temps');

  Future<List<dynamic>> classementClasse(String classeId, String periodeId) =>
      client.getList(
        '/api/maitre-portail/classes/$classeId/classement',
        query: {'periode_id': periodeId},
      );

  Future<Map<String, dynamic>> statsClasse(
    String matiereClasseId, {
    String? periodeId,
  }) =>
      client.getJson(
        '/api/maitre-portail/classes/$matiereClasseId/stats',
        query: {if (periodeId != null) 'periode_id': periodeId},
      );

  Future<Map<String, dynamic>> identite() =>
      client.getJson('/api/maitre-portail/identite');

  Future<Map<String, dynamic>> chargeHoraire() =>
      client.getJson('/api/maitre-portail/charge-horaire');

  Future<Map<String, dynamic>> parcours() =>
      client.getJson('/api/maitre-portail/parcours');


  // ══════════════════════════════════════════════════════════════
  //  I. MESSAGERIE — nouvelle API conversation-level
    // ══════════════════════════════════════════════════════════════

    Future<List<dynamic>> listerConversations() =>
        client.getList('/api/maitre-portail/conversations');

    Future<List<dynamic>> conversationMessages({
    required String parentId,
    required String eleveId,
    }) =>
        client.getList('/api/maitre-portail/conversations/$parentId/$eleveId');

    Future<Map<String, dynamic>> repondreConversation({
    required String parentId,
    required String eleveId,
    required String contenu,
    String? sujet,
    }) =>
        client.postJson(
        '/api/maitre-portail/conversations/$parentId/$eleveId/messages',
        body: {
            'contenu': contenu,
            if (sujet != null && sujet.isNotEmpty) 'sujet': sujet,
        },
        );

    Future<void> marquerConversationLue({
    required String parentId,
    required String eleveId,
    }) =>
        client.postJson(
        '/api/maitre-portail/conversations/$parentId/$eleveId/marquer-lu',
        );

    // Dévalider une évaluation (ajouté côté backend)
    Future<void> devaliderEvaluation(String evaluationId) =>
        client.postJson('/api/maitre-portail/evaluations/$evaluationId/devalider');

  // ══════════════════════════════════════════════════════════════
  //  ALIAS LEGACY — utilisés par les écrans actuels
  // ══════════════════════════════════════════════════════════════

  /// Notifie le parent qu'un élève est absent (appel direct, hors appel groupé).
  Future<void> signalerAbsenceParent(
    String eleveId,
    String eleveNom,
    String dateAbsence,
  ) =>
      client.postJson(
        '/api/maitre-portail/sante/signaler-absence-parent',
        body: {
          'eleve_id': eleveId,
          'eleve_nom': eleveNom,
          'date_absence': dateAbsence,
        },
      );

  /// Récupère les rendus d'un devoir (élève par élève).
  Future<List<dynamic>> getRendusDevoir(String devoirId) =>
      client.getList('/api/maitre-portail/devoirs/$devoirId/rendus');

  
  Future<void> registerPushToken(String token, String platform) =>
      client.postJson(
        '/api/maitre-portail/push-token',
        body: {'token': token, 'platform': platform},
      );

  Future<void> unregisterPushToken(String token, String platform) =>
      client.deleteJson(
        '/api/maitre-portail/push-token',
        body: {'token': token, 'platform': platform},
      );


  // ══════════════════════════════════════════════════════════════
  //  L bis. EDT PAR CLASSE
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> emploiDuTempsClasse(String classeId) =>
      client.getJson('/api/maitre-portail/classes/$classeId/emploi-du-temps');

  


  Future<Map<String, dynamic>> modifierEvaluation(
    String evaluationId,
    Map<String, dynamic> data,
  ) =>
      client.patchJson('/api/maitre-portail/evaluations/$evaluationId',
          body: data);

  Future<Map<String, dynamic>> modifierDevoir(
    String devoirId,
    Map<String, dynamic> data,
  ) =>
      client.patchJson('/api/maitre-portail/devoirs/$devoirId', body: data);

}



  