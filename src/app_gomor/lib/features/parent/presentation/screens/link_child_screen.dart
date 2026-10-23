// lib/features/parent/presentation/screens/link_child_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../providers/parent_providers.dart';

// ═══════════════════════════════════════════════════════════════════
//  LIER UN ENFANT — code d'accès + lien de parenté
// ═══════════════════════════════════════════════════════════════════

class LinkChildScreen extends ConsumerStatefulWidget {
  const LinkChildScreen({super.key});

  @override
  ConsumerState<LinkChildScreen> createState() => _LinkChildScreenState();
}

class _LinkChildScreenState extends ConsumerState<LinkChildScreen> {
  final _codeCtrl = TextEditingController();
  final _codeFocus = FocusNode();
  String _lien = 'tuteur';
  bool _loading = false;

  static const _liens = [
    ('pere', 'Père', Icons.man_rounded),
    ('mere', 'Mère', Icons.woman_rounded),
    ('tuteur', 'Tuteur', Icons.shield_rounded),
    ('autre', 'Autre', Icons.person_rounded),
  ];

  @override
  void initState() {
    super.initState();
    _codeCtrl.addListener(_formatCode);
  }

  @override
  void dispose() {
    _codeCtrl.removeListener(_formatCode);
    _codeCtrl.dispose();
    _codeFocus.dispose();
    super.dispose();
  }

  // Reformate en XXXX-XXXX-XXXX automatiquement
  void _formatCode() {
    final raw = _codeCtrl.text.replaceAll(RegExp(r'[^A-Za-z0-9]'), '');
    if (raw.length > 12) return;

    final upper = raw.toUpperCase();
    final parts = <String>[];
    for (var i = 0; i < upper.length; i += 4) {
      final end = (i + 4 > upper.length) ? upper.length : i + 4;
      parts.add(upper.substring(i, end));
    }
    final formatted = parts.join('-');

    if (formatted != _codeCtrl.text) {
      _codeCtrl.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    }
  }

