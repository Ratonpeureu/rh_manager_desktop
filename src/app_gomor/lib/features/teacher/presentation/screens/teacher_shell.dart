import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../providers/teacher_providers.dart';
import 'dart:async';

class TeacherShell extends ConsumerStatefulWidget {
  final Widget child;
  const TeacherShell({super.key, required this.child});

  @override
  ConsumerState<TeacherShell> createState() => _TeacherShellState();
}

class _TeacherShellState extends ConsumerState<TeacherShell>
    with WidgetsBindingObserver {
  static const _routes = <String>[
    '/teacher',
    '/teacher/messages',
    '/teacher/convocations',
    '/teacher/settings',
  ];

  Timer? _poll;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Rafraîchit la liste des conversations toutes les 20 s
    _poll = Timer.periodic(const Duration(seconds: 20), (_) {
      if (mounted) ref.invalidate(conversationsEnseignantProvider);
    });
  }

  @override
  void dispose() {
    _poll?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  // Quand l'app revient au premier plan (ex: tap sur la notif)
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.invalidate(conversationsEnseignantProvider);
    }
  }

  int _indexFor(String loc) {
    if (loc.startsWith('/teacher/messages')) return 1;
    if (loc.startsWith('/teacher/convocations')) return 2;
    if (loc.startsWith('/teacher/settings')) return 3;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final loc = GoRouterState.of(context).matchedLocation;
    final idx = _indexFor(loc);
    final unread = ref.watch(unreadConversationsProvider);

    return Scaffold(
      extendBody: true,
      body: widget.child,
      bottomNavigationBar: _TeacherBottomNav(
        currentIndex: idx,
        unreadMessages: unread,
        onTap: (i) {
          if (i == 1) ref.invalidate(conversationsEnseignantProvider);
          context.go(_routes[i]);
        },
      ),
    );
  }
}

class _TeacherBottomNav extends StatelessWidget {
  final int currentIndex;
  final int unreadMessages;
  final ValueChanged<int> onTap;
  const _TeacherBottomNav({
    required this.currentIndex,
    required this.unreadMessages,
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
          border: Border.all(color: AppColors.divider.withValues(alpha: 0.7)),
          boxShadow: [
            BoxShadow(
              color: AppColors.teacherPrimary.withValues(alpha: 0.14),
              blurRadius: 26,
              offset: const Offset(0, 12),
              spreadRadius: -4,
            ),
          ],
        ),
        child: LayoutBuilder(builder: (context, c) {
          final total = c.maxWidth;
          const activeFlex = 2.2;
          const inactiveFlex = 1.0;
          const totalFlex = activeFlex + inactiveFlex * 3;
          final activeW = total * (activeFlex / totalFlex);
          final inactiveW = total * (inactiveFlex / totalFlex);

          final items = <Widget>[
            _NavItem(
              icon: Icons.class_outlined,
              activeIcon: Icons.class_rounded,
              label: 'Classes',
              active: currentIndex == 0,
              onTap: () => onTap(0),
            ),
            _NavItem(
              icon: Icons.chat_bubble_outline_rounded,
              activeIcon: Icons.chat_bubble_rounded,
              label: 'Messages',
              active: currentIndex == 1,
              badgeCount: unreadMessages,
              onTap: () => onTap(1),
            ),
            _NavItem(
              icon: Icons.event_available_outlined,
              activeIcon: Icons.event_available_rounded,
              label: 'Convocations',
              active: currentIndex == 2,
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
                  width: currentIndex == i ? activeW : inactiveW,
                  child: items[i],
                ),
            ],
          );
        }),
      ),
    );
  }
}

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
  late final AnimationController _press;

  @override
  void initState() {
    super.initState();
    _press = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 140),
      lowerBound: 0.94,
      upperBound: 1.0,
      value: 1.0,
    );
  }

  @override
  void dispose() {
    _press.dispose();
    super.dispose();
  }

  Future<void> _tap() async {
    HapticFeedback.lightImpact();
    await _press.reverse();
    if (mounted) await _press.forward();
    widget.onTap();
  }

  @override
  Widget build(BuildContext context) {
    final active = widget.active;
    final badge = widget.badgeCount ?? 0;

    // gradient teacher pour l'item actif
    const teacherGradient = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xFF16A67A), Color(0xFF0A5B42)],
    );

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: _tap,
        child: Center(
          child: ScaleTransition(
            scale: _press,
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
                  gradient: active ? teacherGradient : null,
                  borderRadius: BorderRadius.circular(AppRadius.xl),
                  boxShadow: active
                      ? AppShadows.colored(AppColors.teacherPrimary, alpha: 0.35)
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
                          child: Icon(
                            active ? widget.activeIcon : widget.icon,
                            key: ValueKey(active),
                            size: 22,
                            color: active ? Colors.white : AppColors.textSecondary,
                          ),
                        ),
                        if (badge > 0)
                          Positioned(
                            top: -6, right: -8,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 5, vertical: 1),
                              constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                              decoration: BoxDecoration(
                                gradient: const LinearGradient(colors: [
                                  Color(0xFFFF5757), Color(0xFFE13D3D),
                                ]),
                                borderRadius: BorderRadius.circular(99),
                                border: Border.all(color: Colors.white, width: 1.6),
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                badge > 99 ? '99+' : '$badge',
                                style: const TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    AnimatedSize(
                      duration: const Duration(milliseconds: 260),
                      curve: Curves.easeOutCubic,
                      child: active
                          ? Padding(
                              padding: const EdgeInsets.only(left: 8),
                              child: Text(
                                widget.label,
                                maxLines: 1,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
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