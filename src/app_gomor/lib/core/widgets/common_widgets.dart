// lib/core/widgets/common_widgets.dart
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';
import '../theme/app_theme.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉTATS
// ═══════════════════════════════════════════════════════════════════

class GomorLoading extends StatelessWidget {
  final Color? color;
  const GomorLoading({super.key, this.color});

  @override
  Widget build(BuildContext context) {
    final c = color ?? Theme.of(context).colorScheme.primary;
    return Center(
      child: SizedBox(
        width: 42, height: 42,
        child: CircularProgressIndicator(strokeWidth: 3, color: c),
      ),
    );
  }
}

class GomorSkeletonList extends StatelessWidget {
  final int count;
  final double itemHeight;
  const GomorSkeletonList({super.key, this.count = 6, this.itemHeight = 88});

  @override
  Widget build(BuildContext context) {
    return Shimmer.fromColors(
      baseColor: AppColors.divider.withValues(alpha: 0.7),
      highlightColor: Colors.white,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: count,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (_, __) => Container(
          height: itemHeight,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
          ),
        ),
      ),
    );
  }
}

class GomorSkeletonCard extends StatelessWidget {
  final double height;
  const GomorSkeletonCard({super.key, this.height = 140});

  @override
  Widget build(BuildContext context) {
    return Shimmer.fromColors(
      baseColor: AppColors.divider.withValues(alpha: 0.7),
      highlightColor: Colors.white,
      child: Container(
        height: height,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xxl),
        ),
      ),
    );
  }
}

class GomorErrorView extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;
  const GomorErrorView({super.key, required this.message, this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: [
                  AppColors.dangerSoft, AppColors.dangerSoft.withValues(alpha: 0.5),
                ]),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.cloud_off_rounded, size: 46, color: AppColors.danger),
            ),
            const SizedBox(height: 18),
            Text(
              'Oups, une erreur',
              style: Theme.of(context).textTheme.titleLarge,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.textSecondary)),
            if (onRetry != null) ...[
              const SizedBox(height: 20),
              FilledButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: const Text('Réessayer'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class GomorEmptyView extends StatelessWidget {
  final String message;
  final String? subtitle;
  final IconData icon;
  final Color? iconColor;
  const GomorEmptyView({
    super.key,
    required this.message,
    this.subtitle,
    this.icon = Icons.inbox_rounded,
    this.iconColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = iconColor ?? Theme.of(context).colorScheme.primary;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [c.withValues(alpha: 0.15), c.withValues(alpha: 0.05)],
                ),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 52, color: c),
            ),
            const SizedBox(height: 20),
            Text(message, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
            if (subtitle != null) ...[
              const SizedBox(height: 6),
              Text(subtitle!, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            ],
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BADGES
// ═══════════════════════════════════════════════════════════════════

class GomorBadge extends StatelessWidget {
  final String label;
  final Color color;
  final IconData? icon;
  final bool gradient;

  const GomorBadge({
    super.key,
    required this.label,
    required this.color,
    this.icon,
    this.gradient = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        gradient: gradient ? LinearGradient(colors: [color, color.withValues(alpha: 0.75)]) : null,
        color: gradient ? null : color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: gradient ? Colors.white : color),
            const SizedBox(width: 5),
          ],
          Text(
            label,
            style: TextStyle(
              color: gradient ? Colors.white : color,
              fontSize: 11.5, fontWeight: FontWeight.w800, letterSpacing: 0.2,
            ),
          ),
        ],
      ),
    );
  }
}

class GomorXpPill extends StatelessWidget {
  final int level;
  final int xp;
  const GomorXpPill({super.key, required this.level, required this.xp});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFFFF3D6), Color(0xFFFFE0A3)],
        ),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.bolt_rounded, size: 15, color: Color(0xFFCE8B10)),
          const SizedBox(width: 4),
          Text(
            'Level $level',
            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Color(0xFF7A5210)),
          ),
          const SizedBox(width: 6),
          Container(width: 3, height: 3, decoration: const BoxDecoration(color: Color(0xFF7A5210), shape: BoxShape.circle)),
          const SizedBox(width: 6),
          Text(
            '$xp XP',
            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFF7A5210)),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SECTION TITLE
// ═══════════════════════════════════════════════════════════════════

class GomorSectionTitle extends StatelessWidget {
  final String title;
  final String? subtitle;
  final Widget? trailing;
  const GomorSectionTitle({super.key, required this.title, this.subtitle, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 24, 2, 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: Theme.of(context).textTheme.titleLarge),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(subtitle!, style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted, fontWeight: FontWeight.w600)),
                ],
              ],
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  AVATAR
// ═══════════════════════════════════════════════════════════════════

