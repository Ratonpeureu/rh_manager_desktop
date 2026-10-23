// lib/features/auth/presentation/screens/teacher_otp_screen.dart
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

class TeacherOtpScreen extends ConsumerStatefulWidget {
  final String email;
  final String mode;
  const TeacherOtpScreen({
    super.key,
    required this.email,
    required this.mode,
  });

  @override
  ConsumerState<TeacherOtpScreen> createState() => _TeacherOtpScreenState();
}

class _TeacherOtpScreenState extends ConsumerState<TeacherOtpScreen>
    with TickerProviderStateMixin {
  final _codeCtrl = TextEditingController();
  final _focus = FocusNode();
  bool _loading = false;
  int _secondsLeft = 60;
  Timer? _timer;

  late final AnimationController _entryCtrl;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _entryCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    );
    _fade = CurvedAnimation(parent: _entryCtrl, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.08),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _entryCtrl, curve: Curves.easeOutCubic));

    _startTimer();
    _entryCtrl.forward();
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
    _entryCtrl.dispose();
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
      await ref.read(authProvider.notifier).teacherVerifierCode(
            email: widget.email,
            code: code,
          );

      if (!mounted) return;

      final repo = ref.read(authRepositoryProvider);
      List<dynamic> etabs = const [];
      try {
        etabs = await repo.teacherListerEtablissements();
      } catch (_) {}

      if (!mounted) return;

      if (etabs.isEmpty) {
        context.go('/teacher/etablissements');
        return;
      }

      if (etabs.length == 1) {
        final e = etabs.first as Map;
        final id = e['entreprise_id'] as String;
        final nom = (e['etablissement_nom'] as String?) ?? 'Établissement';
        try {
          await ref.read(authProvider.notifier).teacherEntrerEtablissement(
                entrepriseId: id,
                entrepriseNom: nom,
              );
          if (mounted) context.go('/teacher');
        } catch (_) {
          if (mounted) context.go('/teacher/etablissements');
        }
        return;
      }

      context.go('/teacher/etablissements');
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
      await ref
          .read(authProvider.notifier)
          .teacherDemarrer(email: widget.email);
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
      backgroundColor: AppColors.teacherBg,
      body: SafeArea(
        child: FadeTransition(
          opacity: _fade,
          child: SlideTransition(
            position: _slide,
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _CircleBtn(
                    icon: Icons.arrow_back_rounded,
                    onTap: () => context.go('/teacher/login'),
                  ),
                  const SizedBox(height: 20),

                  // ── En-tête ─────────────────────────────
                  Row(
                    children: [
                      Container(
                        width: 52, height: 52,
                        decoration: BoxDecoration(
                          gradient: AppGradients.teacherAccent,
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: AppShadows.colored(
                            AppColors.teacherPrimary,
                            alpha: 0.35,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: const Icon(
                          Icons.mark_email_read_rounded,
                          color: Colors.white,
                          size: 24,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isInscription
                                  ? 'Bienvenue !'
                                  : 'Vérifiez vos emails',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.4,
                                color: AppColors.teacherInk,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Code envoyé à ${widget.email}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // ── Info ────────────────────────────────
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      gradient: AppGradients.teacherSoftGradient,
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      border: Border.all(
                        color: AppColors.teacherPrimary.withValues(alpha: 0.15),
                      ),
                    ),
                    child: const Row(
                      children: [
                        Icon(
                          Icons.info_outline_rounded,
                          color: AppColors.teacherPrimary,
                          size: 20,
                        ),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Le code contient 6 chiffres et expire dans 5 minutes.',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: AppColors.teacherInk,
                              height: 1.4,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 28),

                  // ── Illustration ────────────────────────
                  Center(
                    child: GomorFloat(
                      amplitude: 8,
                      duration: const Duration(seconds: 4),
                      child: const TinyPeopleKeyIllustration(size: 130),
                    ),
                  ),
                  const SizedBox(height: 28),

                  // ── Input OTP ───────────────────────────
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
                      fontSize: 32,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 12,
                      color: AppColors.teacherInk,
                    ),
                    decoration: InputDecoration(
                      counterText: '',
                      hintText: '••••••',
                      hintStyle: TextStyle(
                        fontSize: 32,
                        letterSpacing: 12,
                        color: AppColors.teacherInk.withValues(alpha: 0.25),
                      ),
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding:
                          const EdgeInsets.symmetric(vertical: 20),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(AppRadius.xl),
                        borderSide:
                            const BorderSide(color: AppColors.divider),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(AppRadius.xl),
                        borderSide: const BorderSide(
                          color: AppColors.teacherPrimary,
                          width: 1.8,
                        ),
                      ),
                    ),
                    onSubmitted: (_) => _verifier(),
                  ),
                  const SizedBox(height: 20),

                  // ── CTA ─────────────────────────────────
                  SizedBox(
                    width: double.infinity,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: AppGradients.teacherAccent,
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                        boxShadow:
                            AppShadows.colored(AppColors.teacherPrimary),
                      ),
                      child: Material(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                          onTap: _loading ? null : _verifier,
                          child: Container(
                            padding:
                                const EdgeInsets.symmetric(vertical: 16),
                            alignment: Alignment.center,
                            child: _loading
                                ? const SizedBox(
                                    width: 20, height: 20,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 2.4,
                                    ),
                                  )
                                : const Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.center,
                                    children: [
                                      Text(
                                        'Valider le code',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 15,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      SizedBox(width: 8),
                                      Icon(
                                        Icons.check_rounded,
                                        size: 18,
                                        color: Colors.white,
                                      ),
                                    ],
                                  ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // ── Renvoi ──────────────────────────────
                  Center(
                    child: _secondsLeft > 0
                        ? Text(
                            'Renvoyer dans ${_secondsLeft}s',
                            style: const TextStyle(
                              color: AppColors.textMuted,
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          )
                        : TextButton.icon(
                            onPressed: _renvoyer,
                            icon: const Icon(
                              Icons.refresh_rounded,
                              size: 16,
                              color: AppColors.teacherPrimary,
                            ),
                            label: const Text(
                              'Renvoyer le code',
                              style: TextStyle(
                                color: AppColors.teacherPrimary,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _CircleBtn extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  const _CircleBtn({required this.icon, required this.onTap});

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
          child: Icon(icon, size: 20, color: AppColors.teacherInk),
        ),
      ),
    );
  }
}