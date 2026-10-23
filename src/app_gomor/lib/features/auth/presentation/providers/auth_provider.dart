import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/storage/secure_storage_service.dart';
import '../../data/auth_repository.dart';
import '../../../../core/notifications/push_service.dart';

// ── Providers Dio ────────────────────────────────────────────────
final Provider<DioClient> parentDioProvider = Provider<DioClient>((ref) {
  final c = DioClient(PortalType.parent);
  c.onUnauthorized = () async =>
      ref.read(authProvider.notifier).onScopedExpired();
  return c;
});

final Provider<DioClient> parentGlobalDioProvider =
    Provider<DioClient>((ref) {
  final c = DioClient(PortalType.parentGlobal);
  c.onUnauthorized = () async =>
      ref.read(authProvider.notifier).onGlobalExpired();
  return c;
});

final Provider<DioClient> teacherDioProvider = Provider<DioClient>((ref) {
  final c = DioClient(PortalType.teacher);
  c.onUnauthorized = () async =>
      ref.read(authProvider.notifier).onTeacherScopedExpired();
  return c;
});

final Provider<DioClient> teacherGlobalDioProvider =
    Provider<DioClient>((ref) {
  final c = DioClient(PortalType.teacherGlobal);
  c.onUnauthorized = () async =>
      ref.read(authProvider.notifier).onTeacherGlobalExpired();
  return c;
});

final Provider<AuthRepository> authRepositoryProvider =
    Provider<AuthRepository>((ref) {
  return AuthRepository(
    parentScopedClient: ref.read(parentDioProvider),
    parentGlobalClient: ref.read(parentGlobalDioProvider),
    teacherClient: ref.read(teacherDioProvider),
    teacherGlobalClient: ref.read(teacherGlobalDioProvider),
  );
});

// ═══════════════════════════════════════════════════════════════════
//  PHASES
// ═══════════════════════════════════════════════════════════════════
enum ParentPhase { unknown, unauthenticated, awaitingEstablishment, ready }

enum TeacherPhase {
  unknown,
  unauthenticated,
  awaitingEstablishment, // token global OK, aucune école choisie
  ready,                 // token scopé présent
}

class AuthState {
  final ParentPhase parentPhase;
  final TeacherPhase teacherPhase;
  final Map<String, dynamic>? parentProfile;
  final Map<String, dynamic>? teacherProfile;
  final String? entrepriseActiveId;
  final String? entrepriseActiveNom;

  const AuthState({
    this.parentPhase = ParentPhase.unknown,
    this.teacherPhase = TeacherPhase.unknown,
    this.parentProfile,
    this.teacherProfile,
    this.entrepriseActiveId,
    this.entrepriseActiveNom,
  });

  AuthState copyWith({
    ParentPhase? parentPhase,
    TeacherPhase? teacherPhase,
    Map<String, dynamic>? parentProfile,
    Map<String, dynamic>? teacherProfile,
    String? entrepriseActiveId,
    String? entrepriseActiveNom,
    bool clearParentProfile = false,
    bool clearTeacherProfile = false,
    bool clearEntrepriseActive = false,
  }) =>
      AuthState(
        parentPhase: parentPhase ?? this.parentPhase,
        teacherPhase: teacherPhase ?? this.teacherPhase,
        parentProfile:
            clearParentProfile ? null : (parentProfile ?? this.parentProfile),
        teacherProfile:
            clearTeacherProfile ? null : (teacherProfile ?? this.teacherProfile),
        entrepriseActiveId: clearEntrepriseActive
            ? null
            : (entrepriseActiveId ?? this.entrepriseActiveId),
        entrepriseActiveNom: clearEntrepriseActive
            ? null
            : (entrepriseActiveNom ?? this.entrepriseActiveNom),
      );
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository repo;