class GomorAvatar extends StatelessWidget {
  final String? url;
  final String fallbackText;
  final double size;
  final Color color;
  final bool ring;
  final Color? ringColor;

  const GomorAvatar({
    super.key,
    this.url,
    required this.fallbackText,
    this.size = 44,
    required this.color,
    this.ring = false,
    this.ringColor,
  });

  @override
  Widget build(BuildContext context) {
    final avatar = _buildInner();
    if (!ring) return avatar;

    final rc = ringColor ?? AppColors.accentYellow;
    return Container(
      padding: const EdgeInsets.all(2.5),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(colors: [rc, rc.withValues(alpha: 0.5)]),
      ),
      child: Container(
        padding: const EdgeInsets.all(2),
        decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
        child: avatar,
      ),
    );
  }

  Widget _buildInner() {
    if (url != null && url!.isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(size / 2),
        child: Image.network(
          url!, width: size, height: size, fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallback(),
        ),
      );
    }
    return _fallback();
  }

  Widget _fallback() => Container(
    width: size, height: size,
    decoration: BoxDecoration(
      gradient: LinearGradient(colors: [color.withValues(alpha: 0.25), color.withValues(alpha: 0.15)]),
      shape: BoxShape.circle,
    ),
    alignment: Alignment.center,
    child: Text(
      fallbackText,
      style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: size * 0.38),
    ),
  );
}

// ═══════════════════════════════════════════════════════════════════
//  ICON BADGE
// ═══════════════════════════════════════════════════════════════════

