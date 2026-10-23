import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Quatre espaces complètement séparés :
///   • parent (scoped)          → token avec entreprise_id
///   • parentGlobal             → token sans entreprise_id
///   • teacher (scoped)         → token enseignant scopé
///   • teacherGlobal            → token enseignant global (avant choix école)
enum PortalType { parent, parentGlobal, teacher, teacherGlobal }

class SecureStorageService {
  SecureStorageService._();
  static final SecureStorageService instance = SecureStorageService._();

  final _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
    iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock),
  );

  // ── Keys ──────────────────────────────────────────────────────
  String _tokenKey(PortalType p) => switch (p) {
        PortalType.parent => 'gomor_parent_scoped_token',
        PortalType.parentGlobal => 'gomor_parent_global_token',
        PortalType.teacher => 'gomor_teacher_token',
        PortalType.teacherGlobal => 'gomor_teacher_global_token',
      };

  String _entrepriseKey(PortalType p) => switch (p) {
        PortalType.parent => 'gomor_parent_entreprise_id',
        PortalType.parentGlobal => 'gomor_parent_global_entreprise',
        PortalType.teacher => 'gomor_teacher_entreprise',
        PortalType.teacherGlobal => 'gomor_teacher_global_entreprise',
      };

  String _profileKey(PortalType p) => switch (p) {
        PortalType.parent => 'gomor_parent_profile',
        PortalType.parentGlobal => 'gomor_parent_global_profile',
        PortalType.teacher => 'gomor_teacher_profile',
        PortalType.teacherGlobal => 'gomor_teacher_global_profile',
      };

  // ── Token ─────────────────────────────────────────────────────
  Future<void> saveToken(PortalType p, String token) =>
      _storage.write(key: _tokenKey(p), value: token);
  Future<String?> readToken(PortalType p) => _storage.read(key: _tokenKey(p));
  Future<void> deleteToken(PortalType p) => _storage.delete(key: _tokenKey(p));

  // ── Entreprise active ─────────────────────────────────────────
  Future<void> saveEntrepriseId(PortalType p, String id) =>
      _storage.write(key: _entrepriseKey(p), value: id);
  Future<String?> readEntrepriseId(PortalType p) =>
      _storage.read(key: _entrepriseKey(p));

  Future<void> saveEntrepriseNom(String nom) =>
      _storage.write(key: 'gomor_active_entreprise_nom', value: nom);
  Future<String?> readEntrepriseNom() =>
      _storage.read(key: 'gomor_active_entreprise_nom');

  // ── Profil caché ──────────────────────────────────────────────
  Future<void> saveProfileJson(PortalType p, String json) =>
      _storage.write(key: _profileKey(p), value: json);
  Future<String?> readProfileJson(PortalType p) =>
      _storage.read(key: _profileKey(p));

  // ── Reset ─────────────────────────────────────────────────────
  Future<void> clearPortal(PortalType p) async {
    await _storage.delete(key: _tokenKey(p));
    await _storage.delete(key: _entrepriseKey(p));
    await _storage.delete(key: _profileKey(p));
  }

  Future<void> clearParentComplet() async {
    await clearPortal(PortalType.parent);
    await clearPortal(PortalType.parentGlobal);
    await _storage.delete(key: 'gomor_active_entreprise_nom');
  }

  /// Vide TOUT ce qui concerne le portail enseignant (global + scoped).
  Future<void> clearTeacherComplet() async {
    await clearPortal(PortalType.teacher);
    await clearPortal(PortalType.teacherGlobal);
    await _storage.delete(key: 'gomor_active_entreprise_nom');
  }

  Future<bool> hasToken(PortalType p) async => (await readToken(p)) != null;
}