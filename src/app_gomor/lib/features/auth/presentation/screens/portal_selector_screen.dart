// lib/features/auth/presentation/screens/portal_selector_screen.dart
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';

class PortalSelectorScreen extends StatefulWidget {
  const PortalSelectorScreen({super.key});

  @override
  State<PortalSelectorScreen> createState() => _PortalSelectorScreenState();
}

class _PortalSelectorScreenState extends State<PortalSelectorScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    _fade = CurvedAnimation(
      parent: _c,
      curve: const Interval(0.0, 0.6, curve: Curves.easeOut),
    );
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _c,
      curve: const Interval(0.15, 1.0, curve: Curves.easeOutCubic),
    ));
    _c.forward();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          // ── Décor (radial gradients en arrière-plan) ────────
          Positioned(
            top: -80, right: -80,
            child: Container(
              width: 260, height: 260,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [
                  AppColors.parentPrimary.withValues(alpha: 0.14),
                  AppColors.parentPrimary.withValues(alpha: 0.0),
                ]),
              ),
            ),
          ),
          Positioned(
            bottom: -100, left: -100,
            child: Container(
              width: 300, height: 300,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [
                  AppColors.teacherPrimary.withValues(alpha: 0.12),
                  AppColors.teacherPrimary.withValues(alpha: 0.0),
                ]),
              ),
            ),
          ),

          // ── Contenu ──────────────────────────────────────
          SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(24, 24, 24, 32),
              child: FadeTransition(
                opacity: _fade,
                child: SlideTransition(
                  position: _slide,
                  child: Column(
                    children: [
                      const SizedBox(height: 12),

                      // ── Logo ───────────────────────────────
                      Container(
                        width: 92, height: 92,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(26),
                          boxShadow: AppShadows.colored(AppColors.parentPrimary),
                        ),
                        alignment: Alignment.center,
                        child: Image.asset(
                          'lib/assets/images/logo/logo.png',
                          width: 72, height: 72,
                          fit: BoxFit.contain,
                          errorBuilder: (_, __, ___) => const Icon(
                            Icons.school_rounded,
                            color: AppColors.parentPrimary,
                            size: 40,
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      Text('Gomor',
                          style: Theme.of(context)
                              .textTheme
                              .headlineLarge
                              ?.copyWith(fontSize: 34)),
                      const SizedBox(height: 6),
                      Text('L\'application RH Manager School',
                          style: Theme.of(context).textTheme.bodyMedium,
                          textAlign: TextAlign.center),

                      // ↓↓↓ Bloc illustration supprimé ↓↓↓
                      // const GomorFloat(
                      //   amplitude: 8,
                      //   child: YoungGirlLearningIllustration(size: 170),
                      // ),

                      const SizedBox(height: 36),

                      Text('Choisissez votre espace',
                          style: Theme.of(context).textTheme.titleMedium),
                      const SizedBox(height: 4),
                      Text('Vous pourrez changer à tout moment',
                          style: Theme.of(context).textTheme.bodySmall,
                          textAlign: TextAlign.center),

                      const SizedBox(height: 24),

                      // ── Carte Parent ──────────────────────
                      _PortalCard(
                        title: 'Je suis Parent',
                        subtitle: 'Suivi enfants, notes,\nfinances & communication',
                        gradient: AppGradients.parentHero,
                        illustration: const ParentIllustration(size: 90),
                        onTap: () => context.go('/parent/login'),
                      ),

                      const SizedBox(height: 16),

                      // ── Carte Teacher ─────────────────────
                      _PortalCard(
                        title: 'Je suis Enseignant',
                        subtitle: 'Classes, notes, devoirs,\nappel & communication',
                        gradient: AppGradients.teacherHero,
                        illustration: const TeacherIllustration(size: 90),
                        onTap: () => context.go('/teacher/login'),
                      ),

                      const SizedBox(height: 32),

                      // ── Footer ────────────────────────────
                      Text('© 2025 Gomor · v1.0',
                          style: Theme.of(context).textTheme.labelSmall),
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

// ── Carte de portail (gradient + illustration) ─────────────────
class _PortalCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final Gradient gradient;
  final Widget illustration;
  final VoidCallback onTap;

  const _PortalCard({
    required this.title,
    required this.subtitle,
    required this.gradient,
    required this.illustration,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.xxl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: gradient,
            borderRadius: BorderRadius.circular(AppRadius.xxl),
            boxShadow: [
              BoxShadow(
                color: gradient.colors.first.withValues(alpha: 0.35),
                blurRadius: 24, offset: const Offset(0, 12),
              ),
            ],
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
                  right: 10, bottom: -40,
                  child: Container(
                    width: 90, height: 90,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.06),
                    ),
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title,
                                style: const TextStyle(
                                  color: Colors.white, fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.3,
                                )),
                            const SizedBox(height: 6),
                            Text(subtitle,
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: 0.85),
                                  fontSize: 12, height: 1.4,
                                  fontWeight: FontWeight.w500,
                                )),
                            const SizedBox(height: 14),
                            Row(
                              children: [
                                GomorCircleArrow(
                                  onTap: onTap,
                                  background: Colors.white,
                                  foreground: AppColors.textPrimary,
                                ),
                                const SizedBox(width: 10),
                                Text('Continuer',
                                    style: TextStyle(
                                      color: Colors.white.withValues(alpha: 0.9),
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12.5,
                                    )),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        width: 90, height: 90,
                        child: FittedBox(child: illustration),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}