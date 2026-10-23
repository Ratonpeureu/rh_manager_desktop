// lib/features/teacher/presentation/screens/messages_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../../core/widgets/gomor_widgets.dart';
import '../../../../core/widgets/sheet_helpers.dart';
import '../../../../core/widgets/teacher_widgets.dart';
import '../providers/teacher_providers.dart';
import 'dart:async';
// ═══════════════════════════════════════════════════════════════════
//  MESSAGERIE ENSEIGNANT
//  ▸ Hero illustré + KPI stats
//  ▸ Segmented tabs (Non lus / Tous)
//  ▸ Tag "NOUVEAU" dynamique sur non-lus
//  ▸ Avatar illustré par défaut
//  ▸ Thread moderne
// ═══════════════════════════════════════════════════════════════════

class MessagesScreen extends ConsumerStatefulWidget {
  const MessagesScreen({super.key});

  @override
  ConsumerState<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends ConsumerState<MessagesScreen> {
  String _filtre = 'tous'; // non_lus | tous

  @override
  Widget build(BuildContext context) {
    final convsAsync = ref.watch(conversationsEnseignantProvider);

    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: () async {
          ref.invalidate(conversationsEnseignantProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── HEADER ─────────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 100,
              backgroundColor: AppColors.teacherBg,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              automaticallyImplyLeading: false,
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(20, 0, 16, 14),
                title: convsAsync.maybeWhen(
                  data: (list) {
                    final nonLus = list.fold<int>(
                      0,
                      (s, c) =>
                          s + ((c as Map)['nb_non_lus'] as int? ?? 0),
                    );
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text(
                          'Messagerie',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.4,
                            color: AppColors.teacherInk,
                          ),
                        ),
                        Text(
                          nonLus > 0
                              ? '$nonLus message${nonLus > 1 ? 's' : ''} non lu${nonLus > 1 ? 's' : ''}'
                              : 'Tout est à jour',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: nonLus > 0
                                ? AppColors.danger
                                : AppColors.textMuted,
                          ),
                        ),
                      ],
                    );
                  },
                  orElse: () => const Text('Messagerie'),
                ),
              ),
            ),

            // ── SEGMENTED TABS ─────────────────────────────
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: _SegmentedTabs(
                  value: _filtre,
                  onChanged: (v) {
                    HapticFeedback.selectionClick();
                    setState(() => _filtre = v);
                  },
                  nbNonLus: convsAsync.maybeWhen(
                    data: (list) => list.fold<int>(
                      0,
                      (s, c) =>
                          s + ((c as Map)['nb_non_lus'] as int? ?? 0),
                    ),
                    orElse: () => 0,
                  ),
                ),
              ),
            ),

            // ── CONTENU ────────────────────────────────────
            convsAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: GomorSkeletonList(itemHeight: 96),
                ),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () =>
                      ref.invalidate(conversationsEnseignantProvider),
                ),
              ),
              data: (convs) {
                final list = convs.cast<Map<String, dynamic>>();
                final filtered = _filtre == 'non_lus'
                    ? list
                        .where((c) =>
                            ((c['nb_non_lus'] as int?) ?? 0) > 0)
                        .toList()
                    : list;

                if (filtered.isEmpty) {
                  return SliverFillRemaining(
                    hasScrollBody: false,
                    child: _EmptyState(filtre: _filtre),
                  );
                }

                final nonLusTotal = list.fold<int>(
                  0,
                  (s, c) => s + ((c['nb_non_lus'] as int?) ?? 0),
                );

                return SliverPadding(
                  padding: EdgeInsets.fromLTRB(
                    16,
                    4,
                    16,
                    kNavBottomInset(context) + 24,
                  ),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // ── HERO ILLUSTRÉ ────────────────
                      _MessagesHero(
                        total: list.length,
                        nonLus: nonLusTotal,
                      ),
                      const SizedBox(height: 14),

                      // ── LISTE CONVERSATIONS ──────────
                      for (int i = 0; i < filtered.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _FastFadeSlide(
                            delay: 30 * (i < 10 ? i : 10),
                            child: _ConversationTile(
                              data: filtered[i],
                              onTap: () => _openThread(filtered[i]),
                            ),
                          ),
                        ),
                    ]),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  void _openThread(Map<String, dynamic> conv) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      useSafeArea: true,
      builder: (_) => _ThreadSheet(conversation: conv),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SEGMENTED TABS
