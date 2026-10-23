// lib/features/parent/presentation/screens/settings_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:permission_handler/permission_handler.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../providers/parent_providers.dart';
import '../../../../core/notifications/push_service.dart';
import '../../../../core/widgets/gomor_widgets.dart';
// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN RÉGLAGES — refonte complète, sans features fictives
//
//  ▸ Notifications système : demande la VRAIE permission OS via
//    permission_handler. Sans cette permission accordée, aucune
//    bannière ne peut s'afficher sur le téléphone.
//
//  ▸ Fix rebuild : l'état des préférences est maintenu en local
//    (_prefs) pour éviter que tout le screen clignote quand on
//    toggle un switch.
//
//  ▸ Pour la livraison PUSH (bannières quand l'app est fermée) :
//    il faut en plus un service FCM / Supabase. Instructions en
//    bas du fichier.
// ═══════════════════════════════════════════════════════════════════

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  // ── Préférences en local (fix du rebuild clignotant) ──
  Map<String, dynamic>? _prefs;
  final Set<String> _busyKeys = {};

  bool _loadingProfil = false;

  // ── Permission OS ──
  PermissionStatus? _notifPerm;
  bool _notifBusy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _refreshNotificationPermission();
    });
  }

  // ═══════════════════════════════════════════════════════════
  //  Helpers
  // ═══════════════════════════════════════════════════════════
  void _toast(String msg, {bool error = false}) {
    if (!mounted) return;
    showGomorSnack(context, msg, error: error);
  }

  // ═══════════════════════════════════════════════════════════
  //  NOTIFICATIONS SYSTÈME — permission réelle OS
  // ═══════════════════════════════════════════════════════════
  Future<void> _refreshNotificationPermission() async {
    try {
      final s = await Permission.notification.status;
      if (mounted) setState(() => _notifPerm = s);
    } catch (_) {
      // permission_handler peut throw sur certains devices
      if (mounted) setState(() => _notifPerm = PermissionStatus.denied);
    }
  }

  Future<void> _demanderPermissionNotif() async {
    setState(() => _notifBusy = true);
    try {
      final s = await Permission.notification.request();
      if (!mounted) return;
      setState(() => _notifPerm = s);

      if (s.isGranted) {
        // TODO : ici, tu dois enregistrer le token FCM/Supabase côté backend
        //        pour que les vraies pushes arrivent.
        _toast('Notifications activées ✓');
      } else if (s.isPermanentlyDenied) {
        _toast('Refusées — ouvrez les paramètres système', error: true);
      } else {
        _toast('Permission non accordée', error: true);
      }
    } catch (e) {
      _toast(e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _notifBusy = false);
    }
  }

  Future<void> _ouvrirParametresSysteme() async {
    try {
      await openAppSettings();
      // au retour, on rafraîchit le statut
      Future.delayed(const Duration(milliseconds: 800), () {
        if (mounted) _refreshNotificationPermission();
      });
    } catch (e) {
      _toast(e.toString(), error: true);
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  PROFIL — édition
  // ═══════════════════════════════════════════════════════════
  Future<void> _openEditProfil() async {
    final profile = ref.read(authProvider).parentProfile ?? {};
    final nomCtrl = TextEditingController(text: profile['nom'] ?? '');
    final prenomCtrl = TextEditingController(text: profile['prenom'] ?? '');
    final emailCtrl = TextEditingController(text: profile['email'] ?? '');
    final profCtrl = TextEditingController(text: profile['profession'] ?? '');

    final ok = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(ctx).viewInsets.bottom,
        ),
        child: DraggableScrollableSheet(
          initialChildSize: 0.7,
          maxChildSize: 0.95,
          minChildSize: 0.5,
          expand: false,
          builder: (_, scrollCtrl) => Column(
            children: [
              const _SheetHandle(),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 20),
                child: Text(
                  'Modifier mes informations',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: ListView(
                  controller: scrollCtrl,
                  padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                  children: [
                    const _FieldLabel(label: 'Prénom'),
                    TextField(controller: prenomCtrl),
                    const SizedBox(height: 14),
                    const _FieldLabel(label: 'Nom'),
                    TextField(controller: nomCtrl),
                    const SizedBox(height: 14),
                    const _FieldLabel(label: 'Email'),
                    TextField(
                      controller: emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 14),
                    const _FieldLabel(label: 'Profession (optionnel)'),
                    TextField(controller: profCtrl),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        icon: const Icon(Icons.check_rounded, size: 18),
                        label: const Text('Enregistrer'),
                        onPressed: () => Navigator.pop(ctx, true),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );

    if (ok != true) return;
    setState(() => _loadingProfil = true);
    try {
      await ref.read(parentRepositoryProvider).updateProfil(
            nom: nomCtrl.text.trim(),
            prenom: prenomCtrl.text.trim(),
            email: emailCtrl.text.trim(),
            profession: profCtrl.text.trim(),
          );
      await ref.read(authProvider.notifier).refreshParentProfile();
      _toast('Informations mises à jour');
    } catch (e) {
      _toast(e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _loadingProfil = false);
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  PRÉFÉRENCES — update SANS rebuild global
  // ═══════════════════════════════════════════════════════════
  Future<void> _updatePref(String key, dynamic value) async {
    // Optimistic : on met à jour en local immédiatement → seul CE
    // switch rebuild, pas tout le screen.
    setState(() {
      _prefs ??= {};
      _prefs![key] = value;
      _busyKeys.add(key);
    });

    try {
      await ref
          .read(parentRepositoryProvider)
          .updatePreferences({key: value});
    } catch (e) {
      // Rollback
      if (mounted) {
        setState(() {
          _prefs![key] = !(value is bool) || value == false;
        });
      }
      _toast(e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _busyKeys.remove(key));
    }
  }

  bool _isBusy(String k) => _busyKeys.contains(k);

  // ═══════════════════════════════════════════════════════════
  //  ENFANTS — actions
  // ═══════════════════════════════════════════════════════════
  Future<void> _dissocierEnfant(String eleveId, String nom) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: Text('Dissocier $nom ?'),
        content: const Text(
          'Vous ne verrez plus les informations de cet enfant. '
          'Vous pourrez toujours le rattacher avec son code d\'accès.',
          style: TextStyle(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Dissocier'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(parentRepositoryProvider).dissocierEnfant(eleveId);
      ref.invalidate(enfantsLiesProvider);
      ref.invalidate(mesEnfantsProvider);
      _toast('$nom dissocié(e)');
    } catch (e) {
      _toast(e.toString(), error: true);
    }
  }

  Future<void> _toggleRecuperation(String eleveId, bool current) async {
    try {
      await ref
          .read(parentRepositoryProvider)
          .toggleAutorisationRecuperation(eleveId, !current);
      ref.invalidate(enfantsLiesProvider);
      _toast(!current ? 'Récupération autorisée' : 'Récupération désactivée');
    } catch (e) {
      _toast(e.toString(), error: true);
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  RGPD
  // ═══════════════════════════════════════════════════════════
  Future<void> _demanderSuppression() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
        title: const Text('Supprimer mon compte ?'),
        content: const Text(
          'Votre accès au portail sera désactivé. L\'établissement sera '
          'notifié et vous contactera sous 72h pour finaliser la procédure.',
          style: TextStyle(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Confirmer'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(parentRepositoryProvider).demanderSuppressionCompte();
      await PushService.instance.unregister();
      _toast('Demande enregistrée');
    } catch (e) {
      _toast(e.toString(), error: true);
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  BUILD
  // ═══════════════════════════════════════════════════════════
  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(authProvider).parentProfile ?? const {};
    final prefAsync = ref.watch(preferencesParentProvider);
    final enfantsAsync = ref.watch(enfantsLiesProvider);
    final etabsAsync = ref.watch(parentEtablissementsProvider);
    final auth = ref.watch(authProvider);

    // Sync initiale prefs → local
    prefAsync.whenData((data) => _prefs ??= Map.from(data));

    return Scaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          // ── HEADER ─────────────────────────────────────
          SliverAppBar(
            pinned: true,
            expandedHeight: 90,
            backgroundColor: AppColors.background,
            surfaceTintColor: Colors.transparent,
            elevation: 0,
            flexibleSpace: const FlexibleSpaceBar(
              titlePadding: EdgeInsets.fromLTRB(20, 0, 16, 14),
              title: Text(
                'Réglages',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.4,
                ),
              ),
            ),
          ),

          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // ═════════════════════════════════════════
                //  1. HERO PROFIL
                // ═════════════════════════════════════════
                _ProfileHero(
                  profile: profile,
                  loading: _loadingProfil,
                  onEdit: _openEditProfil,
                ),

                // ═════════════════════════════════════════
                //  2. MES ÉTABLISSEMENTS
                // ═════════════════════════════════════════
                const _SectionLabel(
                  icon: Icons.school_rounded,
                  label: 'Mes établissements',
                  accent: AppColors.parentPrimary,
                ),
                etabsAsync.when(
                  loading: () => const _SectionLoadingCard(),
                  error: (e, _) => _SectionErrorCard(
                    message: e.toString(),
                    onRetry: () =>
                        ref.invalidate(parentEtablissementsProvider),
                  ),
                  data: (list) => _EtablissementsSection(
                    etabs: list.cast<Map<String, dynamic>>(),
                    activeId: auth.entrepriseActiveId,
                    onAdd: () => context.push('/parent/connect-ecole'),
                  ),
                ),

                // ═════════════════════════════════════════
                //  3. MES ENFANTS
                // ═════════════════════════════════════════
                const _SectionLabel(
                  icon: Icons.child_care_rounded,
                  label: 'Mes enfants',
                  accent: AppColors.accentTeal,
                ),
                enfantsAsync.when(
                  loading: () => const _SectionLoadingCard(),
                  error: (e, _) => _SectionErrorCard(
                    message: e.toString(),
                    onRetry: () => ref.invalidate(enfantsLiesProvider),
                  ),
                  data: (list) => _EnfantsSection(
                    enfants: list,
                    onDissocier: _dissocierEnfant,
                    onToggleRecuperation: _toggleRecuperation,
                    onLinkNew: () => context.push('/parent/link-child'),
                  ),
                ),

                // ═════════════════════════════════════════
                //  4. NOTIFICATIONS SYSTÈME (permission OS)
                // ═════════════════════════════════════════
                const _SectionLabel(
                  icon: Icons.notifications_active_rounded,
                  label: 'Notifications système',
                  accent: AppColors.accentOrange,
                ),
                _NotificationPermissionCard(
                  status: _notifPerm,
                  busy: _notifBusy,
                  onRequest: _demanderPermissionNotif,
                  onOpenSettings: _ouvrirParametresSysteme,
                ),

                // ═════════════════════════════════════════
                //  5. PRÉFÉRENCES DE NOTIFICATION (backend)
                // ═════════════════════════════════════════
                const _SectionLabel(
                  icon: Icons.tune_rounded,
                  label: 'Préférences de notification',
                  accent: AppColors.parentPrimary,
                ),
                if (_prefs == null)
                  const _SectionLoadingCard()
                else
                  _NotificationsSection(
                    pref: _prefs!,
                    isBusy: _isBusy,
                    onUpdate: _updatePref,
                  ),

                // ═════════════════════════════════════════
                //  6. COMPTE
                // ═════════════════════════════════════════
                const _SectionLabel(
                  icon: Icons.person_outline_rounded,
                  label: 'Compte',
                  accent: AppColors.accentNavy,
                ),
                _CompteSection(
                  onLogout: () async {
                    await ref.read(authProvider.notifier).logoutParent();
                    if (context.mounted) context.go('/');
                  },
                  onSuppression: _demanderSuppression,
                ),

                const SizedBox(height: 32),
                const _AppVersionFooter(),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  NOTIFICATION PERMISSION CARD — permission OS réelle
// ═══════════════════════════════════════════════════════════════════

class _NotificationPermissionCard extends StatelessWidget {
  final PermissionStatus? status;
  final bool busy;
  final VoidCallback onRequest;
  final VoidCallback onOpenSettings;

  const _NotificationPermissionCard({
    required this.status,
    required this.busy,
    required this.onRequest,
    required this.onOpenSettings,
  });

  @override
  Widget build(BuildContext context) {
    final granted = status?.isGranted == true;
    final permanentlyDenied = status?.isPermanentlyDenied == true;
    final denied = status?.isDenied == true || status?.isRestricted == true;

    final Color accent = granted
        ? AppColors.success
        : permanentlyDenied
            ? AppColors.danger
            : AppColors.accentOrange;

    final String label = status == null
        ? 'Vérification…'
        : granted
            ? 'Autorisées'
            : permanentlyDenied
                ? 'Refusées définitivement'
                : denied
                    ? 'Non demandées'
                    : 'Limitées';

    final String description = status == null
        ? 'Vérification du statut…'
        : granted
            ? 'Vous recevrez les alertes de l\'établissement.'
            : permanentlyDenied
                ? 'Ouvrez les paramètres du téléphone pour les réactiver.'
                : 'Autorisez les notifications pour recevoir les alertes.';

    final IconData icon = granted
        ? Icons.notifications_active_rounded
        : permanentlyDenied
            ? Icons.notifications_off_rounded
            : Icons.notifications_none_rounded;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: accent.withValues(alpha: 0.35),
          width: granted ? 1.2 : 1.6,
        ),
        boxShadow: granted
            ? AppShadows.soft
            : AppShadows.colored(accent, alpha: 0.12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      accent.withValues(alpha: 0.18),
                      accent.withValues(alpha: 0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(14),
                ),
                alignment: Alignment.center,
                child: Icon(icon, color: accent, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: accent,
                              letterSpacing: -0.2,
                            ),
                          ),
                        ),
                        if (granted) ...[
                          const SizedBox(width: 6),
                          Container(
                            width: 8,
                            height: 8,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: accent,
                              boxShadow: [
                                BoxShadow(
                                  color: accent.withValues(alpha: 0.5),
                                  blurRadius: 6,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      description,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textSecondary,
                        height: 1.35,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          // ── Actions ─────────────────────────────────
          if (!granted && !permanentlyDenied)
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: busy ? null : onRequest,
                icon: busy
                    ? const SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2,
                        ),
                      )
                    : const Icon(Icons.notifications_active_rounded,
                        size: 16),
                label: Text(
                  busy ? 'Demande en cours…' : 'Activer les notifications',
                ),
              ),
            )
          else if (permanentlyDenied)
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: onOpenSettings,
                icon: const Icon(Icons.settings_rounded, size: 16),
                label: const Text('Ouvrir les paramètres du téléphone'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: accent,
                  side: BorderSide(color: accent),
                ),
              ),
            )
          else
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onOpenSettings,
                    icon: const Icon(Icons.settings_rounded, size: 16),
                    label: const Text('Gérer'),
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO PROFIL
// ═══════════════════════════════════════════════════════════════════

class _ProfileHero extends StatelessWidget {
  final Map<String, dynamic> profile;
  final bool loading;
  final VoidCallback onEdit;

  const _ProfileHero({
    required this.profile,
    required this.loading,
    required this.onEdit,
  });

  @override
  Widget build(BuildContext context) {
    final nom = '${profile['prenom'] ?? ''} ${profile['nom'] ?? ''}'.trim();
    final initiales = _initials(profile);
    final tel = profile['telephone']?.toString() ?? '';
    final email = profile['email']?.toString() ?? '';

    return Container(
      margin: const EdgeInsets.only(top: 4, bottom: 8),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.parentHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.parentPrimary),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            Positioned(
              right: -20,
              top: -30,
              child: Container(
                width: 130,
                height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 30,
              bottom: -50,
              child: Container(
                width: 90,
                height: 90,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.2),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.4),
                        width: 2.5,
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      initiales,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 26,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          nom.isEmpty ? 'Mon compte' : nom,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                            letterSpacing: -0.5,
                            height: 1.1,
                          ),
                        ),
                        if (tel.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(
                                Icons.phone_rounded,
                                size: 12,
                                color: Colors.white70,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                tel,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.white.withValues(alpha: 0.9),
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ],
                        if (email.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              const Icon(
                                Icons.email_rounded,
                                size: 12,
                                color: Colors.white70,
                              ),
                              const SizedBox(width: 5),
                              Expanded(
                                child: Text(
                                  email,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.white.withValues(alpha: 0.9),
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                        const SizedBox(height: 10),
                        Material(
                          color: Colors.white.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(AppRadius.pill),
                            onTap: loading ? null : onEdit,
                            child: Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 6,
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (loading)
                                    const SizedBox(
                                      width: 12,
                                      height: 12,
                                      child: CircularProgressIndicator(
                                        color: Colors.white,
                                        strokeWidth: 1.6,
                                      ),
                                    )
                                  else
                                    const Icon(
                                      Icons.edit_rounded,
                                      color: Colors.white,
                                      size: 13,
                                    ),
                                  const SizedBox(width: 6),
                                  const Text(
                                    'Modifier',
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w800,
                                      color: Colors.white,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 72,
                    height: 72,
                    child: FittedBox(
                      child: ParentIllustration(
                        size: 72,
                        animated: true,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  static String _initials(Map<String, dynamic> p) {
    final n = (p['nom'] ?? '').toString().trim();
    final pr = (p['prenom'] ?? '').toString().trim();
    final a = n.isNotEmpty ? n[0] : '';
    final b = pr.isNotEmpty ? pr[0] : '';
    final s = '$b$a'.toUpperCase();
    return s.isEmpty ? '?' : s;
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SECTION LABEL
// ═══════════════════════════════════════════════════════════════════

class _SectionLabel extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color accent;
  const _SectionLabel({
    required this.icon,
    required this.label,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 22, 2, 10),
      child: Row(
        children: [
          Container(
            width: 26,
            height: 26,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  accent,
                  accent.withValues(alpha: 0.7),
                ],
              ),
              borderRadius: BorderRadius.circular(8),
              boxShadow: AppShadows.colored(accent, alpha: 0.25),
            ),
            alignment: Alignment.center,
            child: Icon(icon, color: Colors.white, size: 14),
          ),
          const SizedBox(width: 10),
          Text(
            label.toUpperCase(),
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.1,
              color: accent,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTABLISSEMENTS LIÉS
// ═══════════════════════════════════════════════════════════════════

class _EtablissementsSection extends StatelessWidget {
  final List<Map<String, dynamic>> etabs;
  final String? activeId;
  final VoidCallback onAdd;

  const _EtablissementsSection({
    required this.etabs,
    required this.activeId,
    required this.onAdd,
  });

  @override
  Widget build(BuildContext context) {
    return _GroupCard(
      children: [
        if (etabs.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 20),
            child: Text(
              'Aucun établissement activé pour le moment.',
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
          )
        else
          for (int i = 0; i < etabs.length; i++) ...[
            _EtabTile(
              etab: etabs[i],
              isActive: etabs[i]['entreprise_id'] == activeId,
            ),
            if (i < etabs.length - 1)
              const Divider(
                height: 1,
                color: AppColors.divider,
                indent: 16,
                endIndent: 16,
              ),
          ],
        const Divider(
          height: 1,
          color: AppColors.divider,
          indent: 16,
          endIndent: 16,
        ),
        _ActionTile(
          icon: Icons.add_rounded,
          title: 'Activer un autre établissement',
          subtitle: 'Avec un code parent fourni par l\'école',
          accent: AppColors.parentPrimary,
          onTap: onAdd,
        ),
      ],
    );
  }
}

class _EtabTile extends StatelessWidget {
  final Map<String, dynamic> etab;
  final bool isActive;

  const _EtabTile({required this.etab, required this.isActive});

  @override
  Widget build(BuildContext context) {
    final nom = etab['etablissement_nom']?.toString() ?? 'Établissement';
    final logo = etab['etablissement_logo']?.toString();

    return Padding(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          GomorEtabAvatar(
            logoUrl: logo,
            nom: nom,
            size: 46,
            isActive: isActive,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  nom,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  isActive ? 'Établissement courant' : 'Activé',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: isActive
                        ? AppColors.parentPrimary
                        : AppColors.textMuted,
                  ),
                ),
              ],
            ),
          ),
          if (isActive)
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: 8,
                vertical: 4,
              ),
              decoration: BoxDecoration(
                color: AppColors.parentPrimary.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.check_circle_rounded,
                    size: 11,
                    color: AppColors.parentPrimary,
                  ),
                  SizedBox(width: 4),
                  Text(
                    'ACTIF',
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.6,
                      color: AppColors.parentPrimary,
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ENFANTS LIÉS
// ═══════════════════════════════════════════════════════════════════

class _EnfantsSection extends StatelessWidget {
  final List<dynamic> enfants;
  final Future<void> Function(String, String) onDissocier;
  final Future<void> Function(String, bool) onToggleRecuperation;
  final VoidCallback onLinkNew;

  const _EnfantsSection({
    required this.enfants,
    required this.onDissocier,
    required this.onToggleRecuperation,
    required this.onLinkNew,
  });

  @override
  Widget build(BuildContext context) {
    return _GroupCard(
      children: [
        if (enfants.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 20),
            child: Text(
              'Aucun enfant lié pour le moment.',
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
          )
        else
          for (int i = 0; i < enfants.length; i++) ...[
            _EnfantTile(
              enfant: enfants[i],
              onDissocier: onDissocier,
              onToggleRecuperation: onToggleRecuperation,
            ),
            if (i < enfants.length - 1)
              const Divider(
                height: 1,
                color: AppColors.divider,
                indent: 16,
                endIndent: 16,
              ),
          ],
        const Divider(
          height: 1,
          color: AppColors.divider,
          indent: 16,
          endIndent: 16,
        ),
        _ActionTile(
          icon: Icons.person_add_alt_1_rounded,
          title: 'Lier un autre enfant',
          subtitle: 'Avec un code d\'accès fourni par l\'école',
          accent: AppColors.accentTeal,
          onTap: onLinkNew,
        ),
      ],
    );
  }
}

class _EnfantTile extends StatelessWidget {
  final Map<String, dynamic> enfant;
  final Future<void> Function(String, String) onDissocier;
  final Future<void> Function(String, bool) onToggleRecuperation;

  const _EnfantTile({
    required this.enfant,
    required this.onDissocier,
    required this.onToggleRecuperation,
  });

  @override
  Widget build(BuildContext context) {
    final nom = '${enfant['prenom'] ?? ''} ${enfant['nom'] ?? ''}'.trim();
    final lien = enfant['lien'] ?? 'tuteur';
    final principal = enfant['est_contact_principal'] == true;
    final autorise = enfant['autorise_recuperation'] == true;
    final sexe = (enfant['sexe'] ?? 'M').toString();
    final photo = enfant['photo_url'] as String?;
    final classeLibelle = (enfant['classe'] is Map)
        ? (enfant['classe']['libelle']?.toString())
        : null;

    return Padding(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              GomorChildAvatar(
                photoUrl: photo,
                sexe: sexe,
                accent: AppColors.accentTeal,
                size: 46,
                ring: true,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            nom.isEmpty ? 'Enfant' : nom,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.2,
                            ),
                          ),
                        ),
                        if (principal) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.parentPrimary
                                  .withValues(alpha: 0.12),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                            ),
                            child: const Text(
                              'PRINCIPAL',
                              style: TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                                color: AppColors.parentPrimary,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      [
                        'Lien · ${lien[0].toUpperCase()}${lien.substring(1)}',
                        if (classeLibelle != null &&
                            classeLibelle.isNotEmpty)
                          classeLibelle,
                      ].join('  ·  '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              PopupMenuButton<String>(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                ),
                icon: const Icon(
                  Icons.more_horiz_rounded,
                  color: AppColors.textMuted,
                  size: 20,
                ),
                onSelected: (v) {
                  if (v == 'dissocier') onDissocier(enfant['eleve_id'], nom);
                  if (v == 'recuperation') {
                    onToggleRecuperation(enfant['eleve_id'], autorise);
                  }
                },
                itemBuilder: (_) => [
                  PopupMenuItem(
                    value: 'recuperation',
                    child: Row(
                      children: [
                        Icon(
                          autorise
                              ? Icons.do_not_disturb_on_outlined
                              : Icons.verified_user_rounded,
                          size: 18,
                        ),
                        const SizedBox(width: 10),
                        Text(
                          autorise
                              ? 'Retirer autorisation'
                              : 'Autoriser à récupérer',
                          style: const TextStyle(fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                  if (!principal)
                    const PopupMenuItem(
                      value: 'dissocier',
                      child: Row(
                        children: [
                          Icon(
                            Icons.link_off_rounded,
                            size: 18,
                            color: AppColors.danger,
                          ),
                          SizedBox(width: 10),
                          Text(
                            'Dissocier',
                            style: TextStyle(
                              fontSize: 13,
                              color: AppColors.danger,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: (autorise ? AppColors.success : AppColors.textMuted)
                  .withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Row(
              children: [
                Icon(
                  autorise
                      ? Icons.verified_user_rounded
                      : Icons.shield_outlined,
                  size: 14,
                  color:
                      autorise ? AppColors.success : AppColors.textMuted,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    autorise
                        ? 'Autorisé(e) à récupérer l\'enfant'
                        : 'Non autorisé(e) à récupérer l\'enfant',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: autorise
                          ? AppColors.success
                          : AppColors.textSecondary,
                    ),
                  ),
                ),
                Switch.adaptive(
                  value: autorise,
                  activeThumbColor: AppColors.success,
                  onChanged: (_) =>
                      onToggleRecuperation(enfant['eleve_id'], autorise),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  NOTIFICATIONS (préférences backend)
// ═══════════════════════════════════════════════════════════════════

class _NotificationsSection extends StatelessWidget {
  final Map<String, dynamic> pref;
  final bool Function(String) isBusy;
  final Future<void> Function(String, dynamic) onUpdate;

  const _NotificationsSection({
    required this.pref,
    required this.isBusy,
    required this.onUpdate,
  });

  @override
  Widget build(BuildContext context) {
    bool get(String k) => pref[k] == true;

    return Column(
      children: [
        // ── Types d'alertes ────────────────────────
        _GroupCard(
          children: [
            _SwitchTile(
              icon: Icons.event_busy_rounded,
              title: 'Absences',
              value: get('notif_absence'),
              busy: isBusy('notif_absence'),
              accent: AppColors.warning,
              onChanged: (v) => onUpdate('notif_absence', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.schedule_rounded,
              title: 'Retards',
              value: get('notif_retard'),
              busy: isBusy('notif_retard'),
              accent: AppColors.warning,
              onChanged: (v) => onUpdate('notif_retard', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.payments_rounded,
              title: 'Paiements & impayés',
              value: get('notif_impaye'),
              busy: isBusy('notif_impaye'),
              accent: AppColors.danger,
              onChanged: (v) => onUpdate('notif_impaye', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.description_rounded,
              title: 'Bulletins disponibles',
              value: get('notif_bulletin'),
              busy: isBusy('notif_bulletin'),
              accent: AppColors.parentPrimary,
              onChanged: (v) => onUpdate('notif_bulletin', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.gavel_rounded,
              title: 'Sanctions & discipline',
              value: get('notif_sanction'),
              busy: isBusy('notif_sanction'),
              accent: AppColors.danger,
              onChanged: (v) => onUpdate('notif_sanction', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.emergency_rounded,
              title: 'Urgences santé',
              subtitle: 'Toujours prioritaire — ne peut être désactivé',
              value: true,
              busy: false,
              accent: AppColors.danger,
              locked: true,
              onChanged: (_) {},
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.assignment_rounded,
              title: 'Convocations',
              value: get('notif_convocation'),
              busy: isBusy('notif_convocation'),
              accent: AppColors.accentPurple,
              onChanged: (v) => onUpdate('notif_convocation', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.event_rounded,
              title: 'Événements scolaires',
              value: get('notif_evenement'),
              busy: isBusy('notif_evenement'),
              accent: AppColors.accentOrange,
              onChanged: (v) => onUpdate('notif_evenement', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.book_rounded,
              title: 'Nouveaux devoirs',
              value: get('notif_devoir'),
              busy: isBusy('notif_devoir'),
              accent: AppColors.accentTeal,
              onChanged: (v) => onUpdate('notif_devoir', v),
            ),
          ],
        ),
        const SizedBox(height: 12),
        // ── Canaux ─────────────────────────────────
        _GroupCard(
          children: [
            _SwitchTile(
              icon: Icons.smartphone_rounded,
              title: 'Push',
              subtitle: 'Alertes en temps réel',
              value: get('notif_push'),
              busy: isBusy('notif_push'),
              accent: AppColors.parentPrimary,
              onChanged: (v) => onUpdate('notif_push', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.sms_rounded,
              title: 'SMS',
              subtitle: 'Messages texte sur le numéro principal',
              value: get('notif_sms'),
              busy: isBusy('notif_sms'),
              accent: AppColors.accentTeal,
              onChanged: (v) => onUpdate('notif_sms', v),
            ),
            const _DividerIndent(),
            _SwitchTile(
              icon: Icons.email_rounded,
              title: 'Email',
              subtitle: 'Résumés et documents par email',
              value: get('notif_email'),
              busy: isBusy('notif_email'),
              accent: AppColors.accentOrange,
              onChanged: (v) => onUpdate('notif_email', v),
            ),
          ],
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  COMPTE (logout + suppression)
// ═══════════════════════════════════════════════════════════════════

class _CompteSection extends StatelessWidget {
  final VoidCallback onLogout;
  final VoidCallback onSuppression;
  const _CompteSection({
    required this.onLogout,
    required this.onSuppression,
  });

  @override
  Widget build(BuildContext context) {
    return _GroupCard(
      children: [
        _ActionTile(
          icon: Icons.logout_rounded,
          title: 'Se déconnecter',
          accent: AppColors.accentOrange,
          onTap: onLogout,
        ),
        const _DividerIndent(),
        _ActionTile(
          icon: Icons.delete_forever_rounded,
          title: 'Supprimer mon compte',
          subtitle: 'Action définitive, sous réserve de validation',
          accent: AppColors.danger,
          onTap: onSuppression,
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FOOTER
// ═══════════════════════════════════════════════════════════════════

class _AppVersionFooter extends StatelessWidget {
  const _AppVersionFooter();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Opacity(
          opacity: 0.65,
          child: Image.asset(
            'assets/images/setting/setting.png',
            width: 60,
            height: 60,
            fit: BoxFit.contain,
            errorBuilder: (_, __, ___) => const SizedBox.shrink(),
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Gomor · Portail Parent',
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: AppColors.textSecondary,
            letterSpacing: -0.2,
          ),
        ),
        const SizedBox(height: 2),
        const Text(
          'Version 1.0.0',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: AppColors.textMuted,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  WIDGETS DE BASE
// ═══════════════════════════════════════════════════════════════════

class _GroupCard extends StatelessWidget {
  final List<Widget> children;
  const _GroupCard({required this.children});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: Column(children: children),
      ),
    );
  }
}

class _DividerIndent extends StatelessWidget {
  const _DividerIndent();
  @override
  Widget build(BuildContext context) => const Divider(
        height: 1,
        color: AppColors.divider,
        indent: 16,
        endIndent: 16,
      );
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  final Color accent;
  final VoidCallback onTap;
  const _ActionTile({
    required this.icon,
    required this.title,
    this.subtitle,
    required this.accent,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding:
              const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(10),
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 18, color: accent),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.2,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const Icon(
                Icons.chevron_right_rounded,
                color: AppColors.textMuted,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SwitchTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  final bool value;
  final bool busy;
  final Color accent;
  final bool locked;
  final ValueChanged<bool> onChanged;

  const _SwitchTile({
    required this.icon,
    required this.title,
    this.subtitle,
    required this.value,
    required this.busy,
    required this.accent,
    this.locked = false,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: value ? 0.15 : 0.08),
              borderRadius: BorderRadius.circular(10),
            ),
            alignment: Alignment.center,
            child: Icon(
              icon,
              size: 18,
              color: value ? accent : AppColors.textMuted,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        title,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.2,
                        ),
                      ),
                    ),
                    if (locked) ...[
                      const SizedBox(width: 6),
                      const Icon(
                        Icons.lock_rounded,
                        size: 12,
                        color: AppColors.textMuted,
                      ),
                    ],
                  ],
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    style: const TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (busy)
            SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: accent,
              ),
            )
          else
            Switch.adaptive(
              value: value,
              activeThumbColor: accent,
              onChanged: locked ? null : onChanged,
            ),
        ],
      ),
    );
  }
}

class _SectionLoadingCard extends StatelessWidget {
  const _SectionLoadingCard();
  @override
  Widget build(BuildContext context) => Container(
        height: 80,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          border: Border.all(color: AppColors.divider),
        ),
        alignment: Alignment.center,
        child: const SizedBox(
          width: 22,
          height: 22,
          child: CircularProgressIndicator(strokeWidth: 2.2),
        ),
      );
}

class _SectionErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _SectionErrorCard({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.dangerSoft,
          borderRadius: BorderRadius.circular(AppRadius.xl),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline_rounded,
                color: AppColors.danger, size: 20),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
            ),
            TextButton(
              onPressed: onRetry,
              child: const Text('Réessayer'),
            ),
          ],
        ),
      );
}

class _FieldLabel extends StatelessWidget {
  final String label;
  const _FieldLabel({required this.label});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 6, left: 4),
        child: Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: AppColors.textSecondary,
          ),
        ),
      );
}

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(top: 10, bottom: 14),
        width: 40,
        height: 4,
        decoration: BoxDecoration(
          color: AppColors.divider,
          borderRadius: BorderRadius.circular(99),
        ),
      );
}

// ═══════════════════════════════════════════════════════════════════
//  NOTES POUR LA LIVRAISON PUSH RÉELLE (bannières hors-app)
// ═══════════════════════════════════════════════════════════════════
//
//  Ce fichier gère la PERMISSION OS — sans elle, aucune bannière ne
//  peut s'afficher. Pour la livraison des pushes quand l'app est
//  fermée, tu dois ajouter un service côté Flutter + backend :
//
//  1) Pubspec : ajoute
//       firebase_core, firebase_messaging, flutter_local_notifications
//     (ou supabase_flutter si tu utilises Supabase Realtime + Edge Functions)
//
//  2) Flutter : au démarrage (main.dart), après runApp :
//       await Firebase.initializeApp(...);
//       final token = await FirebaseMessaging.instance.getToken();
//       // puis enregistre `token` côté backend :
//       await parentRepo.registerPushToken(token);
//
//  3) Backend : nouvelle route POST /api/parent-portail/push-token
//       qui stocke `fcm_token` sur le parent. Puis au moment d'envoyer
//       une notif (notifier_absence, etc.), envoie via FCM Admin SDK.
//
//  4) Callbacks d'affichage :
//       FirebaseMessaging.onMessage        → bannière in-app
//       FirebaseMessaging.onMessageOpenedApp → navigation à l'ouverture
//       FirebaseMessaging.onBackgroundMessage → background handler
//
//  Tant que ces étapes ne sont pas faites, la permission OS activée
//  via ce screen n'affiche pas de bannière — mais elle est REQUISE
//  pour que FCM puisse en afficher quand tu les brancheras.
// ═══════════════════════════════════════════════════════════════════