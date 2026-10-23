// lib/core/widgets/gomor_widgets.dart
// ═══════════════════════════════════════════════════════════════════
//  WIDGETS GOMOR — un composant par page, style & illustration propres
//  Réutilisables partout : children_list, home, dashboards...
// ═══════════════════════════════════════════════════════════════════

import 'package:flutter/material.dart';
import '../theme/app_theme.dart';
import 'common_widgets.dart';
import 'gomor_illustrations.dart';
import 'dart:convert';
// ───────────────────────────────────────────────────────────────────
//  MODÈLE
// ───────────────────────────────────────────────────────────────────

class GomorWidgetData {
  final String id;
  final String title;
  final String value;
  final String? subtitle;
  final String? badge;        // ex: "3 urgents"
  final bool urgent;
  final VoidCallback? onTap;

  const GomorWidgetData({
    required this.id,
    required this.title,
    required this.value,
    this.subtitle,
    this.badge,
    this.urgent = false,
    this.onTap,
  });
}

// ───────────────────────────────────────────────────────────────────
//  CATALOGUE — couleurs + illustration par type de widget
// ───────────────────────────────────────────────────────────────────

class GomorWidgetCatalog {
  // ── NOTES ─────────────────────────────────────────────────
  static const Color notesColor = AppColors.parentPrimary;
  static const Gradient notesGradient = AppGradients.parentHero;
  static Widget notesIllustration({double size = 44}) =>
      const BulletinNotesIllustration(size: 44);

  // ── DEVOIRS ──────────────────────────────────────────────
  static const Color devoirsColor = AppColors.accentOrange;
  static const Gradient devoirsGradient = AppGradients.orange;
  static Widget devoirsIllustration({double size = 44}) =>
      const YoungGirlWBookIllustration(size: 44);

  // ── FINANCES ─────────────────────────────────────────────
  static const Color financesColor = AppColors.accentPink;
  static const Gradient financesGradient = AppGradients.pink;
  static Widget financesIllustration({double size = 44}) =>
      const ManageFinanceIllustration(size: 44);

  // ── CONVOCATIONS ─────────────────────────────────────────
  static const Color convocationsColor = AppColors.accentOrange;
  static const Gradient convocationsGradient = AppGradients.orangeSoft;
  static Widget convocationsIllustration({double size = 44}) =>
      const MessagerieIllustration(size: 44);

  // ── ÉVÉNEMENTS ───────────────────────────────────────────
  static const Color evenementsColor = AppColors.accentPink;
  static const Gradient evenementsGradient = AppGradients.orange;
  static Widget evenementsIllustration({double size = 44}) =>
      const EventSchoolIllustration(size: 44);

  // ── ABSENCES ─────────────────────────────────────────────
  static const Color absencesColor = AppColors.warning;
  static const Gradient absencesGradient = AppGradients.yellow;
  static Widget absencesIllustration({double size = 44}) =>
      const BoyUnderPcIllustration(size: 44);

  // ── MESSAGES ─────────────────────────────────────────────
  static const Color messagesColor = AppColors.parentPrimary;
  static const Gradient messagesGradient = AppGradients.purpleSoft;
  static Widget messagesIllustration({double size = 44}) =>
      const MessagerieIllustration(size: 44);

  // ── SIGNATURES ───────────────────────────────────────────
  static const Color signaturesColor = AppColors.accentPurple;
  static const Gradient signaturesGradient = AppGradients.purpleSoft;
  static Widget signaturesIllustration({double size = 44}) =>
      const SettingIllustration(size: 44);

  // ── BULLETINS ────────────────────────────────────────────
  static const Color bulletinsColor = AppColors.accentTeal;
  static const Gradient bulletinsGradient = AppGradients.tealSoft;
  static Widget bulletinsIllustration({double size = 44}) =>
      const TrophyIllustration(size: 44);

  // ── SANTÉ / INFIRMERIE ───────────────────────────────────
  static const Color santeColor = AppColors.danger;
  static const Gradient santeGradient = AppGradients.pink;
  static Widget santeIllustration({double size = 44}) =>
      const KidWithCostumeIllustration(size: 44);

