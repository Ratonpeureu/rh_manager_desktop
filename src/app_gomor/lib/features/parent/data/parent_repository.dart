// lib/features/parent/data/parent_repository.dart
import '../../../core/network/dio_client.dart';
import '../../../core/config/api_config.dart';
import 'package:path_provider/path_provider.dart';
class ParentRepository {
  final DioClient client;
  ParentRepository(this.client);

  // ══════════════════════════════════════════════════════════════
  //  BOOTSTRAP & RÉFÉRENTIEL
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> bootstrap() =>
      client.getJson(ApiConfig.parentBootstrap);

  Future<Map<String, dynamic>> getEtablissement() =>
      client.getJson(ApiConfig.parentEtablissement);

  Future<List<dynamic>> getAnnees() =>
      client.getList(ApiConfig.parentAnnees);

  Future<List<dynamic>> getPeriodesDeAnnee(String anneeId) =>
      client.getList(ApiConfig.parentAnneesPeriodes(anneeId));

  // ══════════════════════════════════════════════════════════════
  //  CONTEXTE AUTO-RÉSOLU POUR UN ENFANT
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getClasseCourante(String eleveId) =>
      client.getJson(ApiConfig.parentEnfantsClasseCourante(eleveId));

  Future<List<dynamic>> getEnseignants(String eleveId) =>
      client.getList(ApiConfig.parentEnfantsEnseignants(eleveId));

