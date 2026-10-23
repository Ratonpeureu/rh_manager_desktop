import 'dart:convert';
import '../../../core/config/api_config.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/storage/secure_storage_service.dart';

class AuthRepository {
  final DioClient parentScopedClient;
  final DioClient parentGlobalClient;
  final DioClient teacherClient;
  final DioClient teacherGlobalClient;

  AuthRepository({
    required this.parentScopedClient,
    required this.parentGlobalClient,
    required this.teacherClient,
    required this.teacherGlobalClient,  
  });

  // ══════════════════════════════════════════════════════════════
  //  PARENT — ÉTAPE 1 : démarrer (email seul, ou + inscription)
  // ══════════════════════════════════════════════════════════════
  /// Retourne : { "mode": "inscription" | "connexion", "message": "..." }
  Future<Map<String, dynamic>> demarrer({
    required String email,
    String? telephone,
    String? nom,
    String? prenom,
  }) =>
      parentGlobalClient.postJson(ApiConfig.parentAuthDemarrer, body: {
        'email': email,
        if (telephone != null) 'telephone': telephone,
        if (nom != null) 'nom': nom,
        if (prenom != null) 'prenom': prenom,
      });

  // ══════════════════════════════════════════════════════════════
  //  PARENT — ÉTAPE 2 : vérifier OTP → stocke le token GLOBAL
  // ══════════════════════════════════════════════════════════════
  Future<String> verifierCode({required String email, required String code}) async {
    final resp = await parentGlobalClient.postJson(
      ApiConfig.parentAuthVerifier,
      body: {'email': email, 'code': code},
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance.saveToken(PortalType.parentGlobal, token);
    return token;
  }

  // ══════════════════════════════════════════════════════════════
  //  PARENT — ÉTAPE 3 : lister les enveloppes activées
  // ══════════════════════════════════════════════════════════════
  Future<List<dynamic>> listerEtablissements() =>
      parentGlobalClient.getList(ApiConfig.parentEtablissements);

  // ══════════════════════════════════════════════════════════════
  //  PARENT — ÉTAPE 4a : activer une enveloppe (code parent)
  // ══════════════════════════════════════════════════════════════
  Future<Map<String, dynamic>> activerEtablissement(String code) =>
      parentGlobalClient.postJson(
        ApiConfig.parentEtablissementsActiver,
        body: {'code': code},
      );

  // ══════════════════════════════════════════════════════════════
  //  PARENT — ÉTAPE 4b : entrer dans un établissement → token SCOPÉ
  // ══════════════════════════════════════════════════════════════
  /// Retourne le token scopé. Le nom de l'établissement est aussi
  /// sauvegardé pour l'affichage (header, etc.).
  Future<String> entrerEtablissement({
    required String entrepriseId,
    required String entrepriseNom,
  }) async {
    final resp = await parentGlobalClient.postJson(
      ApiConfig.parentEtablissementsEntrer(entrepriseId),
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance.saveToken(PortalType.parent, token);
    await SecureStorageService.instance.saveEntrepriseId(PortalType.parent, entrepriseId);
    await SecureStorageService.instance.saveEntrepriseNom(entrepriseNom);
    return token;
  }

  /// Rafraîchit le profil parent depuis le bootstrap (appelé après
  /// entrerEtablissement, et après édition du profil).
  Future<void> refreshParentProfileFromApi() async {
    final me = await parentScopedClient.getJson(ApiConfig.parentMe);
    final parentInfo = me['parent'] as Map<String, dynamic>? ?? {};
    await SecureStorageService.instance.saveProfileJson(
      PortalType.parent,
      jsonEncode(parentInfo),
    );
    final etab = me['etablissement'] as Map<String, dynamic>?;
    if (etab?['nom'] != null) {
      await SecureStorageService.instance.saveEntrepriseNom(etab!['nom'] as String);
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PARENT — LOGOUT
  // ══════════════════════════════════════════════════════════════
  /// Sortir de l'établissement courant (garde le token global).
  /// Utilisé quand le parent veut changer d'établissement.
  Future<void> quitterEtablissement() =>
      SecureStorageService.instance.clearPortal(PortalType.parent);

  /// Logout complet (déconnexion totale du compte).
  Future<void> logoutParent() =>
      SecureStorageService.instance.clearParentComplet();

  Future<Map<String, dynamic>?> cachedProfile(PortalType portal) async {
    final json = await SecureStorageService.instance.readProfileJson(portal);
    if (json == null) return null;
    return jsonDecode(json) as Map<String, dynamic>;
  }

  Future<bool> isLoggedIn(PortalType portal) =>
      SecureStorageService.instance.hasToken(portal);

  // ══════════════════════════════════════════════════════════════
  //  TEACHER (inchangé)
  // ══════════════════════════════════════════════════════════════
  Future<void> teacherLogin({
    required String entrepriseId,
    required String employeId,
    required String password,
  }) async {
    final resp = await teacherClient.postJson(ApiConfig.teacherAuthLogin, body: {
      'entreprise_id': entrepriseId,
      'employe_id': employeId,
      'password': password,
    });
    final token = resp['access_token'] as String;
    await SecureStorageService.instance.saveToken(PortalType.teacher, token);
    await SecureStorageService.instance.saveEntrepriseId(PortalType.teacher, entrepriseId);
    final me = await teacherClient.getJson(ApiConfig.teacherAuthMoi);
    await SecureStorageService.instance.saveProfileJson(
      PortalType.teacher, jsonEncode(me),
    );
  }

  Future<void> logoutTeacher() =>
      SecureStorageService.instance.clearPortal(PortalType.teacher);


  // ══════════════════════════════════════════════════════════════
  //  TEACHER — flow OTP par email
  // ══════════════════════════════════════════════════════════════

  Future<Map<String, dynamic>> teacherDemarrer({
    required String email,
    String? telephone,
    String? nom,
    String? prenom,
  }) =>
      teacherGlobalClient.postJson(
        '/api/maitre-portail/auth/demarrer',
        body: {
          'email': email,
          if (telephone != null) 'telephone': telephone,
          if (nom != null) 'nom': nom,
          if (prenom != null) 'prenom': prenom,
        },
      );

  Future<String> teacherVerifierCode({
    required String email,
    required String code,
  }) async {
    final resp = await teacherGlobalClient.postJson(
      '/api/maitre-portail/auth/verifier',
      body: {'email': email, 'code': code},
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance
        .saveToken(PortalType.teacherGlobal, token);
    return token;
  }

  Future<List<dynamic>> teacherListerEtablissements() =>
      teacherGlobalClient.getList('/api/maitre-portail/etablissements');

  Future<Map<String, dynamic>> teacherActiverEtablissement(String code) =>
      teacherGlobalClient.postJson(
        '/api/maitre-portail/etablissements/activer',
        body: {'code': code},
      );

  Future<String> teacherEntrerEtablissement({
    required String entrepriseId,
    required String entrepriseNom,
  }) async {
    final resp = await teacherGlobalClient.postJson(
      '/api/maitre-portail/etablissements/$entrepriseId/entrer',
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance
        .saveToken(PortalType.teacher, token);
    await SecureStorageService.instance
        .saveEntrepriseId(PortalType.teacher, entrepriseId);
    await SecureStorageService.instance.saveEntrepriseNom(entrepriseNom);
    return token;
  }

  Future<void> teacherRefreshProfileFromApi() async {
    final me = await teacherClient.getJson('/api/maitre-portail/me');
    await SecureStorageService.instance
        .saveProfileJson(PortalType.teacher, jsonEncode(me));
  }

  Future<void> teacherQuitterEtablissement() =>
      SecureStorageService.instance.clearPortal(PortalType.teacher);

  Future<void> teacherLogout() =>
      SecureStorageService.instance.clearTeacherComplet();
}