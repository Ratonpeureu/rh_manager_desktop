import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

class ParentOtpScreen extends ConsumerStatefulWidget {
  final String email;
  final String mode; // "inscription" | "connexion"
  const ParentOtpScreen({super.key, required this.email, required this.mode});

  @override
  ConsumerState<ParentOtpScreen> createState() => _ParentOtpScreenState();
}

class _ParentOtpScreenState extends ConsumerState<ParentOtpScreen> {
  final _codeCtrl = TextEditingController();
  final _focus = FocusNode();
  bool _loading = false;
  int _secondsLeft = 60;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startTimer();
    WidgetsBinding.instance.addPostFrameCallback((_) => _focus.requestFocus());
  }

  void _startTimer() {
    _timer?.cancel();
    setState(() => _secondsLeft = 60);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) t.cancel();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _codeCtrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  Future<void> _verifier() async {
    final code = _codeCtrl.text.trim();
    if (code.length != 6) {
      showGomorSnack(context, 'Entrez les 6 chiffres', error: true);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);

    try {
      await ref.read(authProvider.notifier).verifierCode(
            email: widget.email,
            code: code,
          );

      if (!mounted) return;

      // ── On a un token GLOBAL. On regarde combien d'enveloppes
      //     le parent a activées pour router intelligemment :
      final repo = ref.read(authRepositoryProvider);

      List<dynamic> etabs = const [];
      try {
        etabs = await repo.listerEtablissements();
      } catch (_) {
        // Si ça échoue, on laisse le parent activer depuis /parent.
        etabs = const [];
      }

      if (!mounted) return;

      if (etabs.isEmpty) {
        // Aucune école → écran d'activation
        context.go('/parent/connect-ecole');
        return;
      }

      if (etabs.length == 1) {
        // Une école → on entre dedans directement
        final e = etabs.first as Map;
        final id = e['entreprise_id'] as String;
        final nom = (e['etablissement_nom'] as String?) ?? 'Établissement';
        try {
          await ref.read(authProvider.notifier).entrerEtablissement(
                entrepriseId: id,
                entrepriseNom: nom,
              );
          if (mounted) context.go('/parent');
        } catch (_) {
          if (mounted) context.go('/parent/connect-ecole');
        }
        return;
      }

      // Plusieurs écoles → écran de sélection
      context.go('/parent/etablissements');
    } catch (e) {
      if (mounted) {
        showGomorSnack(context, e.toString(), error: true);
        _codeCtrl.clear();
        _focus.requestFocus();
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _renvoyer() async {
    try {
      await ref.read(authProvider.notifier).demarrer(email: widget.email);
      _startTimer();
      if (mounted) showGomorSnack(context, 'Nouveau code envoyé !');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isInscription = widget.mode == 'inscription';
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              IconButton(
                onPressed: () => context.go('/parent/login'),
                icon: const Icon(Icons.arrow_back_rounded),
              ),
              const SizedBox(height: 12),

              Row(
                children: [
                  const GomorIconBadge(
                    icon: Icons.mark_email_read_rounded,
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
                          isInscription ? 'Bienvenue !' : 'Vérifiez vos emails',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Code envoyé à ${widget.email}',
                          style: Theme.of(context).textTheme.bodySmall,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 28),

              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: AppGradients.purpleSoft,
                  borderRadius: BorderRadius.circular(AppRadius.lg),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.info_outline_rounded,
                        color: AppColors.parentPrimary, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Le code contient 6 chiffres et expire dans 5 minutes.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 28),

              const Center(
                child: GomorFloat(
                  amplitude: 6,
                  child: TinyPeopleKeyIllustration(size: 130),
                ),
              ),
              const SizedBox(height: 28),

              // Champ unique 6 chiffres (plus simple qu'un OTP segmenté)
              TextField(
                controller: _codeCtrl,
                focusNode: _focus,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                maxLength: 6,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(6),
                ],
                style: const TextStyle(
                  fontSize: 32, fontWeight: FontWeight.w800,
                  letterSpacing: 12, color: AppColors.textPrimary,
                ),
                decoration: const InputDecoration(
                  counterText: '',
                  hintText: '••••••',
                  hintStyle: TextStyle(
                    fontSize: 32, letterSpacing: 12,
                    color: AppColors.textMuted,
                  ),
                ),
                onSubmitted: (_) => _verifier(),
              ),
              const SizedBox(height: 20),

              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _loading ? null : _verifier,
                  child: _loading
                      ? const SizedBox(
                          height: 20, width: 20,
                          child: CircularProgressIndicator(
                              color: Colors.white, strokeWidth: 2.4))
                      : const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text('Valider le code'),
                            SizedBox(width: 8),
                            Icon(Icons.check_rounded, size: 18),
                          ],
                        ),
                ),
              ),
              const SizedBox(height: 16),

              Center(
                child: _secondsLeft > 0
                    ? Text(
                        'Renvoyer dans ${_secondsLeft}s',
                        style: const TextStyle(
                          color: AppColors.textMuted,
                          fontWeight: FontWeight.w600,
                        ),
                      )
                    : TextButton(
                        onPressed: _renvoyer,
                        child: const Text('Renvoyer le code'),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}