  Future<void> _submit() async {
    final code = _codeCtrl.text.trim();
    if (code.replaceAll('-', '').length < 12) {
      showGomorSnack(context, 'Code incomplet — 12 caractères requis', error: true);
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() => _loading = true);

    try {
      final resp = await ref
          .read(parentRepositoryProvider)
          .lierEnfant(code, _lien);

      ref.invalidate(mesEnfantsProvider);
      ref.invalidate(enfantsLiesProvider);
      ref.invalidate(bootstrapProvider);

      if (!mounted) return;

      final dejaLie = resp['deja_lie'] == true;
      final nom = (resp['eleve_nom'] ?? '').toString();

      if (dejaLie) {
        showGomorSnack(
          context,
          'Cet enfant est déjà lié à votre compte',
          icon: Icons.info_rounded,
        );
        if (mounted) context.pop();
      } else {
        await _showSuccessSheet(nom);
        if (mounted) context.pop();
      }
    } catch (e) {
      if (mounted) {
        showGomorSnack(context, _humanizeError(e.toString()), error: true);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _humanizeError(String raw) {
    if (raw.contains('invalide') || raw.contains('expiré')) {
      return 'Ce code est invalide ou a expiré. Vérifiez auprès de l\'établissement.';
    }
    if (raw.contains('autre établissement')) {
      return 'Ce code appartient à un autre établissement. Changez d\'établissement actif.';
    }
    if (raw.contains('déjà utilisé')) {
      return 'Ce code a déjà été utilisé.';
    }
    return raw;
  }

  Future<void> _showSuccessSheet(String nom) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      isDismissible: false,
      enableDrag: false,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _SuccessSheet(
        nom: nom,
        onContinue: () => Navigator.of(ctx).pop(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final etabNom = auth.entrepriseActiveNom ?? 'Établissement';
    final enfantsAsync = ref.watch(enfantsLiesProvider);
    final nbEnfants = enfantsAsync.valueOrNull?.length ?? 0;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          // Décor radial
          Positioned(
            top: -100, right: -80,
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

          SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Retour ─────────────────────────────────
                  Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => context.pop(),
                      child: const Padding(
                        padding: EdgeInsets.all(10),
                        child: Icon(Icons.arrow_back_rounded, size: 18),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),

                  // ── Hero ───────────────────────────────────
                  _HeroHeader(),
                  const SizedBox(height: 18),

                  // ── Bandeau établissement actif ────────────
                  _EtabBanner(nom: etabNom),
                  const SizedBox(height: 20),

                  // ── Info ───────────────────────────────────
                  const _InfoCard(),
                  const SizedBox(height: 24),

                  // ── Code ───────────────────────────────────
                  const _FieldLabel(
                    icon: Icons.vpn_key_rounded,
                    label: 'Code d\'accès',
                  ),
                  const SizedBox(height: 8),
                  _CodeInput(controller: _codeCtrl, focusNode: _codeFocus),
                  const SizedBox(height: 24),

                  // ── Lien ───────────────────────────────────
                  const _FieldLabel(
                    icon: Icons.family_restroom_rounded,
                    label: 'Votre lien avec cet enfant',
                  ),
                  const SizedBox(height: 10),
                  _LienPicker(
                    value: _lien,
                    options: _liens,
                    onChanged: (v) => setState(() => _lien = v),
                  ),
                  const SizedBox(height: 28),

                  // ── CTA ────────────────────────────────────
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _loading ? null : _submit,
                      icon: _loading
                          ? const SizedBox(
                              width: 16, height: 16,
                              child: CircularProgressIndicator(
                                color: Colors.white, strokeWidth: 2.2,
                              ),
                            )
                          : const Icon(Icons.link_rounded, size: 18),
                      label: Text(
                        _loading ? 'Liaison en cours…' : 'Lier cet enfant',
                      ),
                    ),
                  ),

                  const SizedBox(height: 14),

                  // ── Hint enfants existants ────────────────
                  Center(
                    child: Text(
                      nbEnfants == 0
                          ? 'Vous pourrez dissocier cet enfant à tout moment.'
                          : 'Vous avez déjà $nbEnfants enfant${nbEnfants > 1 ? 's' : ''} lié${nbEnfants > 1 ? 's' : ''}.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textMuted,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO HEADER
// ═══════════════════════════════════════════════════════════════════

class _HeroHeader extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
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
              right: 20, bottom: -40,
              child: Container(
                width: 80, height: 80,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.06),
                ),
              ),
            ),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'LIER UN ENFANT',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1.2,
                          color: Colors.white.withValues(alpha: 0.85),
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Connectez le compte\nde votre enfant',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                          letterSpacing: -0.5,
                          height: 1.15,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                const SizedBox(
                  width: 80, height: 80,
                  child: FittedBox(
                    child: TinyPeopleKeyIllustration(size: 80),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BANDEAU ÉTABLISSEMENT ACTIF
// ═══════════════════════════════════════════════════════════════════

class _EtabBanner extends StatelessWidget {
  final String nom;
  const _EtabBanner({required this.nom});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: [
          Container(
            width: 34, height: 34,
            decoration: BoxDecoration(
              gradient: AppGradients.parentHero,
              borderRadius: BorderRadius.circular(10),
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.school_rounded,
              color: Colors.white, size: 18,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'ÉTABLISSEMENT ACTIF',
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.0,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  nom,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.textPrimary,
                    letterSpacing: -0.2,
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
//  INFO CARD
// ═══════════════════════════════════════════════════════════════════

class _InfoCard extends StatelessWidget {
  const _InfoCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: AppGradients.purpleSoft,
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.info_outline_rounded,
            color: AppColors.parentPrimary,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Le code unique est remis par l\'établissement lors de l\'inscription. '
              'Il est différent pour chaque enfant.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FIELD LABEL
// ═══════════════════════════════════════════════════════════════════

class _FieldLabel extends StatelessWidget {
  final IconData icon;
  final String label;
  const _FieldLabel({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 14, color: AppColors.textSecondary),
        const SizedBox(width: 6),
        Text(
          label.toUpperCase(),
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CODE INPUT
// ═══════════════════════════════════════════════════════════════════

class _CodeInput extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  const _CodeInput({required this.controller, required this.focusNode});

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      focusNode: focusNode,
      textCapitalization: TextCapitalization.characters,
      keyboardType: TextInputType.text,
      style: const TextStyle(
        fontSize: 18,
        fontWeight: FontWeight.w800,
        letterSpacing: 3,
        color: AppColors.textPrimary,
      ),
      decoration: const InputDecoration(
        hintText: 'AB2C-3DEF-GH45',
        hintStyle: TextStyle(
          letterSpacing: 3,
          fontWeight: FontWeight.w600,
          fontSize: 14,
          color: AppColors.textMuted,
        ),
        prefixIcon: Icon(Icons.vpn_key_rounded),
        filled: true,
        fillColor: Colors.white,
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  LIEN PICKER
// ═══════════════════════════════════════════════════════════════════

class _LienPicker extends StatelessWidget {
  final String value;
  final List<(String, String, IconData)> options;
  final ValueChanged<String> onChanged;

  const _LienPicker({
    required this.value,
    required this.options,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: options.map((l) {
        final (code, label, icon) = l;
        final selected = value == code;
        return Material(
          color: selected
              ? AppColors.parentPrimary.withValues(alpha: 0.15)
              : Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            onTap: () => onChanged(code),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(AppRadius.pill),
                border: Border.all(
                  color: selected
                      ? AppColors.parentPrimary.withValues(alpha: 0.4)
                      : AppColors.divider,
                  width: selected ? 1.6 : 1,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    icon,
                    size: 15,
                    color: selected
                        ? AppColors.parentPrimary
                        : AppColors.textSecondary,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: selected
                          ? AppColors.parentPrimary
                          : AppColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUCCESS SHEET
// ═══════════════════════════════════════════════════════════════════

class _SuccessSheet extends StatelessWidget {
  final String nom;
  final VoidCallback onContinue;
  const _SuccessSheet({required this.nom, required this.onContinue});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 40, height: 4,
            decoration: BoxDecoration(
              color: AppColors.divider,
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(height: 24),
          const TrophyIllustration(size: 110, animated: true),
          const SizedBox(height: 20),
          const Text(
            'Bravo !',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
              letterSpacing: -0.5,
            ),
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Text(
              nom.isEmpty
                  ? 'L\'enfant a été lié à votre compte.'
                  : '$nom a été lié à votre compte.',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 14,
                color: AppColors.textSecondary,
                height: 1.45,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const SizedBox(height: 28),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: onContinue,
              icon: const Icon(Icons.check_rounded, size: 18),
              label: const Text('Voir mes enfants'),
            ),
          ),
        ],
      ),
    );
  }
}