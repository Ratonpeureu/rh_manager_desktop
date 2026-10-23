import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/gomor_illustrations.dart';
import '../providers/auth_provider.dart';

class ParentEtablissementsScreen extends ConsumerStatefulWidget {
  const ParentEtablissementsScreen({super.key});

  @override
  ConsumerState<ParentEtablissementsScreen> createState() =>
      _ParentEtablissementsScreenState();
}

class _ParentEtablissementsScreenState
    extends ConsumerState<ParentEtablissementsScreen> {
  List<Map<String, dynamic>> _etabs = [];
  bool _loading = true;
  String? _error;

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
          .listerEtablissements();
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
    try {
      await ref.read(authProvider.notifier).entrerEtablissement(
            entrepriseId: id,
            entrepriseNom: nom,
          );
      if (!mounted) return;
      context.go('/parent');
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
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
              Text('Activer un établissement',
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 6),
              const Text(
                'Saisissez le code fourni par l\'administration de l\'école.',
                style: TextStyle(color: AppColors.textSecondary),
              ),
              const SizedBox(height: 18),
              TextField(
                controller: ctrl,
                autofocus: true,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(
                  labelText: 'Code parent',
                  hintText: 'XXXX-XXXX-XXXX',
                  prefixIcon: Icon(Icons.vpn_key_rounded),
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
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
      await ref.read(authRepositoryProvider).activerEtablissement(code);
      if (!mounted) return;
      showGomorSnack(context, 'Établissement activé !');
      await _charger();
    } catch (e) {
      if (mounted) showGomorSnack(context, e.toString(), error: true);
    }
  }

  Future<void> _logout() async {
    await ref.read(authProvider.notifier).logoutParent();
    if (!mounted) return;
    context.go('/parent/login');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Mes établissements'),
        actions: [
          IconButton(
            onPressed: _logout,
            icon: const Icon(Icons.logout_rounded),
            tooltip: 'Se déconnecter',
          ),
        ],
      ),
      body: _loading
          ? const GomorLoading()
          : _error != null
              ? GomorErrorView(message: _error!, onRetry: _charger)
              : _etabs.isEmpty
                  ? _EmptyState(onActiver: _activer)
                  : RefreshIndicator(
                      onRefresh: _charger,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _etabs.length + 1,
                        separatorBuilder: (_, __) => const SizedBox(height: 12),
                        itemBuilder: (_, i) {
                          if (i == _etabs.length) {
                            return Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: OutlinedButton.icon(
                                onPressed: _activer,
                                icon: const Icon(Icons.add_rounded),
                                label: const Text('Activer un autre établissement'),
                              ),
                            );
                          }
                          return _EtabCard(
                            nom: _etabs[i]['etablissement_nom'] ?? 'Établissement',
                            onEnter: () => _entrer(_etabs[i]),
                          );
                        },
                      ),
                    ),
      floatingActionButton: _etabs.isEmpty
          ? null
          : FloatingActionButton.extended(
              onPressed: _activer,
              backgroundColor: AppColors.parentPrimary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Activer'),
            ),
    );
  }
}

class _EtabCard extends StatelessWidget {
  final String nom;
  final VoidCallback onEnter;
  const _EtabCard({required this.nom, required this.onEnter});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.xl),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        onTap: onEnter,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            boxShadow: AppShadows.soft,
          ),
          child: Row(
            children: [
              Container(
                width: 52, height: 52,
                decoration: BoxDecoration(
                  gradient: AppGradients.parentHero,
                  borderRadius: BorderRadius.circular(14),
                ),
                alignment: Alignment.center,
                child: const Icon(Icons.school_rounded,
                    color: Colors.white, size: 26),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(nom,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 2),
                    const Text('Appuyer pour entrer',
                        style: TextStyle(
                            color: AppColors.textMuted, fontSize: 12)),
                  ],
                ),
              ),
              const Icon(Icons.arrow_forward_ios_rounded,
                  size: 14, color: AppColors.textMuted),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final VoidCallback onActiver;
  const _EmptyState({required this.onActiver});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const GomorFloat(
              child: TinyPeopleKeyIllustration(size: 150),
            ),
            const SizedBox(height: 24),
            Text('Aucun établissement activé',
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center),
            const SizedBox(height: 8),
            const Text(
              'Entrez le code parent fourni par l\'administration\npour activer votre premier établissement.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textSecondary, height: 1.5),
            ),
            const SizedBox(height: 28),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: onActiver,
                icon: const Icon(Icons.vpn_key_rounded, size: 18),
                label: const Text('Activer un établissement'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}