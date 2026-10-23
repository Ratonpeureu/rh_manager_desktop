// lib/features/parent/presentation/screens/parent_connect_ecole_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../providers/parent_providers.dart';

// ══════════════════════════════════════════════════════════════════════
//  ÉCRAN — Connecter un établissement + lier un enfant
//  Étape 1 : code parent (activation enveloppe)
//  Étape 2 : code enfant (liaison)
// ══════════════════════════════════════════════════════════════════════

class ParentConnectEcoleScreen extends ConsumerStatefulWidget {
  const ParentConnectEcoleScreen({super.key});

  @override
  ConsumerState<ParentConnectEcoleScreen> createState() =>
      _ParentConnectEcoleScreenState();
}

class _ParentConnectEcoleScreenState
    extends ConsumerState<ParentConnectEcoleScreen> {
  final _codeParentCtrl = TextEditingController();
  final _codeEnfantCtrl = TextEditingController();
  String _lien = 'tuteur';
  int _step = 1; // 1 = établissement, 2 = enfant
  bool _loading = false;
  String? _entrepriseId;
  String? _entrepriseNom;
  String? _error;

  static const _liens = [
    ('pere', 'Père', Icons.man_rounded),
    ('mere', 'Mère', Icons.woman_rounded),
    ('tuteur', 'Tuteur', Icons.shield_rounded),
    ('autre', 'Autre', Icons.person_rounded),
  ];

  @override
  void initState() {
    super.initState();
      _step = 1;
  }

  @override
  void dispose() {
    _codeParentCtrl.dispose();
    _codeEnfantCtrl.dispose();
    super.dispose();
  }

  // ── Étape 1 : activer l'établissement ──────────────────────────
  Future<void> _activerEtablissement() async {
    final code = _codeParentCtrl.text.trim();
    if (code.isEmpty) {
      setState(() => _error = 'Entrez un code parent');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final repo = ref.read(authRepositoryProvider);
      final result = await repo.activerEtablissement(code);

      final entrepriseId = result['entreprise_id'] as String?;
      if (entrepriseId == null) {
        throw Exception('Réponse invalide du serveur');
      }

      // Récupérer le nom de l'établissement depuis la liste
      final etabs = await repo.listerEtablissements();
      String? nom;
      for (final e in etabs) {
        final m = e as Map;
        if (m['entreprise_id'] == entrepriseId) {
          nom = m['etablissement_nom'] as String?;
          break;
        }
      }

      // Basculer sur le token scopé
      await ref.read(authProvider.notifier).entrerEtablissement(
            entrepriseId: entrepriseId,
            entrepriseNom: nom ?? 'Établissement',
          );

      // Rafraîchir les providers dépendants du scope
      ref.invalidate(mesEnfantsProvider);
      ref.invalidate(widgetsDataProvider);
      ref.invalidate(widgetsConfigProvider);
      ref.invalidate(parentEtablissementsProvider);
      ref.invalidate(bootstrapProvider);
      ref.invalidate(enfantsLiesProvider);

      if (!mounted) return;
      setState(() {
        _entrepriseId = entrepriseId;
        _entrepriseNom = nom ?? 'Établissement';
        _step = 2;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = _humanize(e.toString());
        _loading = false;
      });
    }
  }

  // ── Étape 2 : lier l'enfant ────────────────────────────────────
  Future<void> _lierEnfant() async {
    final code = _codeEnfantCtrl.text.trim();
    if (code.isEmpty) {
      setState(() => _error = 'Entrez un code enfant');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      await ref.read(parentRepositoryProvider).lierEnfant(code, _lien);

      ref.invalidate(mesEnfantsProvider);
      ref.invalidate(enfantsLiesProvider);
      ref.invalidate(widgetsDataProvider);
      ref.invalidate(bootstrapProvider);

      if (!mounted) return;
      showGomorSnack(
        context,
        'Enfant lié avec succès !',
        icon: Icons.check_circle_rounded,
      );
      context.go('/parent');
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = _humanize(e.toString());
        _loading = false;
      });
    }
  }

  String _humanize(String raw) {
    if (raw.contains('invalide') || raw.contains('expiré')) {
      return 'Ce code est invalide ou a expiré.';
    }
    if (raw.contains('déjà utilisé')) {
      return 'Ce code a déjà été utilisé.';
    }
    if (raw.contains('autre établissement')) {
      return 'Ce code appartient à un autre établissement.';
    }
    if (raw.contains('déjà') && raw.contains('active')) {
      return 'Vous avez déjà activé cet établissement.';
    }
    return raw;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => context.go('/parent'),
        ),
        title: Text(
          _step == 1 ? 'Connecter un établissement' : 'Lier un enfant',
        ),
        centerTitle: false,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _StepIndicator(current: _step, total: 2),
              const SizedBox(height: 24),
              if (_step == 1) _buildStep1(context),
              if (_step == 2) _buildStep2(context),
            ],
          ),
        ),
      ),
    );
  }

  // ══════════════════════════════════════════════════════════════════
  //  ÉTAPE 1 — Code parent
  // ══════════════════════════════════════════════════════════════════
  Widget _buildStep1(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const GomorIconBadge(
              icon: Icons.school_rounded,
              color: AppColors.parentPrimary,
              size: 44,
              filled: true,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Connecter un établissement',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Étape 1 sur 2',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 20),

        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: AppGradients.purpleSoft,
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.info_outline_rounded,
                color: AppColors.parentPrimary,
                size: 20,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Saisissez le code parent fourni par '
                  'l\'administration de l\'école.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        const Center(
          child: GomorFloat(
            amplitude: 6,
            child: TinyPeopleKeyIllustration(size: 130),
          ),
        ),
        const SizedBox(height: 24),

        const Text(
          'CODE PARENT',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _codeParentCtrl,
          textCapitalization: TextCapitalization.characters,
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            letterSpacing: 3,
            color: AppColors.textPrimary,
          ),
          decoration: const InputDecoration(
            hintText: 'PRNT-XXXX-XXXX',
            hintStyle: TextStyle(
              letterSpacing: 3,
              fontWeight: FontWeight.w600,
              fontSize: 14,
              color: AppColors.textMuted,
            ),
            prefixIcon: Icon(Icons.vpn_key_rounded),
          ),
          onSubmitted: (_) => _activerEtablissement(),
        ),

        if (_error != null) ...[
          const SizedBox(height: 12),
          _ErrorBanner(message: _error!),
        ],

        const SizedBox(height: 24),

        SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            onPressed: _loading ? null : _activerEtablissement,
            icon: _loading
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2.2,
                    ),
                  )
                : const Icon(Icons.check_rounded, size: 18),
            label: Text(
              _loading ? 'Activation…' : 'Activer l\'établissement',
            ),
          ),
        ),

        const SizedBox(height: 16),

        Center(
          child: TextButton(
            onPressed: () => context.go('/parent'),
            child: const Text('Annuler'),
          ),
        ),
      ],
    );
  }

  // ══════════════════════════════════════════════════════════════════
  //  ÉTAPE 2 — Code enfant
  // ══════════════════════════════════════════════════════════════════
  Widget _buildStep2(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Bandeau succès
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: AppGradients.green,
            borderRadius: BorderRadius.circular(AppRadius.xl),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.check_circle_rounded,
                color: Colors.white,
                size: 28,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Établissement activé',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (_entrepriseNom != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        _entrepriseNom!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.9),
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        Row(
          children: [
            const GomorIconBadge(
              icon: Icons.child_care_rounded,
              color: AppColors.parentPrimary,
              size: 44,
              filled: true,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Lier un enfant',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Étape 2 sur 2',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 20),

        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: AppGradients.purpleSoft,
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.info_outline_rounded,
                color: AppColors.parentPrimary,
                size: 20,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Saisissez le code d\'accès de votre enfant remis '
                  'par l\'établissement. Vous pouvez aussi le faire '
                  'plus tard.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        const Text(
          'CODE ENFANT',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _codeEnfantCtrl,
          textCapitalization: TextCapitalization.characters,
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            letterSpacing: 3,
            color: AppColors.textPrimary,
          ),
          decoration: const InputDecoration(
            hintText: 'XXXX-XXXX-XXXX',
            hintStyle: TextStyle(
              letterSpacing: 3,
              fontWeight: FontWeight.w600,
              fontSize: 14,
              color: AppColors.textMuted,
            ),
            prefixIcon: Icon(Icons.vpn_key_rounded),
          ),
          onSubmitted: (_) => _lierEnfant(),
        ),
        const SizedBox(height: 20),

        const Text(
          'VOTRE LIEN AVEC CET ENFANT',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _liens.map((l) {
            final (code, label, icon) = l;
            final selected = _lien == code;
            return Material(
              color: selected
                  ? AppColors.parentPrimary.withValues(alpha: 0.15)
                  : Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.pill),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.pill),
                onTap: _loading
                    ? null
                    : () => setState(() => _lien = code),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 10,
                  ),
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
        ),

        if (_error != null) ...[
          const SizedBox(height: 12),
          _ErrorBanner(message: _error!),
        ],

        const SizedBox(height: 24),

        SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            onPressed: _loading ? null : _lierEnfant,
            icon: _loading
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2.2,
                    ),
                  )
                : const Icon(Icons.link_rounded, size: 18),
            label: Text(_loading ? 'Liaison…' : 'Lier l\'enfant'),
          ),
        ),

        const SizedBox(height: 12),

        SizedBox(
          width: double.infinity,
          child: OutlinedButton(
            onPressed: _loading ? null : () => context.go('/parent'),
            child: const Text('Plus tard'),
          ),
        ),
      ],
    );
  }
}

// ══════════════════════════════════════════════════════════════════════
//  STEP INDICATOR
// ══════════════════════════════════════════════════════════════════════

class _StepIndicator extends StatelessWidget {
  final int current;
  final int total;
  const _StepIndicator({required this.current, required this.total});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: List.generate(total, (i) {
        final active = i < current;
        return Expanded(
          child: Container(
            height: 5,
            margin: EdgeInsets.only(right: i == total - 1 ? 0 : 6),
            decoration: BoxDecoration(
              gradient: active ? AppGradients.parentHero : null,
              color: active ? null : AppColors.divider,
              borderRadius: BorderRadius.circular(AppRadius.pill),
            ),
          ),
        );
      }),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  final String message;
  const _ErrorBanner({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline_rounded,
            color: AppColors.danger,
            size: 18,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: AppColors.danger,
              ),
            ),
          ),
        ],
      ),
    );
  }
}