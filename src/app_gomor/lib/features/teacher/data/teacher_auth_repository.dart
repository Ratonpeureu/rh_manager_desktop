import 'dart:convert';
import '../../../core/network/dio_client.dart';
import '../../../core/storage/secure_storage_service.dart';

class TeacherAuthRepository {
  final DioClient globalClient;
  final DioClient scopedClient;

  TeacherAuthRepository({
    required this.globalClient,
    required this.scopedClient,
  });

  // ══════════════════════════════════════════════════════════════
  //  ÉTAPE 1 — Démarrer (email seul, ou + inscription)
  // ══════════════════════════════════════════════════════════════
  Future<Map<String, dynamic>> demarrer({
    required String email,
    String? telephone,
    String? nom,
    String? prenom,
  }) =>
      globalClient.postJson('/api/maitre-portail/auth/demarrer', body: {
        'email': email,
        if (telephone != null) 'telephone': telephone,
        if (nom != null) 'nom': nom,
        if (prenom != null) 'prenom': prenom,
      });

  // ══════════════════════════════════════════════════════════════
  //  ÉTAPE 2 — Vérifier OTP → stocke le token GLOBAL
  // ══════════════════════════════════════════════════════════════
  Future<String> verifierCode({
    required String email,
    required String code,
  }) async {
    final resp = await globalClient.postJson(
      '/api/maitre-portail/auth/verifier',
      body: {'email': email, 'code': code},
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance.saveToken(PortalType.teacherGlobal, token);
    return token;
  }

  // ══════════════════════════════════════════════════════════════
  //  ÉTAPE 3 — Lister les enveloppes activées
  // ══════════════════════════════════════════════════════════════
  Future<List<dynamic>> listerEtablissements() =>
      globalClient.getList('/api/maitre-portail/etablissements');

  // ══════════════════════════════════════════════════════════════
  //  ÉTAPE 4a — Activer une enveloppe (code admin)
  // ══════════════════════════════════════════════════════════════
  Future<Map<String, dynamic>> activerEtablissement(String code) =>
      globalClient.postJson(
        '/api/maitre-portail/etablissements/activer',
        body: {'code': code},
      );

  // ══════════════════════════════════════════════════════════════
  //  ÉTAPE 4b — Entrer dans un établissement → token SCOPÉ
  // ══════════════════════════════════════════════════════════════
  Future<String> entrerEtablissement({
    required String entrepriseId,
    required String entrepriseNom,
  }) async {
    final resp = await globalClient.postJson(
      '/api/maitre-portail/etablissements/$entrepriseId/entrer',
    );
    final token = resp['access_token'] as String;
    await SecureStorageService.instance.saveToken(PortalType.teacher, token);
    await SecureStorageService.instance.saveEntrepriseId(PortalType.teacher, entrepriseId);
    await SecureStorageService.instance.saveEntrepriseNom(entrepriseNom);
    return token;
  }

  /// Rafraîchit le profil depuis /me (appelé après entrerEtablissement).
  Future<void> refreshTeacherProfileFromApi() async {
    final me = await scopedClient.getJson('/api/maitre-portail/me');
    await SecureStorageService.instance.saveProfileJson(
      PortalType.teacher, jsonEncode(me),
    );
  }

  // ══════════════════════════════════════════════════════════════
  //  LOGOUT
  // ══════════════════════════════════════════════════════════════
  Future<void> quitterEtablissement() =>
      SecureStorageService.instance.clearPortal(PortalType.teacher);

  Future<void> logoutTeacher() =>
      SecureStorageService.instance.clearTeacherComplet();

  Future<Map<String, dynamic>?> cachedProfile(PortalType p) async {
    final json = await SecureStorageService.instance.readProfileJson(p);
    if (json == null) return null;
    return jsonDecode(json) as Map<String, dynamic>;
  }

  Future<bool> isLoggedIn(PortalType p) =>
      SecureStorageService.instance.hasToken(p);
}