// ═══════════════════════════════════════════════════════════════════

class _SegmentedTabs extends StatelessWidget {
  final String value;
  final ValueChanged<String> onChanged;
  final int nbNonLus;

  const _SegmentedTabs({
    required this.value,
    required this.onChanged,
    required this.nbNonLus,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Row(
        children: [
          Expanded(
            child: _TabBtn(
              label: 'Non lus',
              icon: Icons.mark_chat_unread_rounded,
              active: value == 'non_lus',
              badge: nbNonLus,
              onTap: () => onChanged('non_lus'),
            ),
          ),
          Expanded(
            child: _TabBtn(
              label: 'Tous',
              icon: Icons.forum_rounded,
              active: value == 'tous',
              onTap: () => onChanged('tous'),
            ),
          ),
        ],
      ),
    );
  }
}

class _TabBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool active;
  final int? badge;
  final VoidCallback onTap;

  const _TabBtn({
    required this.label,
    required this.icon,
    required this.active,
    required this.onTap,
    this.badge,
  });

  @override
  Widget build(BuildContext context) {
    final showBadge = (badge ?? 0) > 0;
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.symmetric(vertical: 11),
        decoration: BoxDecoration(
          gradient: active ? AppGradients.teacherAccent : null,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          boxShadow: active
              ? AppShadows.colored(AppColors.teacherPrimary, alpha: 0.25)
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 15,
              color: active ? Colors.white : AppColors.textSecondary,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.1,
                color:
                    active ? Colors.white : AppColors.textSecondary,
              ),
            ),
            if (showBadge) ...[
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 6, vertical: 2),
                constraints: const BoxConstraints(minWidth: 18),
                decoration: BoxDecoration(
                  color: active
                      ? Colors.white.withValues(alpha: 0.25)
                      : AppColors.danger,
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                ),
                alignment: Alignment.center,
                child: Text(
                  badge! > 99 ? '99+' : '$badge',
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    color: active ? Colors.white : Colors.white,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO ILLUSTRÉ
// ═══════════════════════════════════════════════════════════════════

class _MessagesHero extends StatelessWidget {
  final int total;
  final int nonLus;

  const _MessagesHero({required this.total, required this.nonLus});

  @override
  Widget build(BuildContext context) {
    final allRead = nonLus == 0;

    return Container(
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
              right: -30,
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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 9, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.white
                                    .withValues(alpha: 0.22),
                                borderRadius: BorderRadius.circular(
                                    AppRadius.pill),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    allRead
                                        ? Icons.check_circle_rounded
                                        : Icons.mark_email_unread_rounded,
                                    color: Colors.white,
                                    size: 11,
                                  ),
                                  const SizedBox(width: 5),
                                  Text(
                                    allRead
                                        ? 'À JOUR'
                                        : 'NON LUS',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.9,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              'Messagerie parents',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.5,
                                height: 1.15,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              allRead
                                  ? 'Aucun message en attente de réponse'
                                  : '$nonLus message${nonLus > 1 ? 's' : ''} à lire',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color:
                                    Colors.white.withValues(alpha: 0.85),
                                fontSize: 11.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      // Illustration
                      const SizedBox(
                        width: 88,
                        height: 88,
                        child: FittedBox(
                          child: MessagerieIllustration(
                            size: 88,
                            animated: true,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // KPIs
                  Row(
                    children: [
                      Expanded(
                        child: _HeroKpi(
                          icon: Icons.forum_rounded,
                          label: 'Conversations',
                          value: '$total',
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _HeroKpi(
                          icon: Icons.mark_email_unread_rounded,
                          label: 'Non lus',
                          value: '$nonLus',
                          urgent: nonLus > 0,
                        ),
                      ),
                    ],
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

class _HeroKpi extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final bool urgent;

  const _HeroKpi({
    required this.icon,
    required this.label,
    required this.value,
    this.urgent = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: urgent
            ? Colors.white.withValues(alpha: 0.25)
            : Colors.white.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.2),
        ),
      ),
      child: Row(
        children: [
          Icon(icon, color: Colors.white, size: 16),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontSize: 9,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.7,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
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
//  TUILE CONVERSATION — avatar illustré + tag nouveau
// ═══════════════════════════════════════════════════════════════════

class _ConversationTile extends StatelessWidget {
  final Map<String, dynamic> data;
  final VoidCallback onTap;

  const _ConversationTile({required this.data, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final nonLus = (data['nb_non_lus'] as int?) ?? 0;
    final hasUnread = nonLus > 0;
    final parentNom = (data['parent_nom'] ?? '—').toString();
    final eleveNom = (data['eleve_nom'] ?? '').toString();
    final sujet = (data['sujet'] ?? '').toString();
    final apercu = (data['dernier_message'] ?? '').toString();
    final dateIso = data['derniere_date']?.toString();
    final deMoi = data['dernier_expediteur'] == 'etablissement';
    final photoB64 = data['parent_photo_b64'] as String?;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(
              color: hasUnread
                  ? AppColors.teacherPrimary.withValues(alpha: 0.4)
                  : AppColors.divider,
              width: hasUnread ? 1.6 : 1,
            ),
            boxShadow: hasUnread
                ? AppShadows.colored(AppColors.teacherPrimary,
                    alpha: 0.14)
                : AppShadows.soft,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── AVATAR — illustration ou photo ────────
              Stack(
                clipBehavior: Clip.none,
                children: [
                  // Avatar
                  GomorTeacherAvatar(
                    photoB64: photoB64,
                    size: 52,
                    ring: hasUnread,
                  ),
                  // Badge non-lus
                  if (hasUnread)
                    Positioned(
                      right: -4,
                      top: -4,
                      child: _PulsingBadge(count: nonLus),
                    ),
                ],
              ),
              const SizedBox(width: 12),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // ── Ligne 1 : nom + tag NOUVEAU + heure
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            parentNom,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: hasUnread
                                  ? FontWeight.w800
                                  : FontWeight.w700,
                              letterSpacing: -0.2,
                              color: AppColors.teacherInk,
                            ),
                          ),
                        ),
                        // TAG NOUVEAU dynamique
                        if (hasUnread) ...[
                          const SizedBox(width: 6),
                          _NewBadge(),
                        ],
                        const SizedBox(width: 6),
                        if (dateIso != null)
                          Text(
                            _formatRelative(dateIso),
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: hasUnread
                                  ? AppColors.teacherPrimary
                                  : AppColors.textMuted,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 3),

                    // ── Ligne 2 : enfant ───────────────────
                    if (eleveNom.isNotEmpty)
                      Row(
                        children: [
                          const Icon(
                            Icons.child_care_rounded,
                            size: 11,
                            color: AppColors.textMuted,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              eleveNom,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    const SizedBox(height: 8),

                    // ── Ligne 3 : sujet chip ────────────────
                    if (sujet.isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppColors.teacherSoft,
                          borderRadius: BorderRadius.circular(
                              AppRadius.pill),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.label_rounded,
                              size: 10,
                              color: AppColors.teacherPrimary,
                            ),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                sujet,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.3,
                                  color: AppColors.teacherPrimary,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 6),

                    // ── Ligne 4 : aperçu ────────────────────
                    Row(
                      children: [
                        if (deMoi) ...[
                          const Icon(
                            Icons.subdirectory_arrow_right_rounded,
                            size: 12,
                            color: AppColors.textMuted,
                          ),
                          const SizedBox(width: 4),
                        ],
                        Expanded(
                          child: Text(
                            apercu.isEmpty
                                ? 'Aucun message'
                                : apercu,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              height: 1.4,
                              fontWeight: hasUnread
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: hasUnread
                                  ? AppColors.teacherInk
                                  : AppColors.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: (hasUnread
                          ? AppColors.teacherPrimary
                          : AppColors.textMuted)
                      .withValues(alpha: 0.10),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(
                  Icons.arrow_forward_rounded,
                  size: 15,
                  color: hasUnread
                      ? AppColors.teacherPrimary
                      : AppColors.textMuted,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _formatRelative(String iso) {
    try {
      final d = DateTime.parse(iso);
      final now = DateTime.now();
      final diff = now.difference(d);
      if (diff.inMinutes < 1) return 'à l\'instant';
      if (diff.inHours < 1) return '${diff.inMinutes}min';
      if (diff.inDays < 1) return '${diff.inHours}h';
      if (diff.inDays < 7) return '${diff.inDays}j';
      return Formatters.date(iso);
    } catch (_) {
      return '';
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TAG "NOUVEAU"
// ═══════════════════════════════════════════════════════════════════

class _NewBadge extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFFF5757), Color(0xFFE13D3D)],
        ),
        borderRadius: BorderRadius.circular(AppRadius.pill),
        boxShadow: [
          BoxShadow(
            color: AppColors.danger.withValues(alpha: 0.3),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: const Text(
        'NOUVEAU',
        style: TextStyle(
          fontSize: 8,
          fontWeight: FontWeight.w900,
          color: Colors.white,
          letterSpacing: 0.6,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BADGE NON-LUS PULSANT
// ═══════════════════════════════════════════════════════════════════

class _PulsingBadge extends StatefulWidget {
  final int count;
  const _PulsingBadge({required this.count});

  @override
  State<_PulsingBadge> createState() => _PulsingBadgeState();
}

class _PulsingBadgeState extends State<_PulsingBadge>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1300),
    )..repeat(reverse: true);
    _scale = Tween<double>(begin: 1.0, end: 1.12).animate(
      CurvedAnimation(parent: _c, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final label = widget.count > 99 ? '99+' : '${widget.count}';
    return ScaleTransition(
      scale: _scale,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [Color(0xFFFF5757), Color(0xFFE13D3D)],
          ),
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: Colors.white, width: 1.8),
          boxShadow: [
            BoxShadow(
              color: AppColors.danger.withValues(alpha: 0.5),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 9.5,
            fontWeight: FontWeight.w800,
            height: 1.1,
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  EMPTY STATE ILLUSTRÉ
// ═══════════════════════════════════════════════════════════════════

class _EmptyState extends StatelessWidget {
  final String filtre;
  const _EmptyState({required this.filtre});

  @override
  Widget build(BuildContext context) {
    final isNonLus = filtre == 'non_lus';
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        24,
        40,
        24,
        kNavBottomInset(context) + 24,
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 6,
            child: SizedBox(
              width: 160,
              height: 160,
              child: FittedBox(
                child: MessagerieIllustration(size: 160),
              ),
            ),
          ),
          const SizedBox(height: 24),
          Text(
            isNonLus
                ? 'Aucun message non lu'
                : 'Aucune conversation',
            style: const TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.teacherInk,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 6),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              isNonLus
                  ? 'Vous êtes à jour. Les nouveaux messages arriveront ici.'
                  : 'Les conversations avec les parents apparaîtront ici.',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 12.5,
                color: AppColors.textSecondary,
                height: 1.45,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ANIMATION RAPIDE
// ═══════════════════════════════════════════════════════════════════

class _FastFadeSlide extends StatefulWidget {
  final Widget child;
  final int delay;
  const _FastFadeSlide({required this.child, this.delay = 0});

  @override
  State<_FastFadeSlide> createState() => _FastFadeSlideState();
}

class _FastFadeSlideState extends State<_FastFadeSlide>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
    );
    _fade = CurvedAnimation(parent: _c, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.04),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _c, curve: Curves.easeOutCubic));
    Future.delayed(Duration(milliseconds: widget.delay), () {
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
      child: SlideTransition(position: _slide, child: widget.child),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  THREAD SHEET
// ═══════════════════════════════════════════════════════════════════

class _ThreadSheet extends ConsumerStatefulWidget {
  final Map<String, dynamic> conversation;

  const _ThreadSheet({required this.conversation});

  @override
  ConsumerState<_ThreadSheet> createState() => _ThreadSheetState();
}

class _ThreadSheetState extends ConsumerState<_ThreadSheet> {
  final _scrollCtrl = ScrollController();
  final _messageCtrl = TextEditingController();
  final _focus = FocusNode();
  bool _sending = false;

  String get _parentId => widget.conversation['parent_id'] as String;
  String get _eleveId => widget.conversation['eleve_id'] as String;

  Timer? _poll;

  @override
  void initState() {
    super.initState();
    _messageCtrl.addListener(() => setState(() {}));
    WidgetsBinding.instance.addPostFrameCallback((_) => _markRead());
    _poll = Timer.periodic(const Duration(seconds: 8), (_) {
      if (!mounted) return;
      ref.invalidate(conversationMessagesProvider((
        parentId: _parentId, eleveId: _eleveId,
      )));
    });
  }

  @override
  void dispose() {
    _poll?.cancel();
    _scrollCtrl.dispose();
    _messageCtrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  Future<void> _markRead() async {
    try {
      await ref.read(teacherRepositoryProvider).marquerConversationLue(
            parentId: _parentId,
            eleveId: _eleveId,
          );
      ref.invalidate(conversationsEnseignantProvider);
    } catch (_) {}
  }

  void _scrollBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 240),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _envoyer() async {
    final txt = _messageCtrl.text.trim();
    if (txt.isEmpty || _sending) return;

    setState(() => _sending = true);
    try {
      await ref.read(teacherRepositoryProvider).repondreConversation(
            parentId: _parentId,
            eleveId: _eleveId,
            contenu: txt,
          );
      _messageCtrl.clear();
      _focus.unfocus();
      ref.invalidate(conversationMessagesProvider((
        parentId: _parentId,
        eleveId: _eleveId,
      )));
      ref.invalidate(conversationsEnseignantProvider);
      _scrollBottom();
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final threadAsync = ref.watch(conversationMessagesProvider((
      parentId: _parentId,
      eleveId: _eleveId,
    )));
    final parentNom = (widget.conversation['parent_nom'] ?? '—').toString();
    final eleveNom = (widget.conversation['eleve_nom'] ?? '').toString();
    final sujet = (widget.conversation['sujet'] ?? 'Message').toString();
    final photoB64 =
        widget.conversation['parent_photo_b64'] as String?;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.92,
        maxChildSize: 0.96,
        minChildSize: 0.5,
        expand: false,
        builder: (_, __) => Column(
          children: [
            const SizedBox(height: 10),
            Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.divider,
                borderRadius: BorderRadius.circular(99),
              ),
            ),
            const SizedBox(height: 14),

            // ── Header ────────────────────────────────
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                children: [
                  GomorTeacherAvatar(
                    photoB64: photoB64,
                    size: 48,
                    ring: true,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          parentNom,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                            color: AppColors.teacherInk,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            if (eleveNom.isNotEmpty) ...[
                              Flexible(
                                child: Text(
                                  eleveNom,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.teacherPrimary,
                                  ),
                                ),
                              ),
                              const Text(
                                ' · ',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.teacherPrimary,
                                ),
                              ),
                            ],
                            Flexible(
                              child: Text(
                                sujet,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textMuted,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => Navigator.pop(context),
                      child: const Padding(
                        padding: EdgeInsets.all(8),
                        child: Icon(Icons.close_rounded, size: 18),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            const Divider(height: 1, color: AppColors.divider),

            // ── Thread ────────────────────────────────
            Expanded(
              child: threadAsync.when(
                loading: () => const Center(
                  child: GomorLoading(color: AppColors.teacherPrimary),
                ),
                error: (e, _) => GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(
                    conversationMessagesProvider((
                      parentId: _parentId,
                      eleveId: _eleveId,
                    )),
                  ),
                ),
                data: (thread) {
                  if (thread.isEmpty) {
                    return const Center(
                      child: TeacherEmpty(
                        icon: Icons.forum_outlined,
                        message: 'Aucun message',
                      ),
                    );
                  }
                  WidgetsBinding.instance
                      .addPostFrameCallback((_) => _scrollBottom());
                  return ListView.builder(
                    controller: _scrollCtrl,
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                    itemCount: thread.length,
                    itemBuilder: (_, i) {
                      final m = thread[i] as Map<String, dynamic>;
                      final isMine = m['de_moi'] == true ||
                          m['expediteur_type'] == 'etablissement';
                      return Padding(
                        padding: EdgeInsets.only(
                          bottom: i < thread.length - 1 ? 12 : 0,
                        ),
                        child: _Bubble(message: m, isMine: isMine),
                      );
                    },
                  );
                },
              ),
            ),

            // ── Composer ──────────────────────────────
            _Composer(
              controller: _messageCtrl,
              focusNode: _focus,
              sending: _sending,
              onSend: _envoyer,
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BULLE
// ═══════════════════════════════════════════════════════════════════

class _Bubble extends StatelessWidget {
  final Map<String, dynamic> message;
  final bool isMine;

  const _Bubble({required this.message, required this.isMine});

  @override
  Widget build(BuildContext context) {
    final contenu = (message['contenu'] ?? '').toString();
    final date = message['created_at']?.toString();

    return Row(
      mainAxisAlignment:
          isMine ? MainAxisAlignment.end : MainAxisAlignment.start,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (!isMine) ...[
          Container(
            width: 30,
            height: 30,
            margin: const EdgeInsets.only(right: 8),
            decoration: BoxDecoration(
              gradient: AppGradients.teacherSoftGradient,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.person_rounded,
              size: 15,
              color: AppColors.teacherPrimary,
            ),
          ),
        ],
        Flexible(
          child: Container(
            padding: const EdgeInsets.symmetric(
                horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              gradient: isMine ? AppGradients.teacherAccent : null,
              color: isMine ? null : AppColors.surfaceAlt,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(16),
                topRight: const Radius.circular(16),
                bottomLeft: Radius.circular(isMine ? 16 : 4),
                bottomRight: Radius.circular(isMine ? 4 : 16),
              ),
              border:
                  isMine ? null : Border.all(color: AppColors.divider),
              boxShadow: isMine
                  ? AppShadows.colored(AppColors.teacherPrimary,
                      alpha: 0.25)
                  : null,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  contenu,
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.4,
                    fontWeight: FontWeight.w500,
                    color: isMine
                        ? Colors.white
                        : AppColors.teacherInk,
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      date != null ? Formatters.dateTime(date) : '',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: isMine
                            ? Colors.white.withValues(alpha: 0.75)
                            : AppColors.textMuted,
                      ),
                    ),
                    if (isMine) ...[
                      const SizedBox(width: 6),
                      Icon(
                        message['lu'] == true
                            ? Icons.done_all_rounded
                            : Icons.done_rounded,
                        size: 12,
                        color: Colors.white.withValues(alpha: 0.85),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  COMPOSER
// ═══════════════════════════════════════════════════════════════════

class _Composer extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final bool sending;
  final VoidCallback onSend;

  const _Composer({
    required this.controller,
    required this.focusNode,
    required this.sending,
    required this.onSend,
  });

  @override
  Widget build(BuildContext context) {
    final canSend = controller.text.trim().isNotEmpty && !sending;

    return Container(
      padding: EdgeInsets.fromLTRB(
        14,
        10,
        14,
        12 + MediaQuery.of(context).padding.bottom,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppColors.divider)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: AppColors.teacherSoft,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(
                  color:
                      AppColors.teacherPrimary.withValues(alpha: 0.15),
                ),
              ),
              child: TextField(
                controller: controller,
                focusNode: focusNode,
                minLines: 1,
                maxLines: 5,
                textCapitalization: TextCapitalization.sentences,
                keyboardType: TextInputType.multiline,
                style: const TextStyle(
                  fontSize: 14,
                  height: 1.35,
                  fontWeight: FontWeight.w500,
                  color: AppColors.teacherInk,
                ),
                decoration: const InputDecoration(
                  hintText: 'Écrire un message…',
                  hintStyle: TextStyle(
                    fontSize: 14,
                    color: AppColors.textMuted,
                    fontWeight: FontWeight.w500,
                  ),
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: canSend ? onSend : null,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                gradient: canSend ? AppGradients.teacherAccent : null,
                color: canSend ? null : AppColors.divider,
                shape: BoxShape.circle,
                boxShadow: canSend
                    ? AppShadows.colored(AppColors.teacherPrimary,
                        alpha: 0.35)
                    : null,
              ),
              alignment: Alignment.center,
              child: sending
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2.2,
                      ),
                    )
                  : Icon(
                      Icons.send_rounded,
                      color: canSend
                          ? Colors.white
                          : AppColors.textMuted,
                      size: 20,
                    ),
            ),
          ),
        ],
      ),
    );
  }
}