  // ── PHOTOS / SOUVENIRS ───────────────────────────────────
  static const Color photosColor = AppColors.accentPurple;
  static const Gradient photosGradient = AppGradients.purpleSoft;
  static Widget photosIllustration({double size = 44}) =>
      const YoungGirlLearningIllustration(size: 44);

  // ── DOCUMENTS ────────────────────────────────────────────
  static const Color documentsColor = AppColors.accentBlue;
  static const Gradient documentsGradient = AppGradients.blueSoft;
  static Widget documentsIllustration({double size = 44}) =>
      const BookStackLargeurIllustration(size: 44);

  // ── TRANSPORT ────────────────────────────────────────────
  static const Color transportColor = AppColors.accentBlue;
  static const Gradient transportGradient = AppGradients.blueSoft;
  static Widget transportIllustration({double size = 44}) =>
      const BusSchoolIllustration(size: 44);
}

// ───────────────────────────────────────────────────────────────────
//  WIDGET BASE — carte compacte avec illustration + couleurs dédiées
// ───────────────────────────────────────────────────────────────────
class GomorPageWidget extends StatelessWidget {
  final String title;
  final String value;
  final String? subtitle;
  final String? badge;
  final bool urgent;
  final Color color;
  final Gradient gradient;
  final Widget illustration;
  final VoidCallback? onTap;
  final double width;

  const GomorPageWidget({
    super.key,
    required this.title,
    required this.value,
    required this.color,
    required this.gradient,
    required this.illustration,
    this.subtitle,
    this.badge,
    this.urgent = false,
    this.onTap,
    this.width = 168,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Container(
          width: width,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(
              color: urgent
                  ? color.withValues(alpha: 0.45)
                  : AppColors.divider,
              width: urgent ? 1.6 : 1,
            ),
            boxShadow: urgent
                ? AppShadows.colored(color, alpha: 0.18)
                : AppShadows.soft,
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.xl),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // ══════════════════════════════════════════════
                //  ZONE ILLUSTRATION — grande, sur fond dégradé
                // ══════════════════════════════════════════════
                SizedBox(
                  height: 74,
                  child: Stack(
                    children: [
                      // Fond dégradé de la couleur du widget
                      Positioned.fill(
                        child: DecoratedBox(
                          decoration: BoxDecoration(gradient: gradient),
                        ),
                      ),
                      // Décor : cercles translucides
                      Positioned(
                        right: -20, top: -20,
                        child: Container(
                          width: 70, height: 70,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white.withValues(alpha: 0.10),
                          ),
                        ),
                      ),
                      Positioned(
                        right: 26, bottom: -30,
                        child: Container(
                          width: 50, height: 50,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white.withValues(alpha: 0.07),
                          ),
                        ),
                      ),

                      // ── Illustration grande, centrée, avec ombre ──
                      Positioned(
                        right: 10, top: 6,
                        child: SizedBox(
                          width: 68, height: 62,
                          child: FittedBox(
                            fit: BoxFit.contain,
                            child: _IllustrationWithShadow(
                              child: illustration,
                            ),
                          ),
                        ),
                      ),

                      // ── Badge "urgent" en haut à gauche ──────────
                      if (urgent)
                        Positioned(
                          top: 8, left: 8,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                              boxShadow: [
                                BoxShadow(
                                  color: color.withValues(alpha: 0.35),
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.priority_high_rounded,
                                  size: 10,
                                  color: color,
                                ),
                                const SizedBox(width: 3),
                                Text(
                                  'URGENT',
                                  style: TextStyle(
                                    fontSize: 8.5,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.5,
                                    color: color,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),

                // ══════════════════════════════════════════════
                //  ZONE CONTENU — valeur + titre + sous-titre
                // ══════════════════════════════════════════════
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // ── Valeur ─────────────────────────────
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Text(
                            value,
                            maxLines: 1,
                            style: TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.8,
                              color: color,
                              height: 1.05,
                            ),
                          ),
                        ),
                        const SizedBox(height: 3),

                        // ── Titre ──────────────────────────────
                        Text(
                          title.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.7,
                            color: color,
                          ),
                        ),

                        // ── Sous-titre ─────────────────────────
                        if (subtitle != null && subtitle!.isNotEmpty) ...[
                          const SizedBox(height: 3),
                          Expanded(
                            child: Text(
                              subtitle!,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textSecondary,
                                height: 1.25,
                              ),
                            ),
                          ),
                        ] else
                          const Spacer(),

                        // ── Badge textuel ──────────────────────
                        if (badge != null && badge!.isNotEmpty)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [
                                  color,
                                  color.withValues(alpha: 0.75),
                                ],
                              ),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                            ),
                            child: Text(
                              badge!,
                              style: const TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                                letterSpacing: 0.2,
                              ),
                            ),
                          ),
                      ],
                    ),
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