  // ══════════════════════════════════════════════════════════════
  //  DOCUMENTS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getDocumentsEnfant(
    String eleveId, {
    String? typeDocument,
  }) =>
      client.getList(
        ApiConfig.parentEnfantsDocuments(eleveId),
        query: typeDocument != null ? {'type_document': typeDocument} : null,
      );

  /// Retourne l'URL absolue pour téléchargement (Dio la sert avec le token).
  String urlDocumentDownload(String eleveId, String docId) =>
      '${ApiConfig.baseUrl}${ApiConfig.parentEnfantsDocumentDownload(eleveId, docId)}';

  // ══════════════════════════════════════════════════════════════
  //  PHOTOS DE CLASSE
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getPhotosClasse(
    String eleveId, {
    String? anneeScolaireId,
    String? periodeId,
  }) =>
      client.getJson(
        ApiConfig.parentEnfantsPhotosClasse(eleveId),
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
        },
      );

  Future<Map<String, dynamic>> getPhotosClasseParPeriode(
    String eleveId, {
    String? anneeScolaireId,
  }) =>
      client.getJson(
        ApiConfig.parentEnfantsPhotosParPeriode(eleveId),
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  ENFANTS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getMesEnfants() =>
      client.getList('/api/parent-portail/enfants');

  Future<Map<String, dynamic>> lierEnfant(String code, String lien) =>
      client.postJson(
        '/api/parent-portail/enfants/lier',
        body: {'code': code, 'lien': lien},
      );

  Future<Map<String, dynamic>> getFicheEnfant(String eleveId) =>
      client.getJson('/api/parent-portail/enfants/$eleveId/fiche');

  Future<void> modifierAutorisationRecuperation(
    String eleveId,
    bool autorise,
  ) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/autorisation-recuperation',
        body: {'autorise_recuperation': autorise},
      );

  // ══════════════════════════════════════════════════════════════
  //  NOTES / BULLETINS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getNotes(String eleveId, String periodeId) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/notes',
        query: {'periode_id': periodeId},
      );

  Future<Map<String, dynamic>> getBulletinApercu(
    String eleveId,
    String classeId,
    String periodeId,
  ) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/bulletin',
        query: {'classe_id': classeId, 'periode_id': periodeId},
      );

  Future<List<dynamic>> getBulletinsPublies(String eleveId) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/bulletins-publies',
      );

  Future<List<dynamic>> getParcours(String eleveId) =>
      client.getList('/api/parent-portail/enfants/$eleveId/parcours');

  // ══════════════════════════════════════════════════════════════
  //  DEVOIRS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getDevoirs(String eleveId, {String? statut}) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/devoirs',
        query: statut != null ? {'statut': statut} : null,
      );

  // ══════════════════════════════════════════════════════════════
  //  CONVOCATIONS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getConvocations({String? statut}) =>
      client.getList(
        '/api/parent-portail/convocations',
        query: statut != null ? {'statut': statut} : null,
      );

  Future<void> confirmerConvocation(String id, String reponse) =>
      client.postJson(
        '/api/parent-portail/convocations/$id/confirmer',
        body: {'reponse': reponse},
      );

  // ══════════════════════════════════════════════════════════════
  //  RÉUNIONS / ÉVÉNEMENTS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getReunions() =>
      client.getList('/api/parent-portail/reunions');

  Future<List<dynamic>> getEvenements() =>
      client.getList('/api/parent-portail/evenements');

  Future<void> autoriserEvenement(
    String evenementId,
    String eleveId,
    bool autorise,
  ) =>
      client.postJson(
        '/api/parent-portail/evenements/$evenementId/enfants/$eleveId/autoriser',
        body: {'autorise': autorise},
      );

  Future<Map<String, dynamic>> getAutorisation(
    String evenementId,
    String eleveId,
  ) =>
      client.getJson(
        '/api/parent-portail/evenements/$evenementId/enfants/$eleveId/autorisation',
      );

  // ══════════════════════════════════════════════════════════════
  //  SIGNATURES
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getSignaturesEnAttente() =>
      client.getList('/api/parent-portail/signatures-en-attente');

  Future<List<dynamic>> getToutesSignatures() =>
      client.getList('/api/parent-portail/signatures');

  Future<Map<String, dynamic>> signer(
    String signatureId, {
    required String signaturePngB64,
  }) =>
      client.postJson(
        '/api/parent-portail/signatures/$signatureId/signer',
        body: {'signature_png_b64': signaturePngB64},
      );
  // ══════════════════════════════════════════════════════════════
  //  FINANCES
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getSituationFinanciere(String eleveId) =>
      client.getJson('/api/parent-portail/enfants/$eleveId/finances');

  Future<List<dynamic>> getMouvementsCredit(String eleveId) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/finances/mouvements-credit',
      );

  Future<List<dynamic>> getHistoriquePaiements(String eleveId) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/finances/paiements',
      );

  Future<Map<String, dynamic>> declarerPaiement(
    String eleveId, {
    required double montantFcfa,
    required String modePaiement,
    required String datePaiement,
    String? referenceTransaction,
  }) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/finances/declarer-paiement',
        body: {
          'montant_fcfa': montantFcfa,
          'mode_paiement': modePaiement,
          'date_paiement': datePaiement,
          'reference_transaction': referenceTransaction,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  SERVICES SOUSCRITS / CANTINE / TRANSPORT
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getServicesSouscrits(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/services-souscrits',
      );

  Future<List<dynamic>> getMenuSemaine(
    String eleveId,
    String dateDebut,
    String dateFin,
  ) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/cantine/menu-semaine',
        query: {'date_debut': dateDebut, 'date_fin': dateFin},
      );

  Future<List<dynamic>> getTrajets(String eleveId, String dateTrajet) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/transport/trajets',
        query: {'date_trajet': dateTrajet},
      );

  // ══════════════════════════════════════════════════════════════
  //  SANTÉ / DISCIPLINE / BIBLIOTHÈQUE / ANNONCES
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getVisitesInfirmerie(String eleveId) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/visites-infirmerie',
      );

  Future<void> declarerProtocole(
    String eleveId, {
    required String condition,
    required String protocoleTexte,
    String? medicamentUrgence,
    String? localisationMedicament,
    String? medecinTraitantContact,
  }) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/protocole-urgence',
        body: {
          'condition': condition,
          'protocole_texte': protocoleTexte,
          'medicament_urgence': medicamentUrgence,
          'localisation_medicament': localisationMedicament,
          'medecin_traitant_contact': medecinTraitantContact,
        },
      );

  Future<List<dynamic>> getSanctions(String eleveId) =>
      client.getList('/api/parent-portail/enfants/$eleveId/sanctions');

  Future<List<dynamic>> getEmprunts(String eleveId) =>
      client.getList('/api/parent-portail/enfants/$eleveId/emprunts');

  Future<List<dynamic>> getAnnonces(String eleveId) =>
      client.getList('/api/parent-portail/enfants/$eleveId/annonces');

  // ══════════════════════════════════════════════════════════════
  //  MESSAGERIE
  // ══════════════════════════════════════════════════════════════

  Future<void> envoyerMessage({
    String? eleveId,
    required String sujet,
    required String contenu,
  }) =>
      client.postJson(
        '/api/parent-portail/messages',
        body: {
          'eleve_id': eleveId,
          'sujet': sujet,
          'contenu': contenu,
        },
      );

  Future<List<dynamic>> getMessages({bool? lu}) =>
      client.getList(
        '/api/parent-portail/messages',
        query: lu != null ? {'lu': lu} : null,
      );

  Future<void> marquerLu(String messageId) =>
      client.postJson('/api/parent-portail/messages/$messageId/marquer-lu');

  // ══════════════════════════════════════════════════════════════
  //  NOTIFICATIONS
  // ══════════════════════════════════════════════════════════════

  Future<List<dynamic>> getNotifications() =>
      client.getList('/api/parent-portail/notifications');

  // ══════════════════════════════════════════════════════════════
  //  EMPLOI DU TEMPS
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getEmploiDuTemps(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/emploi-du-temps',
      );

  // ══════════════════════════════════════════════════════════════
  //  FINANCES AVANCÉES (grille, par période, absences-retards)
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>?> getGrilleFrais(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/grille-frais',
      );

  Future<Map<String, dynamic>> getFinancesParPeriode(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/finances/par-periode',
      );

  Future<Map<String, dynamic>> getAbsencesRetards(
    String eleveId, {
    String? dateDebut,
    String? dateFin,
  }) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/absences-retards',
        query: {
          if (dateDebut != null) 'date_debut': dateDebut,
          if (dateFin != null) 'date_fin': dateFin,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  BULLETINS — navigation multi-dimensionnelle
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getBulletinsFiltres(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/bulletins-filtres',
      );

  Future<List<dynamic>> getBulletinsArchives(
    String eleveId, {
    String? anneeScolaireId,
    String? periodeId,
    String? classeId,
  }) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/bulletins-archives',
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
          if (classeId != null) 'classe_id': classeId,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  CONVOCATIONS — historique multi-dimensionnel
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getConvocationsFiltres() =>
      client.getJson('/api/parent-portail/convocations-filtres');

  Future<List<dynamic>> getConvocationsArchives({
    String? eleveId,
    String? anneeScolaireId,
    String? periodeId,
    String? statut,
  }) =>
      client.getList(
        '/api/parent-portail/convocations-archives',
        query: {
          if (eleveId != null) 'eleve_id': eleveId,
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
          if (statut != null) 'statut': statut,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  DEVOIRS — historique multi-dimensionnel
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getDevoirsFiltres(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/devoirs-filtres',
      );

  Future<List<dynamic>> getDevoirsArchives(
    String eleveId, {
    String? anneeScolaireId,
    String? periodeId,
    String? matiereId,
    String? statut,
  }) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/devoirs-archives',
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
          if (matiereId != null) 'matiere_id': matiereId,
          if (statut != null) 'statut': statut,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  ÉVÉNEMENTS — historique multi-dimensionnel
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getEvenementsFiltres() =>
      client.getJson('/api/parent-portail/evenements-filtres');

  Future<List<dynamic>> getEvenementsArchives({
    String? anneeScolaireId,
    String? periodeId,
    String? classeId,
    String? scope,
  }) =>
      client.getList(
        '/api/parent-portail/evenements-archives',
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
          if (classeId != null) 'classe_id': classeId,
          if (scope != null) 'scope': scope,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  NOTES — historique multi-dimensionnel + réactions
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getNotesFiltres(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/notes-filtres',
      );

  Future<List<dynamic>> getNotesArchives(
    String eleveId, {
    String? anneeScolaireId,
    String? periodeId,
    String? matiereId,
    String? enseignantId,
    String? statutReaction,
  }) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/notes-archives',
        query: {
          if (anneeScolaireId != null) 'annee_scolaire_id': anneeScolaireId,
          if (periodeId != null) 'periode_id': periodeId,
          if (matiereId != null) 'matiere_id': matiereId,
          if (enseignantId != null) 'enseignant_id': enseignantId,
          if (statutReaction != null) 'statut_reaction': statutReaction,
        },
      );

  Future<void> reagirNote(
    String noteId, {
    required String statut,
    String? motifContestation,
  }) =>
      client.postJson(
        '/api/parent-portail/notes/$noteId/reaction',
        body: {
          'statut': statut,
          if (motifContestation != null)
            'motif_contestation': motifContestation,
        },
      );

  // ══════════════════════════════════════════════════════════════
  //  NOTIFICATIONS — archivage, lecture, historique
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getNotifsFiltres() =>
      client.getJson('/api/parent-portail/notifications-filtres');

  Future<List<dynamic>> getNotifsArchives({
    String? typeNotification,
    String? statut,
    String? eleveId,
  }) =>
      client.getList(
        '/api/parent-portail/notifications-archives',
        query: {
          if (typeNotification != null) 'type_notification': typeNotification,
          if (statut != null) 'statut': statut,
          if (eleveId != null) 'eleve_id': eleveId,
        },
      );

  Future<void> marquerNotifLue(String id) =>
      client.postJson('/api/parent-portail/notifications/$id/marquer-lu');

  Future<void> marquerNotifNonLue(String id) =>
      client.postJson('/api/parent-portail/notifications/$id/marquer-non-lu');

  Future<void> archiverNotif(String id) =>
      client.postJson('/api/parent-portail/notifications/$id/archiver');

  Future<void> desarchiverNotif(String id) =>
      client.postJson('/api/parent-portail/notifications/$id/desarchiver');

  Future<void> marquerToutesLues() =>
      client.postJson('/api/parent-portail/notifications/marquer-tout-lu');

  Future<void> archiverToutesLues() =>
      client.postJson(
        '/api/parent-portail/notifications/archiver-tout-lus',
      );

  Future<Map<String, dynamic>> getEcheancesSelectionnables(String eleveId) =>
    client.getJson('/api/parent-portail/enfants/$eleveId/finances/echeances-selectionnables');

  Future<Map<String, dynamic>> declarerPaiementEcheances(String eleveId, {
    required List<String> echeanceIds, required String modePaiement,
    required String datePaiement, String? referenceTransaction,
  }) => client.postJson('/api/parent-portail/enfants/$eleveId/finances/declarer-paiement', body: {
    'echeance_ids': echeanceIds, 'mode_paiement': modePaiement, 'date_paiement': datePaiement,
    'reference_transaction': referenceTransaction,
  });



  // ── Messagerie par enseignant ──────────────────────────────────────

  Future<Map<String, dynamic>> getEnseignantsContactables(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/enseignants-contactables',
      );

  Future<List<dynamic>> getMessagesEnseignant(
    String eleveId,
    String employeId,
  ) =>
      client.getList(
        '/api/parent-portail/enfants/$eleveId/messages-enseignant/$employeId',
      );

  Future<Map<String, dynamic>> envoyerMessageEnseignant(
    String eleveId, {
    required String employeId,
    required String sujet,
    required String contenu,
    String? motifCategorie,
  }) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/messages-enseignant',
        body: {
          'employe_id': employeId,
          'sujet': sujet,
          'contenu': contenu,
          if (motifCategorie != null) 'motif_categorie': motifCategorie,
        },
      );

  Future<void> marquerLuEnseignant(String messageId) =>
      client.postJson(
        '/api/parent-portail/messages-enseignant/$messageId/marquer-lu',
      );

  Future<Map<String, dynamic>> getMotifsMessageEnseignant() =>
      client.getJson('/api/parent-portail/motifs-message-enseignant');

  // ══════════════════════════════════════════════════════════════
  //  RÉGLAGES — préférences, profil, enfants liés
  // ══════════════════════════════════════════════════════════════

    // ══════════════════════════════════════════════════════════════
  //  FEED UNIFIÉ — notifications + convocations + devoirs + paiements
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getFeedUnifieAll() =>
      client.getJson('/api/parent-portail/feed-unifie');

  Future<Map<String, dynamic>> getFeedUnifie(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/feed-unifie',
      );

  // ══════════════════════════════════════════════════════════════
  //  WIDGETS HOME — par enfant (prochain paiement, devoirs, etc.)
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getWidgetsHome(String eleveId) =>
      client.getJson(
        '/api/parent-portail/enfants/$eleveId/widgets-home',
      );

  // ══════════════════════════════════════════════════════════════
  //  FEED UNIFIÉ — actions (archive / marquer lu)
  // ══════════════════════════════════════════════════════════════

    // ══════════════════════════════════════════════════════════════
  //  WIDGETS PERSONNALISABLES
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> getWidgetsCatalogue() =>
      client.getJson('/api/parent-portail/widgets-catalogue');

  Future<List<dynamic>> getWidgetsConfig() =>
      client.getList('/api/parent-portail/widgets-config');

  Future<Map<String, dynamic>> getWidgetsData() =>
      client.getJson('/api/parent-portail/widgets-data');

  Future<void> updateWidgetsConfig(List<Map<String, dynamic>> widgets) =>
      client.putJson('/api/parent-portail/widgets-config', body: {
        'widgets': widgets,
      });

  Future<Map<String, dynamic>> ajouterWidget({
    required String widgetType,
    String? eleveId,
    String? taille,
  }) =>
      client.postJson('/api/parent-portail/widgets-config/ajouter', body: {
        'widget_type': widgetType,
        if (eleveId != null) 'eleve_id': eleveId,
        if (taille != null) 'taille': taille,
      });

  Future<void> supprimerWidget(String widgetId) =>
      client.deleteReq('/api/parent-portail/widgets-config/$widgetId');

  Future<void> archiverFeedItem(String itemId) =>
      client.postJson('/api/parent-portail/feed-unifie/$itemId/archiver');

  Future<void> marquerLuFeedItem(String itemId) =>
      client.postJson('/api/parent-portail/feed-unifie/$itemId/marquer-lu');


  Future<Map<String, dynamic>> getPreferences() =>
      client.getJson('/api/parent-portail/preferences');

  Future<Map<String, dynamic>> updatePreferences(
    Map<String, dynamic> data,
  ) =>
      client.putJson('/api/parent-portail/preferences', body: data);

  Future<Map<String, dynamic>> updateProfil({
    String? nom,
    String? prenom,
    String? email,
    String? telephoneSecondaire,
    String? adresse,
    String? profession,
  }) =>
      client.putJson(
        '/api/parent-portail/profil',
        body: {
          if (nom != null) 'nom': nom,
          if (prenom != null) 'prenom': prenom,
          if (email != null) 'email': email,
          if (telephoneSecondaire != null)
            'telephone_secondaire': telephoneSecondaire,
          if (adresse != null) 'adresse': adresse,
          if (profession != null) 'profession': profession,
        },
      );

  Future<List<dynamic>> getEnfantsLies() =>
      client.getList('/api/parent-portail/enfants-lies');

  Future<void> dissocierEnfant(String eleveId) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/dissocier',
      );

  Future<void> toggleAutorisationRecuperation(
    String eleveId,
    bool autorise,
  ) =>
      client.postJson(
        '/api/parent-portail/enfants/$eleveId/autorisation-recuperation',
        body: {'autorise_recuperation': autorise},
      );

  Future<Map<String, dynamic>> demanderSuppressionCompte() =>
      client.deleteJson('/api/parent-portail/session-compte');


    // ══════════════════════════════════════════════════════════════
  //  TÉLÉCHARGEMENT AUTHENTIFIÉ (Bearer)
  // ══════════════════════════════════════════════════════════════

  /// Télécharge un document enfant dans le dossier temporaire et
  /// retourne le chemin absolu du fichier. Dio pose le Bearer via
  /// l'interceptor — rien de manuel à faire ici.
  Future<String> downloadDocumentToTemp({
    required String eleveId,
    required String documentId,
    required String filename,
  }) async {
    final dir = await getTemporaryDirectory();
    final safeName = filename.replaceAll(RegExp(r'[^\w\.\-]'), '_');
    final path = '${dir.path}/$safeName';
    await client.download(
      ApiConfig.parentEnfantsDocumentDownload(eleveId, documentId),
      path,
    );
    return path;
  }

  /// Télécharge le PDF du bulletin dans le dossier temporaire.
  Future<String> downloadBulletinPdfToTemp({
    required String eleveId,
    required String bulletinId,
    required String filename,
  }) async {
    final dir = await getTemporaryDirectory();
    final safeName = filename.replaceAll(RegExp(r'[^\w\.\-]'), '_');
    final path = '${dir.path}/$safeName';
    await client.download(
      ApiConfig.parentBulletinPdf(eleveId, bulletinId),
      path,
    );
    return path;
  }


  Future<Map<String, dynamic>> getProgrammeParEnfant(String eleveId) =>
    client.getJson('/api/parent-portail/programme/par-enfant/$eleveId');


  

}