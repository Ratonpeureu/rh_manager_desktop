// lib/features/parent/presentation/screens/parent_shell.dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  SHELL PARENT — bottom nav flottante, largeurs dynamiques
// ═══════════════════════════════════════════════════════════════════

class ParentShell extends ConsumerWidget {
  final Widget child;
  const ParentShell({super.key, required this.child});

  static const _routes = <String>[
    '/parent',
    '/parent/messages',
    '/parent/notifications',
    '/parent/settings',
  ];

  static const _childrenPrefixes = <String>[
    '/parent/child',
    '/parent/link-child',
    '/parent/convocations',
    '/parent/evenements',
    '/parent/signatures',
  ];

  int _indexForLocation(String location) {
    for (int i = _routes.length - 1; i >= 1; i--) {
      if (location.startsWith(_routes[i])) return i;
    }
    if (location == '/parent') return 0;
    for (final p in _childrenPrefixes) {
      if (location.startsWith(p)) return 0;
    }
    return 0;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final location = GoRouterState.of(context).matchedLocation;
    final currentIndex = _indexForLocation(location);

    final filtresAsync = ref.watch(notifsFiltresProvider);
    final unreadCount = filtresAsync.maybeWhen(
      data: (f) {
        final cpt = f['compteurs'] as Map?;
        return (cpt?['non_lues'] as int?) ?? 0;
      },
      orElse: () => 0,
    );

    return Scaffold(
      extendBody: true,
      body: child,
      bottomNavigationBar: _ModernBottomNav(
        currentIndex: currentIndex,
        unreadCount: unreadCount,
        onTap: (i) => context.go(_routes[i]),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BOTTOM NAV — l'item actif prend ~1.6× la place des inactifs
// ═══════════════════════════════════════════════════════════════════

class _ModernBottomNav extends StatelessWidget {
  final int currentIndex;
  final int unreadCount;
  final ValueChanged<int> onTap;

  const _ModernBottomNav({
    required this.currentIndex,
    required this.unreadCount,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Padding(
      padding: EdgeInsets.fromLTRB(12, 0, 12, 12 + bottomInset),
      child: Container(
        height: 66,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xxl),
          border: Border.all(
            color: AppColors.divider.withValues(alpha: 0.7),
          ),
          boxShadow: [
            BoxShadow(
              color: AppColors.parentPrimary.withValues(alpha: 0.14),
              blurRadius: 26,
              offset: const Offset(0, 12),
              spreadRadius: -4,
            ),
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final total = constraints.maxWidth;
            // ── Actif = 2.2× / Inactif = 1× ────────────────
            const activeFlex = 2.2;
            const inactiveFlex = 1.0;
            const totalFlex = activeFlex + inactiveFlex * 3;
            final activeWidth = total * (activeFlex / totalFlex);
            final inactiveWidth = total * (inactiveFlex / totalFlex);

            final items = <Widget>[
              _NavItem(
                icon: Icons.family_restroom_outlined,
                activeIcon: Icons.family_restroom_rounded,
                label: 'Enfants',
                active: currentIndex == 0,
                onTap: () => onTap(0),
              ),
              _NavItem(
                icon: Icons.chat_bubble_outline_rounded,
                activeIcon: Icons.chat_bubble_rounded,
                label: 'Messages',
                active: currentIndex == 1,
                onTap: () => onTap(1),
              ),
              _NavItem(
                icon: Icons.notifications_none_rounded,
                activeIcon: Icons.notifications_rounded,
                label: 'Alertes',
                active: currentIndex == 2,
                badgeCount: unreadCount,
                onTap: () => onTap(2),
              ),
              _NavItem(
                icon: Icons.settings_outlined,
                activeIcon: Icons.settings_rounded,
                label: 'Réglages',
                active: currentIndex == 3,
                onTap: () => onTap(3),
              ),
            ];

            return Row(
              children: [
                for (int i = 0; i < items.length; i++)
                  SizedBox(
                    width: currentIndex == i ? activeWidth : inactiveWidth,
                    child: items[i],
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ITEM — icône + label borné, jamais d'overflow
// ═══════════════════════════════════════════════════════════════════

class _NavItem extends StatefulWidget {
  final IconData icon;
  final IconData activeIcon;
  final String label;
  final bool active;
  final int? badgeCount;
  final VoidCallback onTap;

  const _NavItem({
    required this.icon,
    required this.activeIcon,
    required this.label,
    required this.active,
    required this.onTap,
    this.badgeCount,
  });

  @override
  State<_NavItem> createState() => _NavItemState();
}

class _NavItemState extends State<_NavItem>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pressCtrl;

  @override
  void initState() {
    super.initState();
    _pressCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 140),
      lowerBound: 0.94,
      upperBound: 1.0,
      value: 1.0,
    );
  }

  @override
  void dispose() {
    _pressCtrl.dispose();
    super.dispose();
  }

  Future<void> _handleTap() async {
    HapticFeedback.lightImpact();
    await _pressCtrl.reverse();
    if (mounted) await _pressCtrl.forward();
    widget.onTap();
  }

  @override
  Widget build(BuildContext context) {
    final active = widget.active;
    final badge = widget.badgeCount ?? 0;

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: _handleTap,
        child: Center(
          child: ScaleTransition(
            scale: _pressCtrl,
            // FittedBox : au pire des cas, tout rétrécit plutôt que déborder.
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 260),
                curve: Curves.easeOutCubic,
                padding: EdgeInsets.symmetric(
                  horizontal: active ? 12 : 10,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  gradient: active ? AppGradients.parentHero : null,
                  borderRadius: BorderRadius.circular(AppRadius.xl),
                  boxShadow: active
                      ? AppShadows.colored(
                          AppColors.parentPrimary,
                          alpha: 0.35,
                        )
                      : null,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Stack(
                      clipBehavior: Clip.none,
                      children: [
                        AnimatedSwitcher(
                          duration: const Duration(milliseconds: 220),
                          transitionBuilder: (child, anim) =>
                              ScaleTransition(
                            scale: anim,
                            child: FadeTransition(
                              opacity: anim,
                              child: child,
                            ),
                          ),
                          child: Icon(
                            active ? widget.activeIcon : widget.icon,
                            key: ValueKey(active),
                            size: 22,
                            color: active
                                ? Colors.white
                                : AppColors.textSecondary,
                          ),
                        ),
                        if (badge > 0)
                          Positioned(
                            top: -6,
                            right: -8,
                            child: _PulsingBadge(count: badge),
                          ),
                      ],
                    ),
                    AnimatedSize(
                      duration: const Duration(milliseconds: 260),
                      curve: Curves.easeOutCubic,
                      alignment: Alignment.centerLeft,
                      child: active
                          ? Padding(
                              padding: const EdgeInsets.only(left: 8),
                              child: Text(
                                widget.label,
                                maxLines: 1,
                                softWrap: false,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                  color: Colors.white,
                                ),
                              ),
                            )
                          : const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BADGE PULSANT
// ═══════════════════════════════════════════════════════════════════

class _PulsingBadge extends StatefulWidget {
  final int count;
  const _PulsingBadge({required this.count});

  @override
  State<_PulsingBadge> createState() => _PulsingBadgeState();
}

class _PulsingBadgeState extends State<_PulsingBadge>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);
    _scale = Tween<double>(begin: 1.0, end: 1.12).animate(
      CurvedAnimation(parent: _ctrl, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final label = widget.count > 99 ? '99+' : '${widget.count}';

    return ScaleTransition(
      scale: _scale,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
        constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFFF5757), Color(0xFFE13D3D)],
          ),
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: Colors.white, width: 1.6),
          boxShadow: [
            BoxShadow(
              color: AppColors.danger.withValues(alpha: 0.45),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: const TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w800,
            color: Colors.white,
            letterSpacing: 0.1,
            height: 1.1,
          ),
        ),
      ),
    );
  }
}