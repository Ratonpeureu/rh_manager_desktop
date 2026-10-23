// lib/features/teacher/presentation/screens/settings_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../../../auth/presentation/providers/auth_provider.dart';

// ═══════════════════════════════════════════════════════════════════
//  RÉGLAGES ENSEIGNANT — moderne, animé, cohérent avec le thème
// ═══════════════════════════════════════════════════════════════════

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(authProvider).teacherProfile;
    final navReserved = 90 + MediaQuery.of(context).padding.bottom + 24;

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          // ── Header ───────────────────────────────────────
          SliverAppBar(
            pinned: true,
            expandedHeight: 90,
            backgroundColor: AppColors.teacherBg,
            surfaceTintColor: Colors.transparent,
            elevation: 0,
            automaticallyImplyLeading: false,
            flexibleSpace: const FlexibleSpaceBar(
              titlePadding: EdgeInsets.fromLTRB(20, 0, 16, 14),
              title: Text(
                'Réglages',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.4,
                  color: AppColors.teacherInk,
                ),
              ),
            ),
          ),

          SliverPadding(
            padding: EdgeInsets.fromLTRB(16, 8, 16, navReserved),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // ── Hero profil ────────────────────────────
                TeacherFadeSlide(
                  delay: 0,
                  child: _ProfileHero(profile: profile),
                ),

                // ── Section Compte ─────────────────────────
                const TeacherSectionLabel(
                  title: 'Compte',
                  subtitle: 'Mon profil et ma sécurité',
                ),
                _SettingsGroup(
                  children: [
                    _ActionTile(
                      icon: Icons.badge_rounded,
                      color: AppColors.teacherPrimary,
                      title: 'Mon identité enseignant',
                      subtitle: 'Matières, classes, coordonnées',
                      onTap: () => context.push('/teacher/identite'),
                    ),
                    const _DividerRow(),
                    _ActionTile(
                      icon: Icons.lock_outline_rounded,
                      color: AppColors.accentOrange,
                      title: 'Changer le mot de passe',
                      subtitle: 'Sécurité de votre compte',
                      onTap: () => _showComingSoon(context),
                    ),
                  ],
                ),

                // ── Section Travail ────────────────────────
                const TeacherSectionLabel(
                  title: 'Mon travail',
                  subtitle: 'Outils pédagogiques',
                ),
                _SettingsGroup(
                  children: [
                    _ActionTile(
                      icon: Icons.calendar_month_rounded,
                      color: AppColors.accentTeal,
                      title: 'Emploi du temps',
                      subtitle: 'Planning de la semaine',
                      onTap: () => context.push('/teacher/emploi-du-temps'),
                    ),
                    const _DividerRow(),
                    _ActionTile(
                      icon: Icons.insights_rounded,
                      color: AppColors.accentPurple,
                      title: 'Charge horaire',
                      subtitle: 'Volume et répartition',
                      onTap: () =>
                          context.push('/teacher/charge-horaire'),
                    ),
                  ],
                ),

                // ── Section Support ────────────────────────
                const TeacherSectionLabel(
                  title: 'Aide',
                  subtitle: 'Assistance et informations',
                ),
                _SettingsGroup(
                  children: [
                    _ActionTile(
                      icon: Icons.help_outline_rounded,
                      color: AppColors.info,
                      title: 'Aide & Support',
                      subtitle: 'Guide d\'utilisation',
                      onTap: () => _showComingSoon(context),
                    ),
                    const _DividerRow(),
                    _ActionTile(
                      icon: Icons.privacy_tip_outlined,
                      color: AppColors.accentNavy,
                      title: 'Confidentialité',
                      subtitle: 'Vos données personnelles',
                      onTap: () => _showComingSoon(context),
                    ),
                  ],
                ),

                // ── Version ───────────────────────────────
                const SizedBox(height: 24),
                const _AppVersionFooter(),
                const SizedBox(height: 12),

                // ── Déconnexion ───────────────────────────
                TeacherFadeSlide(
                  delay: 300,
                  child: _LogoutButton(
                    onTap: () async {
                      HapticFeedback.mediumImpact();
                      final ok = await showDialog<bool>(
                        context: context,
                        builder: (ctx) => AlertDialog(
                          shape: RoundedRectangleBorder(
                            borderRadius:
                                BorderRadius.circular(AppRadius.xxl),
                          ),
                          title: const Text('Se déconnecter ?'),
                          content: const Text(
                            'Vous devrez vous reconnecter avec votre email.',
                            style: TextStyle(fontSize: 13.5),
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(ctx, false),
                              child: const Text('Annuler'),
                            ),
                            FilledButton(
                              style: FilledButton.styleFrom(
                                backgroundColor: AppColors.danger,
                              ),
                              onPressed: () => Navigator.pop(ctx, true),
                              child: const Text('Se déconnecter'),
                            ),
                          ],
                        ),
                      );
                      if (ok != true) return;
                      await ref
                          .read(authProvider.notifier)
                          .logoutTeacher();
                      if (context.mounted) context.go('/');
                    },
                  ),
                ),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  void _showComingSoon(BuildContext context) {
    showGomorSnack(
      context,
      'Bientôt disponible',
      icon: Icons.construction_rounded,
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO PROFIL — gradient teacher + avatar + rôle
// ═══════════════════════════════════════════════════════════════════

class _ProfileHero extends StatelessWidget {
  final Map<String, dynamic>? profile;
  const _ProfileHero({required this.profile});

  @override
  Widget build(BuildContext context) {
    final p = profile ?? const {};
    final prenom = (p['prenom'] ?? '').toString().trim();
    final nom = (p['nom'] ?? '').toString().trim();
    final email = (p['email'] ?? '').toString().trim();
    final poste = (p['poste'] ?? 'Enseignant').toString().trim();

    final initials =
        '${prenom.isNotEmpty ? prenom[0] : ''}${nom.isNotEmpty ? nom[0] : ''}'
            .toUpperCase();

    return Container(
      margin: const EdgeInsets.only(top: 4, bottom: 8),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.teacherPrimary, alpha: 0.35),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            // Décor
            Positioned(
              right: -20,
              top: -30,
              child: Container(
                width: 130,
                height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.09),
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
                  // Avatar initiales
                  Container(
                    width: 68,
                    height: 68,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.22),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.4),
                        width: 2.5,
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      initials.isEmpty ? '?' : initials,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 24,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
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
                              const SizedBox(width: 4),
                              Text(
                                poste.toUpperCase(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: Colors.white
                                      .withValues(alpha: 0.92),
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          '$prenom $nom'.trim().isEmpty
                              ? 'Enseignant'
                              : '$prenom $nom'.trim(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.4,
                            height: 1.1,
                          ),
                        ),
                        if (email.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Icon(
                                Icons.email_rounded,
                                size: 12,
                                color: Colors.white.withValues(alpha: 0.75),
                              ),
                              const SizedBox(width: 5),
                              Flexible(
                                child: Text(
                                  email,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color:
                                        Colors.white.withValues(alpha: 0.9),
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  const SizedBox(
                    width: 64,
                    height: 64,
                    child: FittedBox(
                      child: TeacherIllustrator(size: 64, radius: 0),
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
//  GROUPE DE RÉGLAGES — carte blanche avec dividers
// ═══════════════════════════════════════════════════════════════════

class _SettingsGroup extends StatelessWidget {
  final List<Widget> children;
  const _SettingsGroup({required this.children});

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

class _DividerRow extends StatelessWidget {
  const _DividerRow();

  @override
  Widget build(BuildContext context) {
    return const Divider(
      height: 1,
      color: AppColors.divider,
      indent: 62,
      endIndent: 16,
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TUILE ACTION
// ═══════════════════════════════════════════════════════════════════

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _ActionTile({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: Padding(
          padding: const EdgeInsets.symmetric(
              horizontal: 16, vertical: 14),
          child: Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(11),
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 19, color: color),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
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
              const SizedBox(width: 6),
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: AppColors.teacherSoft,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.chevron_right_rounded,
                  size: 18,
                  color: AppColors.teacherPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BOUTON DÉCONNEXION
// ═══════════════════════════════════════════════════════════════════

class _LogoutButton extends StatelessWidget {
  final VoidCallback onTap;
  const _LogoutButton({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.dangerSoft,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.logout_rounded,
                color: AppColors.danger,
                size: 20,
              ),
              const SizedBox(width: 10),
              Text(
                'Se déconnecter',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: AppColors.danger,
                  letterSpacing: -0.2,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FOOTER — logo + version
// ═══════════════════════════════════════════════════════════════════

class _AppVersionFooter extends StatelessWidget {
  const _AppVersionFooter();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Opacity(
          opacity: 0.65,
          child: SizedBox(
            width: 60,
            height: 60,
            child: Image.asset(
              'assets/images/setting/setting.png',
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
            ),
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Gomor · Portail Enseignant',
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