/// Petit wrapper qui ajoute une ombre douce sous l'illustration
/// pour la faire ressortir sur le fond dégradé.
class _IllustrationWithShadow extends StatelessWidget {
  final Widget child;
  const _IllustrationWithShadow({required this.child});

  @override
  Widget build(BuildContext context) {
    return Stack(
      alignment: Alignment.center,
      children: [
        // Ombre douce
        Positioned(
          bottom: 2,
          child: Container(
            width: 40, height: 6,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(50),
              color: Colors.black.withValues(alpha: 0.15),
            ),
          ),
        ),
        child,
      ],
    );
  }
}

// ───────────────────────────────────────────────────────────────────
//  CONSTRUCTEURS PRÊTS À L'EMPLOI — un par page
// ───────────────────────────────────────────────────────────────────

class GomorNotesWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorNotesWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.notesColor,
        gradient: GomorWidgetCatalog.notesGradient,
        illustration: GomorWidgetCatalog.notesIllustration(),
        onTap: data.onTap,
      );
}

class GomorDevoirsWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorDevoirsWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.devoirsColor,
        gradient: GomorWidgetCatalog.devoirsGradient,
        illustration: GomorWidgetCatalog.devoirsIllustration(),
        onTap: data.onTap,
      );
}

class GomorFinancesWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorFinancesWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.financesColor,
        gradient: GomorWidgetCatalog.financesGradient,
        illustration: GomorWidgetCatalog.financesIllustration(),
        onTap: data.onTap,
      );
}

class GomorConvocationsWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorConvocationsWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.convocationsColor,
        gradient: GomorWidgetCatalog.convocationsGradient,
        illustration: GomorWidgetCatalog.convocationsIllustration(),
        onTap: data.onTap,
      );
}

class GomorEvenementsWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorEvenementsWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.evenementsColor,
        gradient: GomorWidgetCatalog.evenementsGradient,
        illustration: GomorWidgetCatalog.evenementsIllustration(),
        onTap: data.onTap,
      );
}

class GomorAbsencesWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorAbsencesWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.absencesColor,
        gradient: GomorWidgetCatalog.absencesGradient,
        illustration: GomorWidgetCatalog.absencesIllustration(),
        onTap: data.onTap,
      );
}

class GomorMessagesWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorMessagesWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.messagesColor,
        gradient: GomorWidgetCatalog.messagesGradient,
        illustration: GomorWidgetCatalog.messagesIllustration(),
        onTap: data.onTap,
      );
}

class GomorSignaturesWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorSignaturesWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.signaturesColor,
        gradient: GomorWidgetCatalog.signaturesGradient,
        illustration: GomorWidgetCatalog.signaturesIllustration(),
        onTap: data.onTap,
      );
}

class GomorBulletinsWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorBulletinsWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.bulletinsColor,
        gradient: GomorWidgetCatalog.bulletinsGradient,
        illustration: GomorWidgetCatalog.bulletinsIllustration(),
        onTap: data.onTap,
      );
}

class GomorSanteWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorSanteWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.santeColor,
        gradient: GomorWidgetCatalog.santeGradient,
        illustration: GomorWidgetCatalog.santeIllustration(),
        onTap: data.onTap,
      );
}

class GomorPhotosWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorPhotosWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.photosColor,
        gradient: GomorWidgetCatalog.photosGradient,
        illustration: GomorWidgetCatalog.photosIllustration(),
        onTap: data.onTap,
      );
}

class GomorDocumentsWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorDocumentsWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.documentsColor,
        gradient: GomorWidgetCatalog.documentsGradient,
        illustration: GomorWidgetCatalog.documentsIllustration(),
        onTap: data.onTap,
      );
}

class GomorTransportWidget extends StatelessWidget {
  final GomorWidgetData data;
  const GomorTransportWidget({super.key, required this.data});

  @override
  Widget build(BuildContext context) => GomorPageWidget(
        title: data.title,
        value: data.value,
        subtitle: data.subtitle,
        badge: data.badge,
        urgent: data.urgent,
        color: GomorWidgetCatalog.transportColor,
        gradient: GomorWidgetCatalog.transportGradient,
        illustration: GomorWidgetCatalog.transportIllustration(),
        onTap: data.onTap,
      );
}

// ───────────────────────────────────────────────────────────────────
//  CAROUSEL — rangée horizontale prête à poser n'importe où
// ───────────────────────────────────────────────────────────────────

class GomorWidgetCarousel extends StatelessWidget {
  final List<Widget> children;
  final EdgeInsets padding;
  final double height;

  const GomorWidgetCarousel({
    super.key,
    required this.children,
    this.padding = const EdgeInsets.symmetric(horizontal: 2),
    this.height = 168,
  });

  @override
  Widget build(BuildContext context) {
    if (children.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: height,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: padding,
        itemCount: children.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (_, i) => _CarouselEntry(
          index: i,
          child: children[i],
        ),
      ),
    );
  }
}

class _CarouselEntry extends StatefulWidget {
  final Widget child;
  final int index;
  const _CarouselEntry({required this.child, required this.index});

  @override
  State<_CarouselEntry> createState() => _CarouselEntryState();
}

class _CarouselEntryState extends State<_CarouselEntry>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 480),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0.12, 0),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _c, curve: Curves.easeOutCubic));
    Future.delayed(Duration(milliseconds: 60 * widget.index), () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: widget.child,
      ),
    );
  }
}




// ═══════════════════════════════════════════════════════════════════
//  AVATAR ENFANT — photo si dispo, sinon illustration selon le sexe
// ═══════════════════════════════════════════════════════════════════

class GomorChildAvatar extends StatelessWidget {
  final String? photoUrl;
  final String sexe;           // "M" | "F"
  final double size;
  final Color accent;
  final bool ring;

  const GomorChildAvatar({
    super.key,
    this.photoUrl,
    this.sexe = "M",
    this.size = 44,
    required this.accent,
    this.ring = false,
  });

  @override
  Widget build(BuildContext context) {
    final inner = _buildInner();
    if (!ring) return inner;

    return Container(
      padding: const EdgeInsets.all(2.5),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          colors: [accent, accent.withValues(alpha: 0.5)],
        ),
      ),
      child: Container(
        padding: const EdgeInsets.all(2),
        decoration: const BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
        ),
        child: inner,
      ),
    );
  }

  Widget _buildInner() {
    final u = photoUrl;
    if (u != null && u.isNotEmpty) {
      if (u.startsWith('data:')) {
        final comma = u.indexOf(',');
        if (comma > 0) {
          try {
            final bytes = base64Decode(u.substring(comma + 1));
            return _round(
              Image.memory(
                bytes, width: size, height: size, fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => _illustrationFallback(),
              ),
            );
          } catch (_) {
            return _illustrationFallback();
          }
        }
      }
      return _round(
        Image.network(
          u, width: size, height: size, fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _illustrationFallback(),
        ),
      );
    }
    return _illustrationFallback();
  }

  Widget _round(Widget child) => ClipRRect(
        borderRadius: BorderRadius.circular(size / 2),
        child: child,
      );

  Widget _illustrationFallback() {
    final isFemale = sexe.toUpperCase() == "F";
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: accent.withValues(alpha: 0.10),
      ),
      alignment: Alignment.center,
      child: Icon(
        isFemale ? Icons.face_3_rounded : Icons.face_6_rounded,
        size: size * 0.72,
        color: accent,
      ),
    );
  }
}