  AuthNotifier(this.repo) : super(const AuthState()) {
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final hasGlobal = await repo.isLoggedIn(PortalType.parentGlobal);
    final hasScoped = await repo.isLoggedIn(PortalType.parent);

    ParentPhase parentPhase;
    if (hasScoped) {
      parentPhase = ParentPhase.ready;
    } else if (hasGlobal) {
      parentPhase = ParentPhase.awaitingEstablishment;
    } else {
      parentPhase = ParentPhase.unauthenticated;
    }

    final hasTeacherGlobal = await repo.isLoggedIn(PortalType.teacherGlobal);
    final hasTeacherScoped = await repo.isLoggedIn(PortalType.teacher);

    TeacherPhase teacherPhase;
    if (hasTeacherScoped) {
      teacherPhase = TeacherPhase.ready;
    } else if (hasTeacherGlobal) {
      teacherPhase = TeacherPhase.awaitingEstablishment;
    } else {
      teacherPhase = TeacherPhase.unauthenticated;
    }

    final entrepriseId =
        await SecureStorageService.instance.readEntrepriseId(PortalType.parent);
    final entrepriseNom =
        await SecureStorageService.instance.readEntrepriseNom();

    state = state.copyWith(
      parentPhase: parentPhase,
      teacherPhase: teacherPhase,
      parentProfile: hasScoped ? await repo.cachedProfile(PortalType.parent) : null,
      teacherProfile: hasTeacherScoped
          ? await repo.cachedProfile(PortalType.teacher)
          : null,
      entrepriseActiveId: entrepriseId,
      entrepriseActiveNom: entrepriseNom,
    );
  }

  // ══════════════════════════════════════════════════════════════
  //  401 SCOPÉ — parent
  // ══════════════════════════════════════════════════════════════
  Future<bool> onScopedExpired() async {
    final hasGlobal = await repo.isLoggedIn(PortalType.parentGlobal);
    if (!hasGlobal) {
      state = state.copyWith(
        parentPhase: ParentPhase.unauthenticated,
        clearParentProfile: true,
        clearEntrepriseActive: true,
      );
      return false;
    }
    final entrepriseId = state.entrepriseActiveId;
    if (entrepriseId == null) {
      state = state.copyWith(
        parentPhase: ParentPhase.awaitingEstablishment,
        clearParentProfile: true,
        clearEntrepriseActive: true,
      );
      return false;
    }
    try {
      await repo.entrerEtablissement(
        entrepriseId: entrepriseId,
        entrepriseNom: state.entrepriseActiveNom ?? 'Établissement',
      );
      return true;
    } catch (_) {
      state = state.copyWith(
        parentPhase: ParentPhase.awaitingEstablishment,
        clearParentProfile: true,
        clearEntrepriseActive: true,
      );
      return false;
    }
  }

  Future<bool> onGlobalExpired() async {
    state = state.copyWith(
      parentPhase: ParentPhase.unauthenticated,
      clearParentProfile: true,
      clearEntrepriseActive: true,
    );
    return false;
  }

  // ══════════════════════════════════════════════════════════════
  //  401 SCOPÉ — teacher
  // ══════════════════════════════════════════════════════════════
  Future<bool> onTeacherScopedExpired() async {
    final hasGlobal = await repo.isLoggedIn(PortalType.teacherGlobal);
    if (!hasGlobal) {
      state = state.copyWith(
        teacherPhase: TeacherPhase.unauthenticated,
        clearTeacherProfile: true,
        clearEntrepriseActive: true,
      );
      return false;
    }
    // Pas d'auto-renouvellement côté teacher : on redirige vers le picker
    state = state.copyWith(
      teacherPhase: TeacherPhase.awaitingEstablishment,
      clearTeacherProfile: true,
      clearEntrepriseActive: true,
    );
    return false;
  }

  Future<bool> onTeacherGlobalExpired() async {
    state = state.copyWith(
      teacherPhase: TeacherPhase.unauthenticated,
      clearTeacherProfile: true,
      clearEntrepriseActive: true,
    );
    return false;
  }

  // ══════════════════════════════════════════════════════════════
  //  PARENT — flow OTP
  // ══════════════════════════════════════════════════════════════
  Future<Map<String, dynamic>> demarrer({
    required String email,
    String? telephone,
    String? nom,
    String? prenom,
  }) =>
      repo.demarrer(email: email, telephone: telephone, nom: nom, prenom: prenom);

  Future<void> verifierCode({required String email, required String code}) async {
    await repo.verifierCode(email: email, code: code);
    state = state.copyWith(parentPhase: ParentPhase.awaitingEstablishment);
  }

