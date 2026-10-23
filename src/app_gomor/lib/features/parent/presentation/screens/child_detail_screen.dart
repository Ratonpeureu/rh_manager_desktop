// lib/features/parent/presentation/screens/child_detail_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/parent_providers.dart';
import '../../../../core/widgets/sheet_helpers.dart';

// ═══════════════════════════════════════════════════════════════════
//  ÉCRAN DÉTAIL ENFANT — refonte complète
// ═══════════════════════════════════════════════════════════════════

class ChildDetailScreen extends ConsumerWidget {
  final String eleveId;
  final String nom;

  const ChildDetailScreen({
    super.key,
    required this.eleveId,
    required this.nom,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // ── Providers principaux ──────────────────────────────
    final financeAsync = ref.watch(situationFinanciereProvider(eleveId));
    final absencesAsync = ref.watch(absencesRetardsProvider(eleveId));
    final classeAsync = ref.watch(classeCouranteProvider(eleveId));
    final enfantsAsync = ref.watch(mesEnfantsProvider);

    // ── Providers "compteurs" pour les badges ─────────────
    final devoirsAsync = ref.watch(devoirsProvider(eleveId));
    final annoncesAsync = ref.watch(annoncesEnfantProvider(eleveId));
    final sigsAsync = ref.watch(signaturesEnAttenteProvider);
    final convsAsync = ref.watch(
      convocationsArchivesProvider(ConvocationFilter(eleveId: eleveId)),
    );
    final eventsAsync = ref.watch(
      evenementsArchivesProvider(const EvenementFilter()),
    );

    // ── Calcul des compteurs ──────────────────────────────
    final devoirsCount = devoirsAsync.maybeWhen(
      data: (list) => list
          .where((d) =>
              d['statut'] == 'a_faire' || d['statut'] == 'en_retard')
          .length,
      orElse: () => 0,
    );
    final annoncesCount = annoncesAsync.maybeWhen(
      data: (list) => list.length,
      orElse: () => 0,
    );
    final sigsCount = sigsAsync.maybeWhen(
      data: (list) => list
          .where((s) => (s as Map)['eleve_id'] == eleveId)
          .length,
      orElse: () => 0,
    );
    final convsCount = convsAsync.maybeWhen(
      data: (list) => list
          .where((c) =>
              c['statut'] == 'envoyee' || c['statut'] == 'recue')
          .length,
      orElse: () => 0,
    );
    final eventsCount = eventsAsync.maybeWhen(
      data: (list) {
        final now = DateTime.now();
        return list.where((e) {
          // Ne compter que les événements qui requièrent une autorisation
          if (e['necessite_autorisation_parentale'] != true) return false;
          final d = DateTime.tryParse(e['date_debut']?.toString() ?? '');
          return d != null && d.isAfter(now);
        }).length;
      },
      orElse: () => 0,
    );

    // ── Enfant courant (photo + infos) ────────────────────
    final enfant = enfantsAsync.maybeWhen(
      data: (list) => list.firstWhere(
        (e) => e['eleve_id'] == eleveId,
        orElse: () => <String, dynamic>{},
      ),
      orElse: () => <String, dynamic>{},
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        color: AppColors.parentPrimary,
        onRefresh: () async {
          ref.invalidate(situationFinanciereProvider(eleveId));
          ref.invalidate(absencesRetardsProvider(eleveId));
          ref.invalidate(classeCouranteProvider(eleveId));
          ref.invalidate(devoirsProvider(eleveId));
          ref.invalidate(annoncesEnfantProvider(eleveId));
          ref.invalidate(signaturesEnAttenteProvider);
          ref.invalidate(convocationsArchivesProvider);
          ref.invalidate(evenementsArchivesProvider);
        },
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          slivers: [
            // ═══════════════════════════════════════════════
            //  APPBAR
            // ═══════════════════════════════════════════════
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
                    onTap: () => context.pop(),
                    child: const Padding(
                      padding: EdgeInsets.all(8),
                      child: Icon(Icons.arrow_back_rounded, size: 18),
                    ),
                  ),
                ),
              ),
              flexibleSpace: FlexibleSpaceBar(
                titlePadding: const EdgeInsets.fromLTRB(56, 0, 16, 14),
                title: Text(
                  nom,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
              ),
            ),

            // ═══════════════════════════════════════════════
            //  CONTENU
            // ═══════════════════════════════════════════════
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // ── 1. Hero (enfant + solde) ────────────
                  _FadeSlideIn(
                    delay: 0,
                    child: financeAsync.when(
                      loading: () => const GomorSkeletonCard(height: 200),
                      error: (e, _) => _FinanceErrorCard(
                        message: e.toString(),
                        onRetry: () => ref.invalidate(
                          situationFinanciereProvider(eleveId),
                        ),
                      ),
                      data: (f) {
                        final solde =
                            ((f['solde_restant_fcfa'] ?? 0) as num).toDouble();
                        final absData = absencesAsync.valueOrNull ?? {};
                        final totaux =
                            (absData['totaux'] as Map?) ?? const {};
                        final absences = (totaux['absent'] as int? ?? 0) +
                            (totaux['absent_justifie'] as int? ?? 0);
                        final retards = totaux['retard'] as int? ?? 0;
                        final classeLibelle = classeAsync.valueOrNull
                                ?['classe']?['libelle']
                            ?.toString();
                        return _ChildHeroCard(
                          eleveId: eleveId,
                          nom: nom,
                          enfant: enfant,
                          classe: classeLibelle,
                          solde: solde,
                          moyenne: null,
                          absences: absences,
                          retards: retards,
                          onVoirFinances: () =>
                              context.push('/parent/child/$eleveId/finances'),
                        );
                      },
                    ),
                  ),

                  // ── 2. Bannière "à traiter" si nécessaire ──
                  if (convsCount > 0 ||
                      sigsCount > 0 ||
                      eventsCount > 0) ...[
                    const SizedBox(height: 14),
                    _FadeSlideIn(
                      delay: 60,
                      child: _PendingActionsBanner(
                        convocations: convsCount,
                        signatures: sigsCount,
                        events: eventsCount,
                        onConvocations: () =>
                            context.push('/parent/convocations'),
                        onSignatures: () =>
                            context.push('/parent/signatures'),
                        onEvents: () =>
                            context.push('/parent/evenements'),
                      ),
                    ),
                  ],

                  // ── 3. Section "Suivi scolaire" ────────────
                  _FadeSlideIn(
                    delay: 100,
                    child: const GomorSectionTitle(
                      title: 'Suivi scolaire',
                      subtitle: 'Notes, bulletins, devoirs et paiements',
                    ),
                  ),

                  _FadeSlideIn(
                    delay: 140,
                    child: GridView.count(
                      crossAxisCount: 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      childAspectRatio: 1.35,
                      children: [
                        _TuileCard(
                          label: 'Notes',
                          subtitle: 'Évaluations',
                          icon: Icons.grade_rounded,
                          color: AppColors.parentPrimary,
                          onTap: () =>
                              context.push('/parent/child/$eleveId/notes'),
                        ),
                        _TuileCard(
                          label: 'Bulletins',
                          subtitle: 'Par période',
                          icon: Icons.description_rounded,
                          color: AppColors.accentTeal,
                          onTap: () => context
                              .push('/parent/child/$eleveId/bulletin'),
                        ),
                        _TuileCard(
                          label: 'Devoirs',
                          subtitle: 'À rendre',
                          icon: Icons.assignment_rounded,
                          color: AppColors.accentOrange,
                          badgeCount: devoirsCount,
                          onTap: () =>
                              context.push('/parent/child/$eleveId/devoirs'),
                        ),
                        _TuileCard(
                          label: 'Finances',
                          subtitle: 'Échéances',
                          icon: Icons.payments_rounded,
                          color: AppColors.accentPink,
                          onTap: () => context
                              .push('/parent/child/$eleveId/finances'),
                        ),
                        _TuileCard(
                          label: 'Documents',
                          subtitle: 'Dossier élève',
                          icon: Icons.folder_rounded,
                          color: AppColors.accentBlue,
                          onTap: () => context
                              .push('/parent/child/$eleveId/documents'),
                        ),
                        _TuileCard(
                          label: 'Programme',
                          subtitle: 'Leçons officielles',
                          icon: Icons.menu_book_rounded,
                          color: AppColors.accentNavy,
                          onTap: () => context.push(
                            '/parent/child/$eleveId/programme',
                            extra: nom,
                          ),
                        ),
                        _TuileCard(
                          label: 'Photos',
                          subtitle: 'Souvenirs',
                          icon: Icons.photo_library_rounded,
                          color: AppColors.accentPurple,
                          onTap: () =>
                              context.push('/parent/child/$eleveId/photos'),
                        ),
                      ],
                    ),
                  ),

                  // ── 4. Section "Communication" ─────────────
                  _FadeSlideIn(
                    delay: 180,
                    child: const GomorSectionTitle(
                      title: 'Communication',
                      subtitle: 'Restez en contact avec l\'école',
                    ),
                  ),

                  _FadeSlideIn(
                    delay: 220,
                    child: _VieScolaireCard(
                      items: [
                        _VieItem(
                          icon: Icons.event_available_rounded,
                          color: AppColors.accentOrange,
                          title: 'Convocations',
                          subtitle: 'Rencontres demandées',
                          badgeCount: convsCount,
                          onTap: () =>
                              context.push('/parent/convocations'),
                        ),
                        _VieItem(
                          icon: Icons.celebration_rounded,
                          color: AppColors.accentPink,
                          title: 'Événements',
                          subtitle: 'Sorties, kermesses',
                          badgeCount: eventsCount,
                          onTap: () =>
                              context.push('/parent/evenements'),
                        ),
                        _VieItem(
                          icon: Icons.edit_document,
                          color: AppColors.accentPurple,
                          title: 'Signatures',
                          subtitle: 'Documents à signer',
                          badgeCount: sigsCount,
                          onTap: () => context.push('/parent/signatures'),
                        ),
                        _VieItem(
                          icon: Icons.campaign_rounded,
                          color: AppColors.parentPrimary,
                          title: 'Annonces de classe',
                          subtitle: 'Messages des enseignants',
                          badgeCount: annoncesCount,
                          onTap: () => _openList(
                            context,
                            ref,
                            'Annonces de classe',
                            annoncesEnfantProvider(eleveId),
                            (v) => _SimpleSheetItem(
                              title: v['titre'] ?? '',
                              subtitle: v['contenu'] ?? '',
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // ── 5. Section "Enseignants & suivi" ──────
                  _FadeSlideIn(
                    delay: 260,
                    child: const GomorSectionTitle(
                      title: 'Enseignants & suivi',
                    ),
                  ),

                  _FadeSlideIn(
                    delay: 300,
                    child: _VieScolaireCard(
                      items: [
                        _VieItem(
                          icon: Icons.school_rounded,
                          color: AppColors.accentTeal,
                          title: 'Enseignants',
                          subtitle: 'Qui enseigne à votre enfant',
                          onTap: () => _openEnseignants(context, ref),
                        ),
                        _VieItem(
                          icon: Icons.calendar_month_rounded,
                          color: AppColors.parentPrimary,
                          title: 'Emploi du temps',
                          subtitle: 'Planning de la semaine',
                          onTap: () async {
                            final edt = await ref
                                .read(parentRepositoryProvider)
                                .getEmploiDuTemps(eleveId);
                            if (context.mounted) _showEdtSheet(context, edt);
                          },
                        ),
                        _VieItem(
                          icon: Icons.restaurant_rounded,
                          color: AppColors.accentBlue,
                          title: 'Services souscrits',
                          subtitle: 'Cantine, transport',
                          onTap: () async {
                            final services = await ref
                                .read(parentRepositoryProvider)
                                .getServicesSouscrits(eleveId);
                            if (context.mounted) {
                              _showServicesSheet(context, services);
                            }
                          },
                        ),
                      ],
                    ),
                  ),

                  // ── 6. Section "Santé & vie scolaire" ─────
                  _FadeSlideIn(
                    delay: 340,
                    child: const GomorSectionTitle(
                      title: 'Santé & vie scolaire',
                    ),
                  ),

                  _FadeSlideIn(
                    delay: 380,
                    child: _VieScolaireCard(
                      items: [
                        _VieItem(
                          icon: Icons.favorite_rounded,
                          color: AppColors.danger,
                          title: 'Infirmerie',
                          subtitle: 'Historique des visites',
                          onTap: () => _openList(
                            context,
                            ref,
                            'Visites infirmerie',
                            visitesInfirmerieProvider(eleveId),
                            (v) => _SimpleSheetItem(
                              title: v['motif'] ?? '',
                              subtitle:
                                  Formatters.dateTime(v['date_visite']),
                            ),
                          ),
                        ),
                        _VieItem(
                          icon: Icons.menu_book_rounded,
                          color: AppColors.accentTeal,
                          title: 'Bibliothèque',
                          subtitle: 'Emprunts en cours',
                          onTap: () => _openList(
                            context,
                            ref,
                            'Emprunts',
                            empruntsProvider(eleveId),
                            (v) => _SimpleSheetItem(
                              title: v['titre'] ?? '',
                              subtitle:
                                  'Retour prévu : ${Formatters.date(v['date_retour_prevue'])}',
                              badge: GomorBadge(
                                label: v['statut'] ?? '',
                                color: v['statut'] == 'en_retard'
                                    ? AppColors.danger
                                    : AppColors.success,
                              ),
                            ),
                          ),
                        ),
                        _VieItem(
                          icon: Icons.gavel_rounded,
                          color: AppColors.accentCoral,
                          title: 'Discipline',
                          subtitle: 'Sanctions éventuelles',
                          onTap: () => _openList(
                            context,
                            ref,
                            'Sanctions',
                            sanctionsProvider(eleveId),
                            (v) => _SimpleSheetItem(
                              title: v['type_sanction'] ?? '',
                              subtitle: v['motif'] ?? '',
                              trailingText:
                                  Formatters.date(v['date_sanction']),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 24),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  ENSEIGNANTS — bottom sheet
  // ═══════════════════════════════════════════════════════════════
  void _openEnseignants(BuildContext context, WidgetRef ref) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, ctrl) => Consumer(
          builder: (ctx, ref, _) {
            final ens = ref.watch(enseignantsEnfantProvider(eleveId));
            return Column(
              children: [
                const _SheetHandle(),
                const Padding(
                  padding: EdgeInsets.fromLTRB(20, 0, 20, 12),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      'Enseignants',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: ens.when(
                    loading: () => const GomorLoading(),
                    error: (e, _) =>
                        GomorErrorView(message: e.toString()),
                    data: (list) => list.isEmpty
                        ? const GomorEmptyView(
                            message: 'Aucun enseignant affecté.',
                            icon: Icons.school_rounded,
                          )
                        : ListView.builder(
                            controller: ctrl,
                            padding: EdgeInsets.fromLTRB(
                              16,
                              8,
                              16,
                              sheetBottomInset(context, extra: 8),
                            ),
                            itemCount: list.length,
                            itemBuilder: (_, i) {
                              final e = list[i] as Map<String, dynamic>;
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Container(
                                  padding: const EdgeInsets.all(14),
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(
                                      AppRadius.lg,
                                    ),
                                    border: Border.all(
                                      color: AppColors.divider,
                                    ),
                                  ),
                                  child: Row(
                                    children: [
                                      const GomorIconBadge(
                                        icon: Icons.menu_book_rounded,
                                        color: AppColors.parentPrimary,
                                        size: 40,
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              e['matiere'] as String? ?? '',
                                              maxLines: 1,
                                              overflow:
                                                  TextOverflow.ellipsis,
                                              style: const TextStyle(
                                                fontWeight:
                                                    FontWeight.w800,
                                                fontSize: 14,
                                              ),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              e['enseignant_nom']
                                                      as String? ??
                                                  'Enseignant non affecté',
                                              maxLines: 1,
                                              overflow:
                                                  TextOverflow.ellipsis,
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: AppColors
                                                    .textSecondary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      if (e['coefficient'] != null)
                                        GomorBadge(
                                          label:
                                              'Coef ${e['coefficient']}',
                                          color: AppColors.parentPrimary,
                                        ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  BOTTOM SHEET — liste générique
  // ═══════════════════════════════════════════════════════════════
  void _openList<T>(
    BuildContext context,
    WidgetRef ref,
    String title,
    ProviderListenable<AsyncValue<List<dynamic>>> provider,
    Widget Function(dynamic) itemBuilder,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.92,
        minChildSize: 0.4,
        expand: false,
        builder: (ctx, scrollCtrl) => Consumer(
          builder: (ctx, ref, _) {
            final asyncList = ref.watch(provider);
            return Column(
              children: [
                const _SheetHandle(),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: asyncList.when(
                    loading: () => const GomorLoading(),
                    error: (e, _) => GomorErrorView(message: e.toString()),
                    data: (list) => list.isEmpty
                        ? const GomorEmptyView(
                            message: 'Rien à afficher pour le moment.',
                            icon: Icons.inbox_rounded,
                          )
                        : ListView.builder(
                            controller: scrollCtrl,
                            padding: EdgeInsets.fromLTRB(
                              16,
                              8,
                              16,
                              sheetBottomInset(context, extra: 8),
                            ),
                            itemCount: list.length,
                            itemBuilder: (_, i) => Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: itemBuilder(list[i]),
                            ),
                          ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  SERVICES SOUSCRITS
  // ═══════════════════════════════════════════════════════════════
  void _showServicesSheet(BuildContext context, Map<String, dynamic> services) {
    final cantine = services['cantine'] as List? ?? [];
    final transport = services['transport'] as List? ?? [];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const _SheetHandle(),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
              child: Align(
                alignment: Alignment.centerLeft,
                child: const Text(
                  'Services souscrits',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
              ),
            ),
            const Divider(height: 1, color: AppColors.divider),
            Flexible(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(
                  20,
                  16,
                  20,
                  sheetBottomInset(context, extra: 8),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const _ServiceHeader(
                      icon: Icons.restaurant_rounded,
                      color: AppColors.accentOrange,
                      label: 'Cantine',
                    ),
                    const SizedBox(height: 8),
                    if (cantine.isEmpty)
                      const Padding(
                        padding: EdgeInsets.only(left: 46, bottom: 8),
                        child: Text(
                          'Aucun abonnement cantine',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      )
                    else
                      ...cantine.map(
                        (c) => Padding(
                          padding: const EdgeInsets.only(left: 46, bottom: 6),
                          child: Text(
                            '• ${c['formule'] ?? ''}',
                            style: const TextStyle(fontSize: 13.5),
                          ),
                        ),
                      ),
                    const SizedBox(height: 18),
                    const _ServiceHeader(
                      icon: Icons.directions_bus_rounded,
                      color: AppColors.accentBlue,
                      label: 'Transport',
                    ),
                    const SizedBox(height: 8),
                    if (transport.isEmpty)
                      const Padding(
                        padding: EdgeInsets.only(left: 46),
                        child: Text(
                          'Aucun abonnement transport',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      )
                    else
                      ...transport.map(
                        (t) => Padding(
                          padding: const EdgeInsets.only(left: 46, bottom: 6),
                          child: Text(
                            '• ${t['arret_nom'] ?? ''}',
                            style: const TextStyle(fontSize: 13.5),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  EMPLOI DU TEMPS
  // ═══════════════════════════════════════════════════════════════
  void _showEdtSheet(BuildContext context, Map<String, dynamic> edt) {
    final grille = edt['grille'] as Map? ?? {};

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.75,
        maxChildSize: 0.92,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => Column(
        children: [
          const _SheetHandle(),
          const Padding(
            padding: EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: Row(
              children: [
                Icon(
                  Icons.calendar_month_rounded,
                  color: AppColors.parentPrimary,
                ),
                SizedBox(width: 10),
                Text(
                  'Emploi du temps',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: _hasAnyCreneau(grille)
                ? ListView(
                    controller: scrollCtrl,
                    padding: EdgeInsets.fromLTRB(
                      16,
                      4,
                      16,
                      sheetBottomInset(context, extra: 8),
                    ),
                    children: [
                      for (int jour = 0; jour < 7; jour++)
                        if ((grille['$jour'] as List? ??
                                grille[jour] as List? ??
                                [])
                            .isNotEmpty)
                          _buildJourSection(jour, grille),
                    ],
                  )
                : const _EmptyEdtState(),
          ),
        ],
      ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  HERO ENFANT — carte gradient + photo + solde + stats
// ═══════════════════════════════════════════════════════════════════

class _ChildHeroCard extends StatelessWidget {
  final String eleveId;
  final String nom;
  final Map<String, dynamic> enfant;
  final String? classe;
  final double solde;
  final double? moyenne;
  final int absences;
  final int retards;
  final VoidCallback onVoirFinances;

  const _ChildHeroCard({
    required this.eleveId,
    required this.nom,
    required this.enfant,
    required this.classe,
    required this.solde,
    required this.moyenne,
    required this.absences,
    required this.retards,
    required this.onVoirFinances,
  });

  @override
  Widget build(BuildContext context) {
    final ok = solde <= 0;
    final gradient = ok ? AppGradients.green : AppGradients.orange;
    final photo = enfant['photo_url'] as String?;

    final prenom = (enfant['prenom'] ?? '').toString().trim();
    final nomFamille = (enfant['nom'] ?? '').toString().trim();
    final initiales = '${prenom.isNotEmpty ? prenom[0] : ''}'
            '${nomFamille.isNotEmpty ? nomFamille[0] : ''}'
        .toUpperCase();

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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: 56,
                        height: 56,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.2),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.4),
                            width: 2,
                          ),
                        ),
                        alignment: Alignment.center,
                        clipBehavior: Clip.antiAlias,
                        child: photo != null && photo.isNotEmpty
                            ? Image.network(
                                photo,
                                width: 56,
                                height: 56,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) => Text(
                                  initiales.isEmpty ? '?' : initiales,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              )
                            : Text(
                                initiales.isEmpty ? '?' : initiales,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 20,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              nom,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.4,
                                height: 1.15,
                              ),
                            ),
                            if (classe != null) ...[
                              const SizedBox(height: 2),
                              Text(
                                classe!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: Colors.white
                                      .withValues(alpha: 0.85),
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                ok
                                    ? 'COMPTE À JOUR'
                                    : 'SOLDE À RÉGLER',
                                style: TextStyle(
                                  color: Colors.white
                                      .withValues(alpha: 0.85),
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1.1,
                                ),
                              ),
                              const SizedBox(height: 4),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  Formatters.fcfa(solde),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 22,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: -0.8,
                                    height: 1.1,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Material(
                          color: Colors.white,
                          shape: const CircleBorder(),
                          child: InkWell(
                            customBorder: const CircleBorder(),
                            onTap: onVoirFinances,
                            child: const Padding(
                              padding: EdgeInsets.all(10),
                              child: Icon(
                                Icons.arrow_forward_rounded,
                                size: 16,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 12),

                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _QuickStat(
                        icon: Icons.event_busy_rounded,
                        label: 'Absences',
                        value: '$absences',
                      ),
                      _QuickStat(
                        icon: Icons.schedule_rounded,
                        label: 'Retards',
                        value: '$retards',
                      ),
                      if (moyenne != null)
                        _QuickStat(
                          icon: Icons.grade_rounded,
                          label: 'Moyenne',
                          value: moyenne!.toStringAsFixed(1),
                        ),
                    ],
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

class _QuickStat extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _QuickStat({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 13),
          const SizedBox(width: 6),
          Text(
            '$label ',
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.75),
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  BANNIÈRE "ACTIONS REQUISES"
// ═══════════════════════════════════════════════════════════════════

class _PendingActionsBanner extends StatelessWidget {
  final int convocations;
  final int signatures;
  final int events;
  final VoidCallback onConvocations;
  final VoidCallback onSignatures;
  final VoidCallback onEvents;

  const _PendingActionsBanner({
    required this.convocations,
    required this.signatures,
    required this.events,
    required this.onConvocations,
    required this.onSignatures,
    required this.onEvents,
  });

  @override
  Widget build(BuildContext context) {
    final total = convocations + signatures + events;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: AppGradients.orangeSoft,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: AppColors.accentOrange.withValues(alpha: 0.3),
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.accentOrange.withValues(alpha: 0.15),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: const BoxDecoration(
                  color: AppColors.accentOrange,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.priority_high_rounded,
                  color: Colors.white,
                  size: 14,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  '$total action${total > 1 ? 's' : ''} à traiter',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: AppColors.textPrimary,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (convocations > 0)
                _PendingChip(
                  icon: Icons.event_available_rounded,
                  label: '$convocations convocation'
                      '${convocations > 1 ? 's' : ''}',
                  onTap: onConvocations,
                ),
              if (signatures > 0)
                _PendingChip(
                  icon: Icons.edit_document,
                  label: '$signatures signature'
                      '${signatures > 1 ? 's' : ''}',
                  onTap: onSignatures,
                ),
              if (events > 0)
                _PendingChip(
                  icon: Icons.celebration_rounded,
                  label: '$events événement'
                      '${events > 1 ? 's' : ''}',
                  onTap: onEvents,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _PendingChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  const _PendingChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        onTap: onTap,
        child: Padding(
          padding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: AppColors.accentOrange),
              const SizedBox(width: 6),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textPrimary,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(width: 4),
              const Icon(
                Icons.chevron_right_rounded,
                size: 14,
                color: AppColors.textMuted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TUILE — carte gradient pastel avec badge + overflow-proof
// ═══════════════════════════════════════════════════════════════════

class _TuileCard extends StatelessWidget {
  final String label;
  final String subtitle;
  final IconData icon;
  final Color color;
  final int badgeCount;
  final VoidCallback onTap;

  const _TuileCard({
    required this.label,
    required this.subtitle,
    required this.icon,
    required this.color,
    this.badgeCount = 0,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                color.withValues(alpha: 0.15),
                color.withValues(alpha: 0.05),
              ],
            ),
            borderRadius: BorderRadius.circular(AppRadius.xl),
            border: Border.all(color: color.withValues(alpha: 0.15)),
          ),
          child: Stack(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: AppShadows.soft,
                    ),
                    alignment: Alignment.center,
                    child: Icon(icon, color: color, size: 20),
                  ),
                  const Spacer(),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary
                          .withValues(alpha: 0.85),
                    ),
                  ),
                ],
              ),
              if (badgeCount > 0)
                Positioned(
                  top: 0,
                  right: 0,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 7, vertical: 2),
                    constraints: const BoxConstraints(minWidth: 20),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [
                          Color(0xFFFF5757),
                          Color(0xFFE13D3D),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(
                        color: Colors.white,
                        width: 1.5,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.danger
                              .withValues(alpha: 0.35),
                          blurRadius: 6,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      badgeCount > 99 ? '99+' : '$badgeCount',
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                        height: 1.2,
                      ),
                    ),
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
//  VIE SCOLAIRE — carte groupée d'items avec badges
// ═══════════════════════════════════════════════════════════════════

class _VieItem {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final int badgeCount;
  final VoidCallback onTap;
  _VieItem({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    this.badgeCount = 0,
    required this.onTap,
  });
}

class _VieScolaireCard extends StatelessWidget {
  final List<_VieItem> items;
  const _VieScolaireCard({required this.items});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.divider),
        boxShadow: AppShadows.soft,
      ),
      child: Column(
        children: [
          for (int i = 0; i < items.length; i++) ...[
            _VieTile(item: items[i]),
            if (i < items.length - 1)
              const Padding(
                padding: EdgeInsets.only(left: 68),
                child: Divider(
                  height: 1,
                  color: AppColors.divider,
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _VieTile extends StatelessWidget {
  final _VieItem item;
  const _VieTile({required this.item});

  @override
  Widget build(BuildContext context) {
    final hasBadge = item.badgeCount > 0;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: item.onTap,
        child: Padding(
          padding:
              const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: item.color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(item.icon, color: item.color, size: 20),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      item.subtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              if (hasBadge) ...[
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 3),
                  constraints: const BoxConstraints(minWidth: 22),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        item.color,
                        item.color.withValues(alpha: 0.75),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(99),
                    boxShadow: [
                      BoxShadow(
                        color: item.color.withValues(alpha: 0.35),
                        blurRadius: 6,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    item.badgeCount > 99 ? '99+' : '${item.badgeCount}',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                      height: 1.2,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
              ],
              const Icon(
                Icons.chevron_right_rounded,
                color: AppColors.textMuted,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SERVICE HEADER
// ═══════════════════════════════════════════════════════════════════

class _ServiceHeader extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label;
  const _ServiceHeader({
    required this.icon,
    required this.color,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        GomorIconBadge(icon: icon, color: color, size: 36),
        const SizedBox(width: 10),
        Text(
          label,
          style: const TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 15,
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ITEMS GÉNÉRIQUES POUR BOTTOM SHEETS
// ═══════════════════════════════════════════════════════════════════

class _SimpleSheetItem extends StatelessWidget {
  final String title;
  final String subtitle;
  final Widget? badge;
  final String? trailingText;

  const _SimpleSheetItem({
    required this.title,
    required this.subtitle,
    this.badge,
    this.trailingText,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          if (badge != null) ...[
            const SizedBox(width: 8),
            badge!,
          ],
          if (trailingText != null) ...[
            const SizedBox(width: 8),
            Text(
              trailingText!,
              style: const TextStyle(
                fontSize: 11.5,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
//  ANIMATION — fade + slide entrée staggered
// ═══════════════════════════════════════════════════════════════════

class _FadeSlideIn extends StatefulWidget {
  final Widget child;
  final int delay;
  const _FadeSlideIn({required this.child, this.delay = 0});

  @override
  State<_FadeSlideIn> createState() => _FadeSlideInState();
}

class _FadeSlideInState extends State<_FadeSlideIn>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 480),
    );
    _fade = CurvedAnimation(parent: _ctrl, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: _ctrl, curve: Curves.easeOutCubic),
    );

    Future.delayed(Duration(milliseconds: widget.delay), () {
      if (mounted) _ctrl.forward();
    });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(
        position: _slide,
        child: widget.child,
      ),
    );
  }
}







class _FinanceErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _FinanceErrorCard({
    required this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(AppRadius.xxl),
        border: Border.all(
          color: AppColors.danger.withValues(alpha: 0.25),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40, height: 40,
                decoration: BoxDecoration(
                  color: AppColors.danger.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: const Icon(Icons.cloud_off_rounded,
                    color: AppColors.danger, size: 20),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Text(
                  'Impossible de charger la situation financière',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            message,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 12,
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('Réessayer'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.danger,
                side: const BorderSide(color: AppColors.danger),
              ),
            ),
          ),
        ],
      ),
    );
  }
}



// ═══════════════════════════════════════════════════════════════════
//  HANDLE
// ═══════════════════════════════════════════════════════════════════

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 10, bottom: 14),
      width: 40,
      height: 4,
      decoration: BoxDecoration(
        color: AppColors.divider,
        borderRadius: BorderRadius.circular(99),
      ),
    );
  }
}


bool _hasAnyCreneau(Map grille) {
  for (int jour = 0; jour < 7; jour++) {
    final list = grille['$jour'] as List? ?? grille[jour] as List? ?? [];
    if (list.isNotEmpty) return true;
  }
  return false;
}

Widget _buildJourSection(int jour, Map grille) {
  final creneaux = (grille['$jour'] as List? ?? grille[jour] as List? ?? []);
  return Padding(
    padding: const EdgeInsets.only(bottom: 14),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text(
            Formatters.joursSemaine(jour).toUpperCase(),
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.2,
              color: AppColors.parentPrimary,
            ),
          ),
        ),
        ...creneaux.map((c) => Container(
          margin: const EdgeInsets.only(bottom: 6),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.divider),
          ),
          child: Row(
            children: [
              Container(
                width: 3,
                height: 32,
                decoration: BoxDecoration(
                  gradient: AppGradients.parentHero,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c['matiere'] ?? c['type'] ?? '',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${c['heure_debut']} - ${c['heure_fin']}'
                      '${c['salle'] != null ? ' • Salle ${c['salle']}' : ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        )),
      ],
    ),
  );
}


class _EmptyEdtState extends StatelessWidget {
  const _EmptyEdtState();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const GomorFloat(
            amplitude: 8,
            child: SettingIllustration(size: 140),
          ),
          const SizedBox(height: 20),
          const Text(
            'Emploi du temps non disponible',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.3,
              color: AppColors.textPrimary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          const Text(
            'Aucun créneau n\'a encore été planifié pour cette classe. '
            'L\'administration de l\'établissement doit configurer l\'emploi du temps.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12.5,
              height: 1.4,
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}
















