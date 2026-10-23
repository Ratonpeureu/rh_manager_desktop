// lib/features/auth/presentation/screens/teacher_etablissements_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

class TeacherEtablissementsScreen extends ConsumerStatefulWidget {
  const TeacherEtablissementsScreen({super.key});

  @override
  ConsumerState<TeacherEtablissementsScreen> createState() =>
      _TeacherEtablissementsScreenState();
}

class _TeacherEtablissementsScreenState
    extends ConsumerState<TeacherEtablissementsScreen> {
  List<Map<String, dynamic>> _etabs = [];
  bool _loading = true;
  String? _error;
  String? _enteringId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _charger());
  }

  Future<void> _charger() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await ref
          .read(authRepositoryProvider)
          .teacherListerEtablissements();
      setState(() {
        _etabs = rows.cast<Map<String, dynamic>>();
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _entrer(Map<String, dynamic> etab) async {
    final id = etab['entreprise_id'] as String;
    final nom = etab['etablissement_nom'] as String? ?? 'Établissement';

    setState(() => _enteringId = id);
    try {
      await ref.read(authProvider.notifier).teacherEntrerEtablissement(
            entrepriseId: id,
            entrepriseNom: nom,
          );
      if (mounted) context.go('/teacher');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _enteringId = null);
    }
  }

  Future<void> _activer() async {
    final ctrl = TextEditingController();
    final code = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom,
        ),
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 32),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Activer un établissement',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: AppColors.teacherInk,
                  letterSpacing: -0.3,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Saisissez le code d\'activation fourni par l\'administration de l\'école.',
                style: TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 13,
                  height: 1.45,
                ),
              ),
              const SizedBox(height: 18),
              TextField(
                controller: ctrl,
                autofocus: true,
                textCapitalization: TextCapitalization.characters,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.5,
                  color: AppColors.teacherInk,
                ),
                decoration: const InputDecoration(
                  labelText: 'Code établissement',
                  hintText: 'ENGN-XXXX-XXXX',
                  prefixIcon: Icon(Icons.vpn_key_rounded),
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.teacherPrimary,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  onPressed: () => Navigator.pop(context, ctrl.text.trim()),
                  child: const Text('Activer'),
                ),
              ),
            ],
          ),
        ),
      ),
    );

    if (code == null || code.isEmpty) return;
    try {
      await ref
          .read(authRepositoryProvider)
          .teacherActiverEtablissement(code);
      if (!mounted) return;
      showGomorSnack(context, 'Établissement activé !');
      await _charger();
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _logout() async {
    await ref.read(authProvider.notifier).logoutTeacher();
    if (mounted) context.go('/');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.teacherBg,
      body: RefreshIndicator(
        color: AppColors.teacherPrimary,
        onRefresh: _charger,
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: 100,
              backgroundColor: AppColors.teacherBg,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              automaticallyImplyLeading: false,
              actions: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: _logout,
                      child: const Padding(
                        padding: EdgeInsets.all(10),
                        child: Icon(
                          Icons.logout_rounded,
                          size: 18,
                          color: AppColors.teacherPrimary,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
              flexibleSpace: const FlexibleSpaceBar(
                titlePadding: EdgeInsets.fromLTRB(20, 0, 60, 14),
                title: Text(
                  'Mes établissements',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.4,
                    color: AppColors.teacherInk,
                  ),
                ),
              ),
            ),

            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // ── HERO ─────────────────────────────
                  _SchoolHero(count: _etabs.length),

                  const SizedBox(height: 18),

                  // ── CONTENU ──────────────────────────
                  if (_loading)
                    const GomorSkeletonList(itemHeight: 90, count: 3)
                  else if (_error != null)
                    GomorErrorView(
                      message: _error!,
                      onRetry: _charger,
                    )
                  else if (_etabs.isEmpty)
                    _EmptyState(onActiver: _activer)
                  else
                    Column(
                      children: [
                        for (int i = 0; i < _etabs.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: _EtabCard(
                              data: _etabs[i],
                              loading: _enteringId ==
                                  _etabs[i]['entreprise_id'],
                              onEnter: () => _entrer(_etabs[i]),
                            ),
                          ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: _activer,
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label:
                              const Text('Activer un autre établissement'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.teacherPrimary,
                            side: BorderSide(
                              color: AppColors.teacherPrimary
                                  .withValues(alpha: 0.35),
                              width: 1.4,
                            ),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 20, vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                            ),
                          ),
                        ),
                      ],
                    ),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SchoolHero extends StatelessWidget {
  final int count;
  const _SchoolHero({required this.count});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppGradients.teacherHero,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: AppShadows.colored(AppColors.teacherPrimary),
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
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'MES ÉTABLISSEMENTS',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.2,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Choisissez une école',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.4,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          count == 0
                              ? 'Activez votre premier établissement'
                              : count == 1
                                  ? '1 établissement activé'
                                  : '$count établissements activés',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 100, height: 100,
                    child: GomorFloat(
                      amplitude: 6,
                      duration: const Duration(seconds: 3),
                      child: const TeacherStudentsIllustration(
                          size: 100, radius: 20),
                    ),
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

class _EtabCard extends StatelessWidget {
  final Map<String, dynamic> data;
  final bool loading;
  final VoidCallback onEnter;

  const _EtabCard({
    required this.data,
    required this.loading,
    required this.onEnter,
  });

  @override
  Widget build(BuildContext context) {
    final nom = (data['etablissement_nom'] ?? 'Établissement').toString();
    final logo = data['etablissement_logo'] as String?;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: loading ? null : onEnter,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(color: AppColors.divider),
            boxShadow: AppShadows.soft,
          ),
          child: Row(
            children: [
              _EtabLogo(logo: logo, nom: nom),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      nom,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.teacherInk,
                      ),
                    ),
                    const SizedBox(height: 3),
                    const Text(
                      'Touchez pour entrer',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              if (loading)
                const SizedBox(
                  width: 22, height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.4,
                    color: AppColors.teacherPrimary,
                  ),
                )
              else
                Container(
                  width: 34, height: 34,
                  decoration: BoxDecoration(
                    gradient: AppGradients.teacherSoftGradient,
                    shape: BoxShape.circle,
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.arrow_forward_rounded,
                    color: AppColors.teacherPrimary,
                    size: 16,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EtabLogo extends StatelessWidget {
  final String? logo;
  final String nom;
  const _EtabLogo({required this.logo, required this.nom});

  @override
  Widget build(BuildContext context) {
    final initials = _initials(nom);

    if (logo != null && logo!.isNotEmpty) {
      return Container(
        width: 52, height: 52,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(15),
          color: Colors.white,
          border: Border.all(color: AppColors.divider),
        ),
        clipBehavior: Clip.antiAlias,
        child: Image.network(
          logo!,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallback(initials),
        ),
      );
    }
    return _fallback(initials);
  }

  Widget _fallback(String initials) {
    return Container(
      width: 52, height: 52,
      decoration: BoxDecoration(
        gradient: AppGradients.teacherAccent,
        borderRadius: BorderRadius.circular(15),
      ),
      alignment: Alignment.center,
      child: initials.isNotEmpty
          ? Text(
              initials,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.5,
              ),
            )
          : const Icon(
              Icons.school_rounded,
              color: Colors.white,
              size: 24,
            ),
    );
  }

  static String _initials(String nom) {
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

class _EmptyState extends StatelessWidget {
  final VoidCallback onActiver;
  const _EmptyState({required this.onActiver});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 32),
      child: Column(
        children: [
          const GomorFloat(
            amplitude: 8,
            child: TinyPeopleKeyIllustration(size: 150),
          ),
          const SizedBox(height: 24),
          const Text(
            'Aucun établissement activé',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.teacherInk,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 24),
            child: Text(
              'Entrez le code d\'activation fourni par l\'administration de votre école.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
                height: 1.5,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.teacherPrimary,
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              onPressed: onActiver,
              icon: const Icon(Icons.vpn_key_rounded, size: 18),
              label: const Text('Activer un établissement'),
            ),
          ),
        ],
      ),
    );
  }
}