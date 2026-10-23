import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

class ParentLoginScreen extends ConsumerStatefulWidget {
  const ParentLoginScreen({super.key});

  @override
  ConsumerState<ParentLoginScreen> createState() => _ParentLoginScreenState();
}

class _ParentLoginScreenState extends ConsumerState<ParentLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _telCtrl = TextEditingController();
  final _nomCtrl = TextEditingController();
  final _prenomCtrl = TextEditingController();

  bool _loading = false;
  bool _showInscription = false; // s'ouvre si le backend dit "aucun compte"

  @override
  void dispose() {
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
      final resp = await ref.read(authProvider.notifier).demarrer(
            email: _emailCtrl.text.trim().toLowerCase(),
            telephone: _showInscription ? _telCtrl.text.trim() : null,
            nom: _showInscription ? _nomCtrl.text.trim() : null,
            prenom: _showInscription ? _prenomCtrl.text.trim() : null,
          );
      if (!mounted) return;
      // Le backend distingue : mode = inscription | connexion
      context.push('/parent/otp', extra: {
        'email': _emailCtrl.text.trim().toLowerCase(),
        'mode': resp['mode'] ?? 'connexion',
      });
    } catch (e) {
      if (!mounted) return;
      // 404 → compte inexistant : on propose l'inscription
      if (e.toString().contains('Aucun compte')) {
        setState(() => _showInscription = true);
        showGomorSnack(context, 'Créez votre compte pour continuer', icon: Icons.person_add_rounded);
      } else {
        showGomorSnack(context, e.toString(), error: true);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          Positioned(
            top: -100, right: -80,
            child: Container(
              width: 280, height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(colors: [
                  AppColors.parentPrimary.withValues(alpha: 0.16),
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
                  _CircleIconButton(
                    icon: Icons.arrow_back_rounded,
                    onTap: () => context.go('/'),
                  ),
                  const SizedBox(height: 20),
                  const GomorHeroBanner(
                    title: 'Bon retour\nparmi nous 👋',
                    subtitle: 'Entrez votre email pour recevoir un code de connexion.',
                    gradient: AppGradients.parentHero,
                    height: 160,
                    illustration: ParentIllustration(size: 100),
                  ),
                  const SizedBox(height: 28),

                  Text('Espace Parent',
                      style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: 4),
                  Text(
                    _showInscription
                        ? 'Complétez vos informations pour créer votre compte'
                        : 'Nous vous enverrons un code à 6 chiffres',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 20),

                  Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        TextFormField(
                          controller: _emailCtrl,
                          keyboardType: TextInputType.emailAddress,
                          textInputAction:
                              _showInscription ? TextInputAction.next : TextInputAction.done,
                          onFieldSubmitted: (_) => _showInscription ? null : _submit(),
                          decoration: const InputDecoration(
                            labelText: 'Adresse email',
                            prefixIcon: Icon(Icons.email_outlined),
                          ),
                          validator: (v) {
                            if (v == null || v.trim().isEmpty) return 'Champ requis';
                            if (!v.contains('@')) return 'Email invalide';
                            return null;
                          },
                        ),

                        if (_showInscription) ...[
                          const SizedBox(height: 14),
                          TextFormField(
                            controller: _prenomCtrl,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              labelText: 'Prénom',
                              prefixIcon: Icon(Icons.person_outline_rounded),
                            ),
                            validator: (v) => (v == null || v.trim().isEmpty)
                                ? 'Champ requis' : null,
                          ),
                          const SizedBox(height: 14),
                          TextFormField(
                            controller: _nomCtrl,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              labelText: 'Nom',
                              prefixIcon: Icon(Icons.person_rounded),
                            ),
                            validator: (v) => (v == null || v.trim().isEmpty)
                                ? 'Champ requis' : null,
                          ),
                          const SizedBox(height: 14),
                          TextFormField(
                            controller: _telCtrl,
                            keyboardType: TextInputType.phone,
                            onFieldSubmitted: (_) => _submit(),
                            decoration: const InputDecoration(
                              labelText: 'Téléphone',
                              prefixIcon: Icon(Icons.phone_rounded),
                            ),
                            validator: (v) => (v == null || v.trim().isEmpty)
                                ? 'Champ requis' : null,
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _loading ? null : _submit,
                      child: _loading
                          ? const SizedBox(
                              height: 20, width: 20,
                              child: CircularProgressIndicator(
                                  color: Colors.white, strokeWidth: 2.4))
                          : Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(_showInscription
                                    ? 'Créer mon compte'
                                    : 'Recevoir mon code'),
                                const SizedBox(width: 8),
                                const Icon(Icons.arrow_forward_rounded, size: 18),
                              ],
                            ),
                    ),
                  ),
                  const SizedBox(height: 20),

                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      gradient: AppGradients.purpleSoft,
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                    ),
                    child: Row(
                      children: [
                        const GomorIconBadge(
                          icon: Icons.info_outline_rounded,
                          color: AppColors.parentPrimary,
                          size: 36,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'Aucun mot de passe n\'est requis. Un code unique vous sera envoyé par email à chaque connexion.',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ),
                      ],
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

class _CircleIconButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  const _CircleIconButton({required this.icon, required this.onTap});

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
          child: Icon(icon, size: 20, color: AppColors.textPrimary),
        ),
      ),
    );
  }
}