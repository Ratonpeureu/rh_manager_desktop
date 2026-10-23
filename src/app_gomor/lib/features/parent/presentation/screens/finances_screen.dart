// lib/features/parent/presentation/screens/finances_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';
class FinancesScreen extends ConsumerStatefulWidget {
  final String eleveId;
  const FinancesScreen({super.key, required this.eleveId});

  @override
  ConsumerState<FinancesScreen> createState() => _FinancesScreenState();
}

class _FinancesScreenState extends ConsumerState<FinancesScreen> {
  static Color _statutColor(String s) {
    switch (s) {
      case 'paye':
        return AppColors.success;
      case 'en_retard':
        return AppColors.danger;
      case 'paye_partiel':
        return AppColors.warning;
      default:
        return AppColors.textMuted;
    }
  }

  static IconData _statutIcon(String s) {
    switch (s) {
      case 'paye':
        return Icons.check_circle_rounded;
      case 'en_retard':
        return Icons.error_rounded;
      case 'paye_partiel':
        return Icons.hourglass_bottom_rounded;
      default:
        return Icons.schedule_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final financeAsync =
        ref.watch(situationFinanciereProvider(widget.eleveId));
    final bootstrapAsync = ref.watch(bootstrapProvider);
    final grilleAsync = ref.watch(grilleFraisEnfantProvider(widget.eleveId));
    final parPeriodeAsync =
        ref.watch(financesParPeriodeProvider(widget.eleveId));

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(situationFinanciereProvider(widget.eleveId));
          ref.invalidate(grilleFraisEnfantProvider(widget.eleveId));
          ref.invalidate(financesParPeriodeProvider(widget.eleveId));
          ref.invalidate(paiementsHistoriqueProvider(widget.eleveId));
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ── Header ──────────────────────────────────────
            SliverAppBar(
              pinned: true,
              expandedHeight: 90,
              backgroundColor: AppColors.background,
              surfaceTintColor: Colors.transparent,
              elevation: 0,
              leading: Padding(
                padding: const EdgeInsets.all(8),
                child: Material(
                  color: Colors.white,
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => Navigator.of(context).maybePop(),
                    child: const Padding(
                      padding: EdgeInsets.all(8),
                      child: Icon(Icons.arrow_back_rounded, size: 18),
                    ),
                  ),
                ),
              ),
              actions: [
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => _declarerPaiement(context),
                      child: const Padding(
                        padding: EdgeInsets.all(10),
                        child: Icon(
                          Icons.add_card_rounded,
                          size: 18,
                          color: AppColors.parentPrimary,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(56, 0, 60, 14),
                title: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Finances',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                    financeAsync.maybeWhen(
                      data: (f) {
                        final solde = (f['solde_restant_fcfa'] ?? 0) as num;
                        return Text(
                          solde <= 0 ? 'Compte à jour' : 'Solde en cours',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textMuted,
                          ),
                        );
                      },
                      orElse: () => const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),

            // ── Contenu ─────────────────────────────────────
            financeAsync.when(
              loading: () => const SliverFillRemaining(
                hasScrollBody: false,
                child: GomorSkeletonList(itemHeight: 130),
              ),
              error: (e, _) => SliverFillRemaining(
                hasScrollBody: false,
                child: GomorErrorView(
                  message: e.toString(),
                  onRetry: () => ref.invalidate(
                    situationFinanciereProvider(widget.eleveId),
                  ),
                ),
              ),
              data: (f) {
                final echeances = (f['echeances'] as List?) ?? [];
                final solde = ((f['solde_restant_fcfa'] ?? 0) as num).toDouble();
                final credit = (f['solde_credit_fcfa'] as num? ?? 0).toDouble();

                return SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      // Hero solde
                      _FinanceHero(
                        solde: solde,
                        totalDu: ((f['total_du_fcfa'] ?? 0) as num).toDouble(),
                        totalPaye:
                            ((f['total_paye_fcfa'] ?? 0) as num).toDouble(),
                        credit: credit,
                      ),

                      // ── Établissement ────────────────────
                      bootstrapAsync.maybeWhen(
                        data: (boot) => boot.etablissement == null
                            ? const SizedBox.shrink()
                            : Padding(
                                padding: const EdgeInsets.only(top: 20),
                                child: _EtablissementCard(
                                  etab: boot.etablissement!,
                                ),
                              ),
                        orElse: () => const SizedBox.shrink(),
                      ),

                      // ── Grille de frais du niveau ────────
                      grilleAsync.maybeWhen(
                        data: (grille) => grille == null
                            ? const SizedBox.shrink()
                            : Padding(
                                padding: const EdgeInsets.only(top: 20),
                                child: _GrilleFraisCard(grille: grille),
                              ),
                        orElse: () => const SizedBox.shrink(),
                      ),

                      // ── Échéances ───────────────────────
                      if (echeances.isNotEmpty) ...[
                        const GomorSectionTitle(
                          title: 'Échéancier',
                          subtitle: 'Échéances à venir',
                        ),
                        ...List.generate(echeances.length, (i) {
                          return Padding(
                            padding: EdgeInsets.only(
                              bottom: i < echeances.length - 1 ? 10 : 0,
                            ),
                            child: _EcheanceCard(
                              echeance: echeances[i],
                              colorFn: _statutColor,
                              iconFn: _statutIcon,
                            ),
                          );
                        }),
                      ],

                      // ── Historique par période ─────────
                      parPeriodeAsync.maybeWhen(
                        data: (data) {
                          final parPeriode =
                              (data['par_periode'] as List?) ?? [];
                          if (parPeriode.isEmpty) {
                            return const SizedBox.shrink();
                          }
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const GomorSectionTitle(
                                title: 'Historique par période',
                                subtitle: 'Vue consolidée par trimestre',
                              ),
                              ...parPeriode.asMap().entries.map((entry) {
                                return Padding(
                                  padding: EdgeInsets.only(
                                    bottom: entry.key < parPeriode.length - 1
                                        ? 12
                                        : 0,
                                  ),
                                  child: _PeriodeFinanceBloc(
                                    bloc: entry.value as Map<String, dynamic>,
                                  ),
                                );
                              }),
                            ],
                          );
                        },
                        orElse: () => const SizedBox.shrink(),
                      ),

                      // ── Derniers paiements ──────────────
                      const GomorSectionTitle(
                        title: 'Derniers paiements',
                        subtitle: 'Historique détaillé',
                      ),
                      _PaiementsHistorique(eleveId: widget.eleveId),

                      const SizedBox(height: 20),

                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton.icon(
                          onPressed: () => _declarerPaiement(context),
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label: const Text('Déclarer un paiement'),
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

  void _declarerPaiement(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _SelectionEcheancesSheet(
        eleveId: widget.eleveId,
        onSuccess: () {
          ref.invalidate(situationFinanciereProvider(widget.eleveId));
          ref.invalidate(financesParPeriodeProvider(widget.eleveId));
        },
      ),
    );
  }


}

// ═══════════════════════════════════════════════════════════════════
//  HERO SOLDE
// ═══════════════════════════════════════════════════════════════════

class _FinanceHero extends StatelessWidget {
  final double solde;
  final double totalDu;
  final double totalPaye;
  final double credit;

  const _FinanceHero({
    required this.solde,
    required this.totalDu,
    required this.totalPaye,
    required this.credit,
  });

  @override
  Widget build(BuildContext context) {
    final ok = solde <= 0;
    final gradient = ok ? AppGradients.green : AppGradients.orange;
    final progression =
        totalDu > 0 ? (totalPaye / totalDu).clamp(0.0, 1.0) : 0.0;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        boxShadow: [
          BoxShadow(
            color: gradient.colors.first.withValues(alpha: 0.35),
            blurRadius: 24,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        child: Stack(
          children: [
            Positioned(
              right: -30,
              top: -30,
              child: Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 20,
              bottom: -40,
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
              child: Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.account_balance_wallet_rounded,
                              color: Colors.white,
                              size: 16,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                ok
                                    ? 'COMPTE À JOUR'
                                    : 'SOLDE RESTANT DÛ',
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1.2,
                                  color:
                                      Colors.white.withValues(alpha: 0.85),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Text(
                          Formatters.fcfa(solde),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 28,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -1.2,
                            height: 1.1,
                          ),
                        ),
                        const SizedBox(height: 14),
                        GomorProgressBar(
                          value: progression,
                          gradient: LinearGradient(
                            colors: [
                              Colors.white,
                              Colors.white.withValues(alpha: 0.7),
                            ],
                          ),
                          height: 7,
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            _HeroMini(
                              label: 'Payé',
                              value: Formatters.fcfaCourt(totalPaye),
                            ),
                            Container(
                              width: 1,
                              height: 24,
                              margin: const EdgeInsets.symmetric(
                                horizontal: 12,
                              ),
                              color: Colors.white.withValues(alpha: 0.2),
                            ),
                            _HeroMini(
                              label: 'Total dû',
                              value: Formatters.fcfaCourt(totalDu),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    flex: 2,
                    child: Center(
                      child: SizedBox(
                        width: 100,
                        height: 100,
                        child: FittedBox(
                          child: ok
                              ? const TrophyIllustration(
                                  size: 100,
                                  animated: false,
                                )
                              : const ManageFinanceIllustration(
                                  size: 100,
                                  animated: false,
                                ),
                        ),
                      ),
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

class _HeroMini extends StatelessWidget {
  final String label;
  final String value;
  const _HeroMini({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label.toUpperCase(),
          style: TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.8,
            color: Colors.white.withValues(alpha: 0.7),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: Colors.white,
            letterSpacing: -0.3,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ÉTABLISSEMENT
// ═══════════════════════════════════════════════════════════════════

class _EtablissementCard extends StatelessWidget {
  final Map<String, dynamic> etab;
  const _EtablissementCard({required this.etab});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  gradient: AppGradients.parentHero,
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.school_rounded,
                  color: Colors.white,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      etab['nom']?.toString() ?? 'Établissement',
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                      ),
                    ),
                    if (etab['slug'] != null)
                      Text(
                        etab['slug'].toString(),
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: AppColors.textMuted,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
          if (etab['telephone'] != null ||
              etab['email_contact'] != null ||
              etab['adresse'] != null) ...[
            const SizedBox(height: 14),
            const Divider(height: 1, color: AppColors.divider),
            const SizedBox(height: 12),
            if (etab['telephone'] != null &&
                etab['telephone'].toString().isNotEmpty)
              _EtabRow(
                icon: Icons.phone_rounded,
                label: etab['telephone'].toString(),
              ),
            if (etab['email_contact'] != null &&
                etab['email_contact'].toString().isNotEmpty)
              _EtabRow(
                icon: Icons.email_rounded,
                label: etab['email_contact'].toString(),
              ),
            if (etab['adresse'] != null &&
                etab['adresse'].toString().isNotEmpty)
              _EtabRow(
                icon: Icons.place_rounded,
                label: etab['adresse'].toString(),
              ),
            if (etab['site_web'] != null &&
                etab['site_web'].toString().isNotEmpty)
              _EtabRow(
                icon: Icons.language_rounded,
                label: etab['site_web'].toString(),
              ),
          ],
        ],
      ),
    );
  }
}

class _EtabRow extends StatelessWidget {
  final IconData icon;
  final String label;
  const _EtabRow({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        children: [
          Icon(icon, size: 14, color: AppColors.parentPrimary),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  GRILLE DE FRAIS
// ═══════════════════════════════════════════════════════════════════

class _GrilleFraisCard extends StatelessWidget {
  final Map<String, dynamic> grille;
  const _GrilleFraisCard({required this.grille});

  @override
  Widget build(BuildContext context) {
    final frais = [
      ('Inscription', grille['frais_inscription_fcfa'], Icons.badge_rounded),
      ('Scolarité annuelle', grille['frais_scolarite_annuel_fcfa'],
          Icons.school_rounded),
      ('Cantine mensuelle', grille['frais_cantine_mensuel_fcfa'],
          Icons.restaurant_rounded),
      ('Transport mensuel', grille['frais_transport_mensuel_fcfa'],
          Icons.directions_bus_rounded),
      ('Uniforme', grille['frais_uniforme_fcfa'], Icons.checkroom_rounded),
      ('Frais d\'examen', grille['frais_examen_fcfa'], Icons.assignment_rounded),
    ].where((t) => t.$2 != null && (t.$2 as num) > 0).toList();

    if (frais.isEmpty) return const SizedBox.shrink();

    final nbTranches = grille['nb_tranches_paiement'];

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: AppGradients.purpleSoft,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: AppColors.parentPrimary.withValues(alpha: 0.15),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const GomorIconBadge(
                icon: Icons.receipt_long_rounded,
                color: AppColors.parentPrimary,
                size: 40,
                filled: true,
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Grille de frais',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Applicable à ce niveau pour l\'année en cours',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              if (nbTranches != null)
                GomorBadge(
                  label: '$nbTranches tranches',
                  color: AppColors.parentPrimary,
                ),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(
            height: 1,
            color: AppColors.parentPrimary,
            thickness: 0.3,
          ),
          const SizedBox(height: 12),
          ...frais.map((f) {
            final montant = (f.$2 as num).toDouble();
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  Icon(f.$3, size: 14, color: AppColors.parentPrimary),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      f.$1,
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  ),
                  Text(
                    Formatters.fcfa(montant),
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: AppColors.parentPrimary,
                      letterSpacing: -0.2,
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  CARTE ÉCHÉANCE
// ═══════════════════════════════════════════════════════════════════

class _EcheanceCard extends StatelessWidget {
  final Map<String, dynamic> echeance;
  final Color Function(String) colorFn;
  final IconData Function(String) iconFn;

  const _EcheanceCard({
    required this.echeance,
    required this.colorFn,
    required this.iconFn,
  });

  @override
  Widget build(BuildContext context) {
    final e = echeance;
    final statut = (e['statut'] ?? '').toString();
    final accent = colorFn(statut);
    final icon = iconFn(statut);

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            alignment: Alignment.center,
            child: Icon(icon, color: accent, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  e['libelle'] ?? '',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(
                      Icons.event_rounded,
                      size: 11,
                      color: AppColors.textMuted,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      Formatters.date(e['date_echeance']),
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                Formatters.fcfa(e['montant_du_fcfa'] ?? 0),
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.3,
                ),
              ),
              const SizedBox(height: 4),
              GomorBadge(
                label: statut.replaceAll('_', ' ').toUpperCase(),
                color: accent,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BLOC FINANCE PAR PÉRIODE
// ═══════════════════════════════════════════════════════════════════

class _PeriodeFinanceBloc extends StatelessWidget {
  final Map<String, dynamic> bloc;
  const _PeriodeFinanceBloc({required this.bloc});

  @override
  Widget build(BuildContext context) {
    final periode = bloc['periode'] as Map<String, dynamic>? ?? {};
    final libelle = periode['libelle'] as String? ?? 'Période';
    final totalDu = (bloc['total_du_fcfa'] as num? ?? 0).toDouble();
    final totalPaye = (bloc['total_paye_fcfa'] as num? ?? 0).toDouble();
    final solde = (bloc['solde_restant_fcfa'] as num? ?? 0).toDouble();
    final retard = (bloc['montant_retard_fcfa'] as num? ?? 0).toDouble();
    final paiements = (bloc['paiements'] as List?) ?? [];

    final ok = solde <= 0;
    final accent = ok
        ? AppColors.success
        : (retard > 0 ? AppColors.danger : AppColors.accentOrange);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      accent.withValues(alpha: 0.15),
                      accent.withValues(alpha: 0.05),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(
                  ok ? Icons.check_circle_rounded : Icons.schedule_rounded,
                  color: accent,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  libelle,
                  style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
              GomorBadge(
                label: ok ? 'À JOUR' : 'EN COURS',
                color: accent,
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _MiniAmount(
                  label: 'Dû',
                  value: Formatters.fcfaCourt(totalDu),
                  color: AppColors.textPrimary,
                ),
              ),
              Expanded(
                child: _MiniAmount(
                  label: 'Payé',
                  value: Formatters.fcfaCourt(totalPaye),
                  color: AppColors.success,
                ),
              ),
              Expanded(
                child: _MiniAmount(
                  label: 'Solde',
                  value: Formatters.fcfaCourt(solde),
                  color: solde > 0 ? AppColors.danger : AppColors.success,
                ),
              ),
            ],
          ),
          if (paiements.isNotEmpty) ...[
            const SizedBox(height: 12),
            const Divider(height: 1, color: AppColors.divider),
            const SizedBox(height: 8),
            ...paiements.take(3).map((p) {
              final pm = p as Map<String, dynamic>;
              return Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  children: [
                    const Icon(
                      Icons.check_rounded,
                      size: 12,
                      color: AppColors.success,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        Formatters.date(pm['date_paiement']),
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.textSecondary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    Text(
                      Formatters.fcfa(pm['montant_fcfa'] ?? 0),
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: AppColors.success,
                      ),
                    ),
                  ],
                ),
              );
            }),
          ],
        ],
      ),
    );
  }
}

class _MiniAmount extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _MiniAmount({
    required this.label,
    required this.value,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label.toUpperCase(),
          style: const TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.8,
            color: AppColors.textMuted,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          value,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: color,
            letterSpacing: -0.3,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HISTORIQUE PAIEMENTS
// ═══════════════════════════════════════════════════════════════════

class _PaiementsHistorique extends ConsumerWidget {
  final String eleveId;
  const _PaiementsHistorique({required this.eleveId});

  static Color _statutColor(String? s) {
    switch (s) {
      case 'valide':
        return AppColors.success;
      case 'rejete':
        return AppColors.danger;
      default:
        return AppColors.warning;
    }
  }

  static String _statutLabel(String? s) {
    switch (s) {
      case 'valide':
        return 'Validé';
      case 'rejete':
        return 'Rejeté';
      default:
        return 'En attente';
    }
  }

  static IconData _statutIcon(String? s) {
    switch (s) {
      case 'valide':
        return Icons.verified_rounded;
      case 'rejete':
        return Icons.cancel_rounded;
      default:
        return Icons.hourglass_top_rounded;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(paiementsHistoriqueProvider(eleveId));

    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.symmetric(vertical: 12),
        child: GomorLoading(),
      ),
      error: (e, _) => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          border: Border.all(color: AppColors.divider),
        ),
        child: Text(
          'Erreur : $e',
          style: const TextStyle(fontSize: 12.5, color: AppColors.danger),
        ),
      ),
      data: (paiements) {
        if (paiements.isEmpty) {
          return Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.xl),
              border: Border.all(color: AppColors.divider),
            ),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: AppColors.textMuted.withValues(alpha: 0.10),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(Icons.receipt_long_rounded,
                      color: AppColors.textMuted, size: 20),
                ),
                const SizedBox(width: 12),
                const Expanded(
                  child: Text(
                    'Aucun paiement enregistré pour le moment.',
                    style: TextStyle(
                        fontSize: 13, color: AppColors.textSecondary),
                  ),
                ),
              ],
            ),
          );
        }

        return Column(
          children: paiements.asMap().entries.map((entry) {
            final p = entry.value;
            final statut = p['statut']?.toString();
            final accent = _statutColor(statut);
            final icon = _statutIcon(statut);
            final label = _statutLabel(statut);

            return Padding(
              padding: EdgeInsets.only(
                bottom: entry.key < paiements.length - 1 ? 8 : 0,
              ),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(AppRadius.xl),
                  border: Border.all(
                    color: statut == 'en_attente_validation' ||
                            statut == null
                        ? accent.withValues(alpha: 0.25)
                        : AppColors.divider,
                    width: statut == 'en_attente_validation' ? 1.4 : 1,
                  ),
                  boxShadow: statut == 'en_attente_validation'
                      ? AppShadows.colored(accent, alpha: 0.10)
                      : AppShadows.soft,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Icône statut
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            accent.withValues(alpha: 0.18),
                            accent.withValues(alpha: 0.08),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      alignment: Alignment.center,
                      child: Icon(icon, color: accent, size: 20),
                    ),
                    const SizedBox(width: 12),

                    // Contenu
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  Formatters.fcfa(p['montant_fcfa'] ?? 0),
                                  style: const TextStyle(
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: -0.3,
                                  ),
                                ),
                              ),
                              // Badge statut
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: accent.withValues(alpha: 0.12),
                                  borderRadius:
                                      BorderRadius.circular(AppRadius.pill),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(icon, size: 10, color: accent),
                                    const SizedBox(width: 4),
                                    Text(
                                      label.toUpperCase(),
                                      style: TextStyle(
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: 0.4,
                                        color: accent,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${p['mode_paiement']} • Reçu ${p['recu_numero']}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: AppColors.textSecondary,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            Formatters.date(p['date_paiement']),
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.textMuted,
                            ),
                          ),
                          // Motif rejet si présent
                          if (statut == 'rejete' &&
                              p['motif_rejet'] != null &&
                              p['motif_rejet'].toString().isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: AppColors.dangerSoft,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                'Motif : ${p['motif_rejet']}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontStyle: FontStyle.italic,
                                  color: AppColors.danger,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        );
      },
    );
  }
}


// ═══════════════════════════════════════════════════════════════════
//  FORMULAIRE DÉCLARER UN PAIEMENT
// ═══════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
//  SÉLECTION DES ÉCHÉANCES À PAYER
// ═══════════════════════════════════════════════════════════════════

class _SelectionEcheancesSheet extends ConsumerStatefulWidget {
  final String eleveId;
  final VoidCallback onSuccess;
  const _SelectionEcheancesSheet({
    required this.eleveId,
    required this.onSuccess,
  });

  @override
  ConsumerState<_SelectionEcheancesSheet> createState() =>
      _SelectionEcheancesSheetState();
}

class _SelectionEcheancesSheetState
    extends ConsumerState<_SelectionEcheancesSheet> {
  Map<String, dynamic>? _data;
  final Set<String> _selectionnees = {};
  String _mode = 'mobile_money';
  bool _loading = true;
  bool _envoi = false;

  static const _modes = [
    (value: 'mobile_money', label: 'Mobile Money', icon: Icons.smartphone_rounded),
    (value: 'virement',     label: 'Virement',     icon: Icons.account_balance_rounded),
    (value: 'especes',      label: 'Espèces',      icon: Icons.payments_rounded),
    (value: 'cheque',       label: 'Chèque',       icon: Icons.receipt_rounded),
  ];

  @override
  void initState() {
    super.initState();
    _charger();
  }

  Future<void> _charger() async {
    try {
      final data = await ref
          .read(parentRepositoryProvider)
          .getEcheancesSelectionnables(widget.eleveId);
      if (mounted) {
        setState(() {
          _data = data;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _loading = false);
        showGomorSnack(context, e.toString(), error: true);
      }
    }
  }

  double get _total {
    final echeances = (_data?['echeances'] as List? ?? []);
    return echeances
        .where((e) => _selectionnees.contains(e['echeance_id']))
        .fold(0.0, (sum, e) => sum + (e['solde_du_fcfa'] as num).toDouble());
  }

  Future<void> _declarer() async {
    setState(() => _envoi = true);
    try {
      final resp = await ref
          .read(parentRepositoryProvider)
          .declarerPaiementEcheances(
            widget.eleveId,
            echeanceIds: _selectionnees.toList(),
            modePaiement: _mode,
            datePaiement: DateTime.now().toIso8601String().split('T').first,
          );
      if (!mounted) return;
      Navigator.of(context).pop();
      widget.onSuccess();
      ref.invalidate(paiementsHistoriqueProvider(widget.eleveId));
      showGomorSnack(
        context,
        'Paiement de ${Formatters.fcfa(resp['montant_fcfa'])} déclaré — en attente de validation',
        icon: Icons.hourglass_top_rounded,
      );
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom,
        ),
        child: DraggableScrollableSheet(
          initialChildSize: 0.85,
          maxChildSize: 0.95,
          minChildSize: 0.5,
          expand: false,
          builder: (_, scrollCtrl) => Column(
            children: [
              // ── Handle ────────────────────────────────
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
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        gradient: AppGradients.parentHero,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      alignment: Alignment.center,
                      child: const Icon(
                        Icons.payments_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Déclarer un paiement',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                            ),
                          ),
                          Text(
                            'Sélectionnez les échéances à régler',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: AppColors.textSecondary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              const Divider(height: 1, color: AppColors.divider),

              // ── Contenu ───────────────────────────────
              Expanded(child: _buildContenu(scrollCtrl)),

              // ── Footer : total + mode + submit ────────
              if (!_loading &&
                  (_data?['echeances'] as List? ?? []).isNotEmpty)
                _buildFooter(context),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildContenu(ScrollController scrollCtrl) {
    if (_loading) {
      return const Center(child: GomorLoading());
    }

    final echeances = (_data?['echeances'] as List? ?? []);
    if (echeances.isEmpty) {
      return const Padding(
        padding: EdgeInsets.all(32),
        child: GomorEmptyView(
          icon: Icons.check_circle_outline_rounded,
          message: 'Aucune échéance à régler — tout est à jour.',
        ),
      );
    }

    return ListView.builder(
      controller: scrollCtrl,
      padding: EdgeInsets.fromLTRB(
        16,
        12,
        16,
        sheetBottomInset(context, extra: 12),
      ),
      itemCount: echeances.length,
      itemBuilder: (_, i) {
        final e = echeances[i] as Map<String, dynamic>;
        final id = e['echeance_id'] as String;
        final selectionnable = e['selectionnable'] == true;
        final estAvance = e['est_avance'] == true;

        return Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: _EcheanceSelectableTile(
            libelle: e['libelle']?.toString() ?? '',
            dateEcheance: e['date_echeance']?.toString() ?? '',
            soldeDu: (e['solde_du_fcfa'] as num? ?? 0).toDouble(),
            statut: e['statut']?.toString() ?? '',
            estAvance: estAvance,
            selectionnable: selectionnable,
            selected: _selectionnees.contains(id),
            onChanged: selectionnable
                ? (checked) {
                    setState(() {
                      if (checked) {
                        _selectionnees.add(id);
                      } else {
                        _selectionnees.remove(id);
                      }
                    });
                  }
                : null,
          ),
        );
      },
    );
  }

  Widget _buildFooter(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        16,
        20,
        sheetBottomInset(context, extra: 12),
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(
          top: BorderSide(color: AppColors.divider.withValues(alpha: 0.6)),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Total
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              gradient: AppGradients.purpleSoft,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(
                color: AppColors.parentPrimary.withValues(alpha: 0.15),
              ),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.receipt_long_rounded,
                  color: AppColors.parentPrimary,
                  size: 20,
                ),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'Total à déclarer',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
                Text(
                  Formatters.fcfa(_total),
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: AppColors.parentPrimary,
                    letterSpacing: -0.5,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Mode de paiement
          const _FieldLabel(label: 'Mode de paiement'),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _modes
                .map((m) => _ModePill(
                      label: m.label,
                      icon: m.icon,
                      selected: _mode == m.value,
                      onTap: () => setState(() => _mode = m.value),
                    ))
                .toList(),
          ),
          const SizedBox(height: 16),

          // Submit
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: (_selectionnees.isEmpty || _envoi) ? null : _declarer,
              icon: _envoi
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2,
                      ),
                    )
                  : const Icon(Icons.check_rounded, size: 18),
              label: Text(
                _envoi
                    ? 'Envoi…'
                    : _selectionnees.isEmpty
                        ? 'Sélectionnez au moins une échéance'
                        : 'Déclarer le paiement de ${Formatters.fcfa(_total)}',
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TUILE ÉCHÉANCE SÉLECTIONNABLE
// ═══════════════════════════════════════════════════════════════════

class _EcheanceSelectableTile extends StatelessWidget {
  final String libelle;
  final String dateEcheance;
  final double soldeDu;
  final String statut;
  final bool estAvance;
  final bool selectionnable;
  final bool selected;
  final ValueChanged<bool>? onChanged;

  const _EcheanceSelectableTile({
    required this.libelle,
    required this.dateEcheance,
    required this.soldeDu,
    required this.statut,
    required this.estAvance,
    required this.selectionnable,
    required this.selected,
    required this.onChanged,
  });

  Color get _accent {
    if (statut == 'en_retard') return AppColors.danger;
    if (statut == 'paye_partiel') return AppColors.warning;
    if (estAvance) return AppColors.accentBlue;
    return AppColors.parentPrimary;
  }

  IconData get _icon {
    if (statut == 'en_retard') return Icons.warning_amber_rounded;
    if (statut == 'paye_partiel') return Icons.hourglass_bottom_rounded;
    if (estAvance) return Icons.schedule_rounded;
    return Icons.event_rounded;
  }

  String get _labelStatut {
    if (statut == 'en_retard') return 'En retard';
    if (statut == 'paye_partiel') return 'Partiel';
    if (estAvance) return 'À venir';
    return 'Dû';
  }

  @override
  Widget build(BuildContext context) {
    final active = selectionnable;
    final accent = _accent;

    return Opacity(
      opacity: active ? 1.0 : 0.5,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          onTap: active ? () => onChanged!(!selected) : null,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: selected
                  ? accent.withValues(alpha: 0.08)
                  : Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(
                color: selected ? accent : AppColors.divider,
                width: selected ? 1.6 : 1,
              ),
              boxShadow: selected
                  ? AppShadows.colored(accent, alpha: 0.15)
                  : AppShadows.soft,
            ),
            child: Row(
              children: [
                // Checkbox
                AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    gradient: selected
                        ? LinearGradient(
                            colors: [accent, accent.withValues(alpha: 0.75)],
                          )
                        : null,
                    color: selected ? null : Colors.white,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: selected ? Colors.transparent : AppColors.divider,
                      width: 1.6,
                    ),
                  ),
                  alignment: Alignment.center,
                  child: selected
                      ? const Icon(
                          Icons.check_rounded,
                          size: 15,
                          color: Colors.white,
                        )
                      : null,
                ),
                const SizedBox(width: 12),

                // Icône + texte
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(_icon, size: 13, color: accent),
                          const SizedBox(width: 5),
                          Expanded(
                            child: Text(
                              libelle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.2,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Text(
                            Formatters.date(dateEcheance),
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.textMuted,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: 0.12),
                              borderRadius:
                                  BorderRadius.circular(AppRadius.pill),
                            ),
                            child: Text(
                              _labelStatut.toUpperCase(),
                              style: TextStyle(
                                fontSize: 8.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.4,
                                color: accent,
                              ),
                            ),
                          ),
                          if (!active) ...[
                            const SizedBox(width: 6),
                            const Flexible(
                              child: Text(
                                'Réglez d\'abord les échéances dues',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 9.5,
                                  color: AppColors.warning,
                                  fontWeight: FontWeight.w700,
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),

                // Montant
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      Formatters.fcfa(soldeDu),
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                        color: selected ? accent : AppColors.textPrimary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  final String label;
  const _FieldLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8, left: 2),
      child: Text(
        label.toUpperCase(),
        style: const TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.1,
          color: AppColors.textMuted,
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  MODE PILL
// ═══════════════════════════════════════════════════════════════════

class _ModePill extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _ModePill({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected
          ? AppColors.parentPrimary.withValues(alpha: 0.15)
          : AppColors.surfaceAlt,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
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
  }
}