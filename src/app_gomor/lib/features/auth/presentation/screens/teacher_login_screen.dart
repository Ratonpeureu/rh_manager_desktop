// lib/features/auth/presentation/screens/teacher_login_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

// ═══════════════════════════════════════════════════════════════════
//  LOGIN ENSEIGNANT — flow OTP email, version moderne & animée
// ═══════════════════════════════════════════════════════════════════

class TeacherLoginScreen extends ConsumerStatefulWidget {
  const TeacherLoginScreen({super.key});

  @override
  ConsumerState<TeacherLoginScreen> createState() =>
      _TeacherLoginScreenState();
}

class _TeacherLoginScreenState extends ConsumerState<TeacherLoginScreen>
    with TickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _telCtrl = TextEditingController();
  final _nomCtrl = TextEditingController();
  final _prenomCtrl = TextEditingController();

  bool _loading = false;
  bool _showInscription = false;

  // Animations
  late final AnimationController _entryCtrl;
  late final Animation<double> _fadeIn;
  late final Animation<Offset> _slideUp;

  @override
  void initState() {
    super.initState();
    _entryCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    );
    _fadeIn = CurvedAnimation(
      parent: _entryCtrl,
      curve: const Interval(0.0, 0.55, curve: Curves.easeOut),
    );
    _slideUp = Tween<Offset>(
      begin: const Offset(0, 0.10),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _entryCtrl,
      curve: const Interval(0.15, 1.0, curve: Curves.easeOutCubic),
    ));
    _entryCtrl.forward();
  }

  @override
  void dispose() {
    _entryCtrl.dispose();
    _emailCtrl.dispose();
    _telCtrl.dispose();
    _nomCtrl.dispose();
    _prenomCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);

    try {
      final resp = await ref.read(authProvider.notifier).teacherDemarrer(
            email: _emailCtrl.text.trim().toLowerCase(),
            telephone: _showInscription ? _telCtrl.text.trim() : null,
            nom: _showInscription ? _nomCtrl.text.trim() : null,
            prenom: _showInscription ? _prenomCtrl.text.trim() : null,
          );

      if (!mounted) return;
      context.push('/teacher/otp', extra: {
        'email': _emailCtrl.text.trim().toLowerCase(),
        'mode': resp['mode'] ?? 'connexion',
      });
    } catch (e) {
      if (!mounted) return;
      final msg = e.toString();
      if (msg.contains('Aucun compte') || msg.contains('Nouveau compte')) {
        setState(() => _showInscription = true);
        showGomorSnack(
          context,
          'Créez votre compte enseignant pour continuer',
          icon: Icons.person_add_alt_1_rounded,
        );
      } else {
        showGomorSnack(context, msg, error: true);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: Stack(
        children: [
          // ── Décor radial arrière-plan ──────────────────────
          Positioned(
            top: -140, right: -100,
            child: Container(
              width: 320, height: 320,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [
                  AppColors.teacherPrimary.withValues(alpha: 0.16),
                  AppColors.teacherPrimary.withValues(alpha: 0.0),
                ]),
              ),
            ),
          ),
          Positioned(
            bottom: -180, left: -140,
            child: Container(
              width: 360, height: 360,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [
                  AppColors.teacherHighlight.withValues(alpha: 0.12),
                  AppColors.teacherHighlight.withValues(alpha: 0.0),
                ]),
              ),
            ),
          ),

          SafeArea(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
              child: FadeTransition(
                opacity: _fadeIn,
                child: SlideTransition(
                  position: _slideUp,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // ── Retour ────────────────────────
                      _CircleBtn(
                        icon: Icons.arrow_back_rounded,
                        onTap: () => context.go('/'),
                      ),
                      const SizedBox(height: 20),

                      // ── HERO ──────────────────────────
                      _TeacherHero(showInscription: _showInscription),
                      const SizedBox(height: 26),

                      // ── Titres ────────────────────────
                      Text(
                        'Espace Enseignant',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              color: AppColors.teacherInk,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.4,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _showInscription
                            ? 'Complétez vos informations pour créer votre compte'
                            : 'Nous vous enverrons un code à 6 chiffres',
                        style: Theme.of(context)
                            .textTheme
                            .bodySmall
                            ?.copyWith(color: AppColors.textSecondary),
                      ),
                      const SizedBox(height: 20),

                      // ── Formulaire ────────────────────
                      Form(
                        key: _formKey,
                        child: Column(
                          children: [
                            TextFormField(
                              controller: _emailCtrl,
                              keyboardType: TextInputType.emailAddress,
                              textInputAction: _showInscription
                                  ? TextInputAction.next
                                  : TextInputAction.done,
                              onFieldSubmitted:
                                  (_) => _showInscription ? null : _submit(),
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: AppColors.teacherInk,
                              ),
                              decoration: const InputDecoration(
                                labelText: 'Adresse email professionnelle',
                                prefixIcon: Icon(Icons.email_outlined),
                              ),
                              validator: (v) {
                                if (v == null || v.trim().isEmpty) {
                                  return 'Champ requis';
                                }
                                if (!v.contains('@')) return 'Email invalide';
                                return null;
                              },
                            ),
                            if (_showInscription) ...[
                              const SizedBox(height: 14),
                              TextFormField(
                                controller: _prenomCtrl,
                                textInputAction: TextInputAction.next,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.teacherInk,
                                ),
                                decoration: const InputDecoration(
                                  labelText: 'Prénom',
                                  prefixIcon:
                                      Icon(Icons.person_outline_rounded),
                                ),
                                validator: (v) =>
                                    (v == null || v.trim().isEmpty)
                                        ? 'Champ requis'
                                        : null,
                              ),
                              const SizedBox(height: 14),
                              TextFormField(
                                controller: _nomCtrl,
                                textInputAction: TextInputAction.next,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.teacherInk,
                                ),
                                decoration: const InputDecoration(
                                  labelText: 'Nom',
                                  prefixIcon: Icon(Icons.person_rounded),
                                ),
                                validator: (v) =>
                                    (v == null || v.trim().isEmpty)
                                        ? 'Champ requis'
                                        : null,
                              ),
                              const SizedBox(height: 14),
                              TextFormField(
                                controller: _telCtrl,
                                keyboardType: TextInputType.phone,
                                onFieldSubmitted: (_) => _submit(),
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.teacherInk,
                                ),
                                decoration: const InputDecoration(
                                  labelText: 'Téléphone',
                                  prefixIcon: Icon(Icons.phone_rounded),
                                ),
                                validator: (v) =>
                                    (v == null || v.trim().isEmpty)
                                        ? 'Champ requis'
                                        : null,
                              ),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(height: 24),

                      // ── CTA ───────────────────────────
                      _PrimaryCta(
                        loading: _loading,
                        isInscription: _showInscription,
                        onTap: _submit,
                      ),
                      const SizedBox(height: 20),

                      // ── Info card ─────────────────────
                      const _InfoCard(),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO — gradient teacher + illustration flottante
// ═══════════════════════════════════════════════════════════════════
class _TeacherHero extends StatelessWidget {
  final bool showInscription;
  const _TeacherHero({required this.showInscription});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.teacherPrimary),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            // Cercles décoratifs
            Positioned(
              right: -30, top: -30,
              child: Container(
                width: 120, height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 40, bottom: -40,
              child: Container(
                width: 80, height: 80,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Kicker badge
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 9, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.22),
                            borderRadius:
                                BorderRadius.circular(AppRadius.pill),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.school_rounded,
                                color: Colors.white,
                                size: 11,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                'PORTAIL ENSEIGNANT',
                                style: TextStyle(
                                  color:
                                      Colors.white.withValues(alpha: 0.95),
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.9,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          showInscription
                              ? 'Créons votre\ncompte enseignant'
                              : 'Bon retour\nparmi nous 👋',
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                            height: 1.2,
                            letterSpacing: -0.5,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          showInscription
                              ? 'Renseignez vos coordonnées, on s\'occupe du reste.'
                              : 'Connectez-vous à vos classes en un clic.',
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w500,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 110,
                    height: 110,
                    child: GomorFloat(
                      amplitude: 6,
                      duration: const Duration(seconds: 3),
                      child: const TeacherIllustrator(size: 110, radius: 22),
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
}

// ═══════════════════════════════════════════════════════════════════
//  CTA — bouton principal avec gradient
// ═══════════════════════════════════════════════════════════════════
class _PrimaryCta extends StatelessWidget {
  final bool loading;
  final bool isInscription;
  final VoidCallback onTap;

  const _PrimaryCta({
    required this.loading,
    required this.isInscription,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: AppGradients.teacherAccent,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          boxShadow: AppShadows.colored(AppColors.teacherPrimary),
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            onTap: loading ? null : onTap,
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 16),
              alignment: Alignment.center,
              child: loading
                  ? const SizedBox(
                      width: 20, height: 20,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2.4,
                      ),
                    )
                  : Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          isInscription
                              ? 'Créer mon compte'
                              : 'Recevoir mon code',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Icon(
                          Icons.arrow_forward_rounded,
                          size: 18,
                          color: Colors.white,
                        ),
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  INFO CARD — explique le flow
// ═══════════════════════════════════════════════════════════════════
class _InfoCard extends StatelessWidget {
  const _InfoCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherSoftGradient,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(
          color: AppColors.teacherPrimary.withValues(alpha: 0.15),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 36, height: 36,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              boxShadow: AppShadows.soft,
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.verified_user_rounded,
              color: AppColors.teacherPrimary,
              size: 18,
            ),
          ),
          const SizedBox(width: 12),
          const Expanded(
            child: Text(
              'Aucun mot de passe. Un code unique vous sera envoyé par email à chaque connexion.',
              style: TextStyle(
                fontSize: 12,
                height: 1.45,
                fontWeight: FontWeight.w600,
                color: AppColors.teacherInk,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CircleBtn extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  const _CircleBtn({required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Icon(icon, size: 20, color: AppColors.teacherInk),
        ),
      ),
    );
  }
}