  Future<void> entrerEtablissement({
    required String entrepriseId,
    required String entrepriseNom,
  }) async {
    await repo.entrerEtablissement(
      entrepriseId: entrepriseId,
      entrepriseNom: entrepriseNom,
    );
    try {
      await repo.refreshParentProfileFromApi();
    } catch (_) {
      await repo.quitterEtablissement();
      state = state.copyWith(
        parentPhase: ParentPhase.awaitingEstablishment,
        clearParentProfile: true,
        clearEntrepriseActive: true,
      );
      rethrow;
    }
    state = state.copyWith(
      parentPhase: ParentPhase.ready,
      parentProfile: await repo.cachedProfile(PortalType.parent),
      entrepriseActiveId: entrepriseId,
      entrepriseActiveNom: entrepriseNom,
    );
    PushService.instance.syncFor(PortalType.parent);
  }

  Future<void> quitterEtablissement() async {
    await repo.quitterEtablissement();
    state = state.copyWith(
      parentPhase: ParentPhase.awaitingEstablishment,
      clearParentProfile: true,
      clearEntrepriseActive: true,
    );
  }

  Future<void> logoutParent() async {
    await PushService.instance.unregister();
    await repo.logoutParent();
    state = state.copyWith(
      parentPhase: ParentPhase.unauthenticated,
      clearParentProfile: true,
      clearEntrepriseActive: true,
    );
  }

  Future<void> refreshParentProfile() async {
    try {
      await repo.refreshParentProfileFromApi();
      final fresh = await repo.cachedProfile(PortalType.parent);
      if (fresh != null) {
        state = state.copyWith(parentProfile: fresh);
      }
    } catch (_) {}
  }

  // ══════════════════════════════════════════════════════════════
  //  TEACHER — flow OTP
  // ══════════════════════════════════════════════════════════════
  Future<Map<String, dynamic>> teacherDemarrer({
    required String email,
    String? telephone,
    String? nom,
    String? prenom,
  }) =>
      repo.teacherDemarrer(
        email: email,
        telephone: telephone,
        nom: nom,
        prenom: prenom,
      );

  Future<void> teacherVerifierCode({
    required String email,
    required String code,
  }) async {
    await repo.teacherVerifierCode(email: email, code: code);
    state = state.copyWith(
      teacherPhase: TeacherPhase.awaitingEstablishment,
    );
  }

  Future<void> teacherEntrerEtablissement({
    required String entrepriseId,
    required String entrepriseNom,
  }) async {
    await repo.teacherEntrerEtablissement(
      entrepriseId: entrepriseId,
      entrepriseNom: entrepriseNom,
    );
    try {
      await repo.teacherRefreshProfileFromApi();
    } catch (_) {
      await repo.teacherQuitterEtablissement();
      state = state.copyWith(
        teacherPhase: TeacherPhase.awaitingEstablishment,
        clearTeacherProfile: true,
        clearEntrepriseActive: true,
      );
      rethrow;
    }
    state = state.copyWith(
      teacherPhase: TeacherPhase.ready,
      teacherProfile: await repo.cachedProfile(PortalType.teacher),
      entrepriseActiveId: entrepriseId,
      entrepriseActiveNom: entrepriseNom,
    );
    PushService.instance.syncFor(PortalType.teacher);
  }

  Future<void> teacherQuitterEtablissement() async {
    await PushService.instance.unregister(portal: PortalType.teacher); 
    await repo.teacherQuitterEtablissement();
    state = state.copyWith(
      teacherPhase: TeacherPhase.awaitingEstablishment,
      clearTeacherProfile: true,
      clearEntrepriseActive: true,
    );
  }

  Future<void> logoutTeacher() async {
    await PushService.instance.unregister(portal: PortalType.teacher);
    await repo.teacherLogout();
    state = state.copyWith(
      teacherPhase: TeacherPhase.unauthenticated,
      clearTeacherProfile: true,
      clearEntrepriseActive: true,
    );
  }

  Future<void> refreshTeacherProfile() async {
    try {
      await repo.teacherRefreshProfileFromApi();
      final fresh = await repo.cachedProfile(PortalType.teacher);
      if (fresh != null) {
        state = state.copyWith(teacherProfile: fresh);
      }
    } catch (_) {}
  }
}

final StateNotifierProvider<AuthNotifier, AuthState> authProvider =
    StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(ref.read(authRepositoryProvider));
});