class GomorIconBadge extends StatelessWidget {
  final IconData icon;
  final Color color;
  final double size;
  final bool filled;
  const GomorIconBadge({
    super.key,
    required this.icon,
    required this.color,
    this.size = 44,
    this.filled = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size, height: size,
      decoration: BoxDecoration(
        gradient: filled ? LinearGradient(colors: [color, color.withValues(alpha: 0.75)]) : null,
        color: filled ? null : color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(size * 0.32),
      ),
      alignment: Alignment.center,
      child: Icon(icon, size: size * 0.5, color: filled ? Colors.white : color),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  STAT TILE
// ═══════════════════════════════════════════════════════════════════

class GomorStatTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  final VoidCallback? onTap;
  final bool outlined;

  const GomorStatTile({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
    this.onTap,
    this.outlined = false,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: outlined
                ? null
                : LinearGradient(colors: [color.withValues(alpha: 0.15), color.withValues(alpha: 0.05)]),
            color: outlined ? Colors.white : null,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: outlined ? Border.all(color: AppColors.divider, width: 1.2) : null,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              GomorIconBadge(icon: icon, color: color, size: 38),
              const Spacer(),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 26, fontWeight: FontWeight.w800,
                  color: AppColors.textPrimary, letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.textSecondary,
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
//  HERO BANNER
// ═══════════════════════════════════════════════════════════════════

class GomorHeroBanner extends StatelessWidget {
  final String title;
  final String subtitle;
  final Gradient gradient;
  final Widget? illustration;
  final Widget? action;
  final double height;

  const GomorHeroBanner({
    super.key,
    required this.title,
    required this.subtitle,
    required this.gradient,
    this.illustration,
    this.action,
    this.height = 176,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: gradient.colors.first.withValues(alpha: 0.35),
            blurRadius: 28, offset: const Offset(0, 14),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            Positioned(
              right: -30, top: -30,
              child: Container(
                width: 130, height: 130,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 30, bottom: -50,
              child: Container(
                width: 100, height: 100,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(22),
              child: Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            color: Colors.white, fontSize: 22,
                            fontWeight: FontWeight.w800, letterSpacing: -0.5, height: 1.15,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          subtitle,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 13, fontWeight: FontWeight.w500, height: 1.4,
                          ),
                        ),
                        if (action != null) ...[
                          const SizedBox(height: 16),
                          action!,
                        ],
                      ],
                    ),
                  ),
                  if (illustration != null)
                    Expanded(flex: 2, child: Center(child: illustration!)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class GomorCircleArrow extends StatelessWidget {
  final VoidCallback? onTap;
  final Color background;
  final Color foreground;
  const GomorCircleArrow({
    super.key,
    this.onTap,
    this.background = Colors.white,
    this.foreground = AppColors.textPrimary,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: background,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Icon(Icons.arrow_forward_rounded, color: foreground, size: 20),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PROGRESS BAR
// ═══════════════════════════════════════════════════════════════════

class GomorProgressBar extends StatelessWidget {
  final double value;
  final Gradient? gradient;
  final Color? color;
  final double height;
  const GomorProgressBar({
    super.key,
    required this.value,
    this.gradient,
    this.color,
    this.height = 8,
  });

  @override
  Widget build(BuildContext context) {
    final v = value.clamp(0.0, 1.0);
    final g = gradient ?? LinearGradient(colors: [color ?? AppColors.parentPrimary, (color ?? AppColors.parentPrimary).withValues(alpha: 0.7)]);
    return Container(
      height: height,
      decoration: BoxDecoration(
        color: AppColors.divider,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Align(
        alignment: Alignment.centerLeft,
        child: FractionallySizedBox(
          widthFactor: v == 0 ? 0.02 : v,
          child: Container(
            decoration: BoxDecoration(
              gradient: g,
              borderRadius: BorderRadius.circular(AppRadius.pill),
            ),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PILL TOGGLE
// ═══════════════════════════════════════════════════════════════════

class GomorPillToggle<T> extends StatelessWidget {
  final T value;
  final ValueChanged<T> onChanged;
  final List<({T value, String label})> options;
  final Color? activeColor;

  const GomorPillToggle({
    super.key,
    required this.value,
    required this.onChanged,
    required this.options,
    this.activeColor,
  });

  @override
  Widget build(BuildContext context) {
    final active = activeColor ?? AppColors.teacherPrimary;
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.surfaceAlt,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: options.map((o) {
          final isActive = o.value == value;
          return GestureDetector(
            onTap: () => onChanged(o.value),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: isActive ? active : Colors.transparent,
                borderRadius: BorderRadius.circular(AppRadius.pill),
                boxShadow: isActive ? AppShadows.colored(active) : null,
              ),
              child: Text(
                o.label,
                style: TextStyle(
                  color: isActive ? Colors.white : AppColors.textSecondary,
                  fontWeight: FontWeight.w800, fontSize: 12.5,
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ANIMATIONS
// ═══════════════════════════════════════════════════════════════════

class GomorFloat extends StatefulWidget {
  final Widget child;
  final double amplitude;
  final Duration duration;
  const GomorFloat({super.key, required this.child, this.amplitude = 6, this.duration = const Duration(seconds: 3)});

  @override
  State<GomorFloat> createState() => _GomorFloatState();
}

class _GomorFloatState extends State<GomorFloat> with SingleTickerProviderStateMixin {
  late final AnimationController _c;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(vsync: this, duration: widget.duration)..repeat(reverse: true);
  }

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final v = math.sin(_c.value * math.pi * 2) * widget.amplitude;
        return Transform.translate(offset: Offset(0, v), child: child);
      },
      child: widget.child,
    );
  }
}


class GomorAnimatedCounter extends StatelessWidget {
  final num value;
  final TextStyle? style;
  final Duration duration;
  final String suffix;
  final int decimals;
  const GomorAnimatedCounter({
    super.key,
    required this.value,
    this.style,
    this.duration = const Duration(milliseconds: 900),
    this.suffix = '',
    this.decimals = 0,
  });

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: value.toDouble()),
      duration: duration,
      curve: Curves.easeOutCubic,
      builder: (_, v, __) =>
          Text('${v.toStringAsFixed(decimals)}$suffix', style: style),
    );
  }
}



class GomorPulse extends StatefulWidget {
  final Widget child;
  const GomorPulse({super.key, required this.child});

  @override
  State<GomorPulse> createState() => _GomorPulseState();
}

class _GomorPulseState extends State<GomorPulse> with SingleTickerProviderStateMixin {
  late final AnimationController _c;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600))..repeat(reverse: true);
  }

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final s = 1 + (_c.value * 0.06);
        return Transform.scale(scale: s, child: child);
      },
      child: widget.child,
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SNACKBAR
// ═══════════════════════════════════════════════════════════════════

Future<void> showGomorSnack(BuildContext context, String message, {bool error = false, IconData? icon}) async {
  final messenger = ScaffoldMessenger.of(context);
  messenger.hideCurrentSnackBar();
  messenger.showSnackBar(SnackBar(
    backgroundColor: error ? AppColors.danger : AppColors.textPrimary,
    behavior: SnackBarBehavior.floating,
    margin: const EdgeInsets.all(16),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.md)),
    content: Row(
      children: [
        Icon(icon ?? (error ? Icons.error_rounded : Icons.check_circle_rounded), color: Colors.white, size: 20),
        const SizedBox(width: 10),
        Expanded(child: Text(message, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600))),
      ],
    ),
  ));
}