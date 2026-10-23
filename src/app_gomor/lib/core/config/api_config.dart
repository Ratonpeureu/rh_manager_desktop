class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://rhmanager.site',
  );

  // ══════════════════════════════════════════════════════════════
  //  PARENT — nouveau flow : email + OTP + enveloppe par établissement
  // ══════════════════════════════════════════════════════════════
  static const String parentAuthDemarrer = '/api/parent-portail/auth/demarrer';
  static const String parentAuthVerifier = '/api/parent-portail/auth/verifier';

  // Enveloppes (gestion des établissements activés)
  static const String parentEtablissements = '/api/parent-portail/etablissements';
  static const String parentEtablissementsActiver = '/api/parent-portail/etablissements/activer';
  static String parentEtablissementsEntrer(String entrepriseId) =>
      '/api/parent-portail/etablissements/$entrepriseId/entrer';

  // Bootstrap & référentiel (utilise le token SCOPÉ)
  static const String parentBootstrap = '/api/parent-portail/bootstrap';
  static const String parentMe = '/api/parent-portail/me';
  static const String parentEtablissement = '/api/parent-portail/etablissement';
  static const String parentAnnees = '/api/parent-portail/annees';
  static String parentAnneesPeriodes(String anneeId) =>
      '/api/parent-portail/annees/$anneeId/periodes';

  // ── TEACHER (inchangé) ─────────────────────────────────────────
  static const String teacherAuthLogin = '/api/maitre-portail/auth/login';
  static const String teacherAuthMoi = '/api/maitre-portail/auth/moi';

  // ── ENFANTS ────────────────────────────────────────────────────
  static const String parentEnfants = '/api/parent-portail/enfants';
  static const String parentEnfantsLier = '/api/parent-portail/enfants/lier';
  static const String parentEnfantsLies = '/api/parent-portail/enfants-lies';

  static String parentEnfantsClasseCourante(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/classe-courante';

  static String parentEnfantsEnseignants(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/enseignants';

  static String parentEnfantsFiche(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/fiche';

  static String parentEnfantsDissocier(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/dissocier';

  // ── DOCUMENTS / PHOTOS ─────────────────────────────────────────
  static String parentEnfantsDocuments(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/documents';

  static String parentEnfantsDocumentDownload(String eleveId, String docId) =>
      '/api/parent-portail/enfants/$eleveId/documents/$docId/download';

  static String parentEnfantsPhotosClasse(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/photos-classe';

  static String parentEnfantsPhotosParPeriode(String eleveId) =>
      '/api/parent-portail/enfants/$eleveId/photos-classe/par-periode';

  // ── TIME OUTS ──────────────────────────────────────────────────
  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 20);
  static String parentBulletinPdf(String eleveId, String bulletinId) =>
      '/api/parent-portail/enfants/$eleveId/bulletins/$bulletinId/pdf';
}