// ═══════════════════════════════════════════════════════════════════
//  AVATAR ENSEIGNANT — photo si dispo, sinon illustration Gomor
// ═══════════════════════════════════════════════════════════════════

class GomorTeacherAvatar extends StatelessWidget {
  /// Photo encodée base64 (sans préfixe `data:`). Si null ou vide,
  /// l'illustration Gomor de repli est affichée.
  final String? photoB64;
  final double size;
  final bool ring;

  const GomorTeacherAvatar({
    super.key,
    this.photoB64,
    this.size = 52,
    this.ring = false,
  });

  @override
  Widget build(BuildContext context) {
    final inner = _buildInner();
    if (!ring) return inner;

    return Container(
      padding: const EdgeInsets.all(2.5),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          colors: [
            AppColors.parentPrimary,
            AppColors.parentPrimary.withValues(alpha: 0.5),
          ],
        ),
      ),
      child: Container(
        padding: const EdgeInsets.all(2),
        decoration: const BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
        ),
        child: inner,
      ),
    );
  }

  Widget _buildInner() {
    final b64 = photoB64;
    if (b64 != null && b64.isNotEmpty) {
      try {
        final bytes = base64Decode(b64);
        return ClipRRect(
          borderRadius: BorderRadius.circular(size / 2),
          child: Image.memory(
            bytes,
            width: size,
            height: size,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) => _illustration(),
          ),
        );
      } catch (_) {
        return _illustration();
      }
    }
    return _illustration();
  }

  Widget _illustration() {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: AppColors.parentSoft,
      ),
      clipBehavior: Clip.antiAlias,
      child: FittedBox(
        fit: BoxFit.cover,
        child: TeacherProfilIllustration(size: size * 2, radius: 0),
      ),
    );
  }
}
// ═══════════════════════════════════════════════════════════════════
//  AVATAR ÉTABLISSEMENT — logo si dispo, sinon icône d'école
// ═══════════════════════════════════════════════════════════════════

class GomorEtabAvatar extends StatelessWidget {
  final String? logoUrl;
  final String nom;
  final double size;
  final bool isActive;

  const GomorEtabAvatar({
    super.key,
    this.logoUrl,
    required this.nom,
    this.size = 48,
    this.isActive = false,
  });

  @override
  Widget build(BuildContext context) {
    final hasLogo = logoUrl != null && logoUrl!.isNotEmpty;
    final gradient = isActive
        ? AppGradients.parentHero
        : const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFF3F4F6), Color(0xFFE5E7EB)],
          );

    if (hasLogo) {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(size * 0.3),
          color: Colors.white,
          border: Border.all(
            color: isActive
                ? AppColors.parentPrimary.withValues(alpha: 0.5)
                : AppColors.divider,
            width: isActive ? 2 : 1,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: Image.network(
          logoUrl!,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallback(gradient),
        ),
      );
    }

    return _fallback(gradient);
  }

  Widget _fallback(Gradient gradient) {
    // Initiales de l'établissement comme repli élégant
    final initiales = _initiales(nom);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(size * 0.3),
      ),
      alignment: Alignment.center,
      child: initiales.isNotEmpty
          ? Text(
              initiales,
              style: TextStyle(
                color: isActive ? Colors.white : AppColors.textSecondary,
                fontSize: size * 0.36,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.5,
              ),
            )
          : Icon(
              Icons.school_rounded,
              color: isActive ? Colors.white : AppColors.textSecondary,
              size: size * 0.5,
            ),
    );
  }

  static String _initiales(String nom) {
    final parts = nom.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty) return '';
    if (parts.length == 1) {
      return parts.first.length >= 2
          ? parts.first.substring(0, 2).toUpperCase()
          : parts.first.toUpperCase();
    }
    return '${parts.first[0]}${parts[1][0]}'.toUpperCase();
  }
}










